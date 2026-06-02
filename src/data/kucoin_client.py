"""
kucoin_client.py
================
Tunn klient mot KuCoin Futures publika market-data-API.

Endast LÄSNING av marknadsdata används (klines + ticker). Dessa endpoints
är publika och kräver inga API-nycklar. Klienten innehåller medvetet INGEN
order-funktionalitet — systemet får aldrig lägga riktiga ordrar.

Referens (publika endpoints):
- Klines:  GET /api/v1/kline/query?symbol=&granularity=&from=&to=
- Ticker:  GET /api/v1/ticker?symbol=
- Kontrakt: GET /api/v1/contracts/active
"""
from __future__ import annotations

import time
from typing import Any

import pandas as pd
import requests
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from config.config import settings
from src.utils.logger import get_logger

logger = get_logger(__name__)

# Kanoniska kolumner som resten av systemet förväntar sig (OHLCV).
_KLINE_COLUMNS = ["timestamp", "open", "high", "low", "close", "volume"]

# KuCoin Futures kline/query returnerar fält i ordningen:
#   [tid, open, close, high, low, volym, (turnover)]
# OBS: open, CLOSE, HIGH, LOW — inte open, high, low, close. Detta är en
# känd KuCoin-egenhet. Antalet fält kan vara 5–7 beroende på endpoint-version.

# Max antal candles per kline-anrop (KuCoin tillåter upp till 500/1500; konservativt).
_MAX_CANDLES_PER_CALL = 200


class KuCoinAPIError(RuntimeError):
    """Höjs vid icke-återhämtningsbara fel från API:t."""


class KuCoinFuturesClient:
    """Klient för publik market-data från KuCoin Futures."""

    def __init__(
        self,
        base_url: str | None = None,
        timeout: float = 15.0,
        session: requests.Session | None = None,
    ) -> None:
        self.base_url = (base_url or settings.base_url).rstrip("/")
        self.timeout = timeout
        self.session = session or requests.Session()
        self.session.headers.update({"User-Agent": "crypto-futures-predictor/1.0"})

    # ------------------------------------------------------------------ #
    # Lågnivå-HTTP med retry/backoff
    # ------------------------------------------------------------------ #
    @retry(
        retry=retry_if_exception_type((requests.RequestException,)),
        stop=stop_after_attempt(4),
        wait=wait_exponential(multiplier=1, min=1, max=10),
        reraise=True,
    )
    def _get(self, path: str, params: dict[str, Any] | None = None) -> Any:
        url = f"{self.base_url}{path}"
        logger.debug("GET %s params=%s", url, params)
        resp = self.session.get(url, params=params, timeout=self.timeout)
        resp.raise_for_status()
        payload = resp.json()

        # KuCoin svarar med {"code": "200000", "data": ...}
        code = str(payload.get("code", ""))
        if code != "200000":
            raise KuCoinAPIError(
                f"KuCoin API svarade med code={code}: {payload.get('msg')}"
            )
        return payload.get("data")

    # ------------------------------------------------------------------ #
    # Publika metoder
    # ------------------------------------------------------------------ #
    def get_ticker(self, symbol: str) -> dict[str, Any]:
        """Hämta senaste ticker (livepris m.m.) för en symbol."""
        data = self._get("/api/v1/ticker", params={"symbol": symbol})
        return data or {}

    def get_last_price(self, symbol: str) -> float | None:
        """Returnera senaste handlade pris som float, eller None."""
        try:
            ticker = self.get_ticker(symbol)
            price = ticker.get("price")
            return float(price) if price is not None else None
        except (KuCoinAPIError, requests.RequestException, ValueError) as exc:
            logger.warning("Kunde inte hämta livepris för %s: %s", symbol, exc)
            return None

    def _fetch_kline_chunk(
        self, symbol: str, granularity: int, frm_ms: int, to_ms: int
    ) -> list[list[Any]]:
        """Hämta ett segment av klines. Tider i millisekunder."""
        params = {
            "symbol": symbol,
            "granularity": granularity,  # i minuter
            "from": frm_ms,
            "to": to_ms,
        }
        data = self._get("/api/v1/kline/query", params=params)
        return data or []

    def get_klines(
        self,
        symbol: str,
        granularity_minutes: int | None = None,
        lookback_candles: int | None = None,
    ) -> pd.DataFrame:
        """Hämta historiska klines och returnera som städad DataFrame.

        Paginerar bakåt i tiden tills ``lookback_candles`` är uppfyllt.

        Returns
        -------
        pd.DataFrame
            Kolumner: timestamp (UTC, tz-aware), open, high, low, close, volume.
            Sorterad stigande i tid, dubbletter borttagna.
        """
        granularity = granularity_minutes or settings.granularity_minutes
        target = lookback_candles or settings.history_lookback_candles
        candle_ms = granularity * 60 * 1000

        now_ms = int(time.time() * 1000)
        to_ms = now_ms
        # Startgissning: gå tillräckligt långt bakåt.
        rows: list[list[Any]] = []

        while len(rows) < target:
            span = _MAX_CANDLES_PER_CALL * candle_ms
            frm_ms = to_ms - span
            try:
                chunk = self._fetch_kline_chunk(symbol, granularity, frm_ms, to_ms)
            except (KuCoinAPIError, requests.RequestException) as exc:
                logger.error("Fel vid hämtning av klines för %s: %s", symbol, exc)
                break

            if not chunk:
                logger.info("Inga fler klines tillgängliga för %s.", symbol)
                break

            rows = chunk + rows  # prependa äldre data
            # Flytta fönstret bakåt
            oldest_ts = int(chunk[0][0])
            to_ms = oldest_ts - candle_ms
            logger.debug(
                "%s: %d candles insamlade hittills (mål %d)",
                symbol,
                len(rows),
                target,
            )
            # Var snäll mot API:t
            time.sleep(0.2)

        if not rows:
            logger.warning("Tom klines-respons för %s.", symbol)
            return pd.DataFrame(columns=_KLINE_COLUMNS)

        df = self._to_dataframe(rows)
        # Behåll endast de senaste `target` raderna
        df = df.tail(target).reset_index(drop=True)
        logger.info("Hämtade %d candles för %s.", len(df), symbol)
        return df

    @staticmethod
    def _to_dataframe(rows: list[list[Any]]) -> pd.DataFrame:
        """Konvertera rå KuCoin-klines till städad OHLCV-DataFrame.

        Robust mot KuCoins faktiska format:
          - Fältordning: [tid, open, close, high, low, volym, (turnover)]
          - Antal fält kan variera (5–7).
          - Tidsstämpel kan vara i sekunder eller millisekunder (autodetekteras).
        """
        if not rows:
            return pd.DataFrame(columns=_KLINE_COLUMNS)

        raw = pd.DataFrame(rows)
        ncols = raw.shape[1]
        if ncols < 5:
            # Oväntat format – returnera tomt hellre än att krascha hela appen.
            return pd.DataFrame(columns=_KLINE_COLUMNS)

        out = pd.DataFrame()
        out["timestamp"] = pd.to_numeric(raw.iloc[:, 0], errors="coerce")
        out["open"] = pd.to_numeric(raw.iloc[:, 1], errors="coerce")
        out["close"] = pd.to_numeric(raw.iloc[:, 2], errors="coerce")   # KuCoin: close = index 2
        out["high"] = pd.to_numeric(raw.iloc[:, 3], errors="coerce")    # KuCoin: high  = index 3
        out["low"] = pd.to_numeric(raw.iloc[:, 4], errors="coerce")     # KuCoin: low   = index 4
        out["volume"] = (
            pd.to_numeric(raw.iloc[:, 5], errors="coerce") if ncols >= 6 else 0.0
        )

        # Säkra att high/low är konsistenta oavsett mindre formatavvikelser.
        out["high"] = out[["open", "close", "high", "low"]].max(axis=1)
        out["low"] = out[["open", "close", "high", "low"]].min(axis=1)

        # Autodetektera tidsenhet: ms ~1.7e12, sekunder ~1.7e9.
        valid_ts = out["timestamp"].dropna()
        unit = "ms" if (len(valid_ts) and valid_ts.median() > 1e12) else "s"
        out["timestamp"] = pd.to_datetime(out["timestamp"], unit=unit, utc=True)

        # Kanonisk kolumnordning (OHLCV) som resten av systemet använder.
        out = out[_KLINE_COLUMNS]
        out = (
            out.dropna(subset=["timestamp", "open", "close"])
            .drop_duplicates(subset=["timestamp"])
            .sort_values("timestamp")
            .reset_index(drop=True)
        )
        return out

    def get_active_symbols(self) -> list[str]:
        """Lista aktiva futures-kontraktssymboler (för validering/UI)."""
        try:
            data = self._get("/api/v1/contracts/active")
            return [c["symbol"] for c in data] if data else []
        except (KuCoinAPIError, requests.RequestException) as exc:
            logger.warning("Kunde inte hämta aktiva kontrakt: %s", exc)
            return []
