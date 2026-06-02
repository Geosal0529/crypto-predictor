"""
data_manager.py
===============
Hanterar lokal lagring (parquet) av candle-data och inkrementella
uppdateringar. Stöd för flera symboler.

Designprinciper:
- Idempotent: säkert att köra `update` upprepade gånger.
- Inkrementellt: hämtar bara nya candles om lokal data finns.
- Robust: faller tillbaka på full backfill om lokal fil saknas/korrupt.
"""
from __future__ import annotations

import pandas as pd

from config.config import settings
from src.data.kucoin_client import KuCoinFuturesClient
from src.utils.logger import get_logger

logger = get_logger(__name__)


class DataManager:
    """Lagrar och uppdaterar candle-data lokalt per symbol."""

    def __init__(self, client: KuCoinFuturesClient | None = None) -> None:
        self.client = client or KuCoinFuturesClient()

    # ------------------------------------------------------------------ #
    # Läsning / skrivning
    # ------------------------------------------------------------------ #
    def load(self, symbol: str) -> pd.DataFrame:
        """Läs lokal data för symbol. Returnerar tom DataFrame om saknas."""
        path = settings.data_path(symbol)
        if not path.exists():
            logger.info("Ingen lokal data för %s (%s).", symbol, path.name)
            return pd.DataFrame()
        try:
            df = pd.read_parquet(path)
            logger.debug("Läste %d rader för %s.", len(df), symbol)
            return df
        except Exception as exc:  # noqa: BLE001 - korrupt fil ska inte krascha allt
            logger.error("Kunde inte läsa %s: %s. Gör full backfill.", path, exc)
            return pd.DataFrame()

    def save(self, symbol: str, df: pd.DataFrame) -> None:
        """Spara data för symbol till parquet."""
        path = settings.data_path(symbol)
        df = (
            df.drop_duplicates(subset=["timestamp"])
            .sort_values("timestamp")
            .reset_index(drop=True)
        )
        df.to_parquet(path, index=False)
        logger.info("Sparade %d rader för %s -> %s", len(df), symbol, path.name)

    # ------------------------------------------------------------------ #
    # Uppdatering
    # ------------------------------------------------------------------ #
    def update_symbol(self, symbol: str) -> pd.DataFrame:
        """Uppdatera en symbol: inkrementellt om möjligt, annars full backfill."""
        existing = self.load(symbol)

        if existing.empty:
            logger.info("Full backfill för %s ...", symbol)
            fresh = self.client.get_klines(symbol)
            self.save(symbol, fresh)
            return fresh

        # Inkrementellt: hämta ett mindre fönster och slå ihop.
        # Vi hämtar de senaste ~500 candlesarna och mergear; billigt och robust.
        recent = self.client.get_klines(symbol, lookback_candles=500)
        if recent.empty:
            logger.warning("Ingen ny data hämtad för %s, behåller befintlig.", symbol)
            return existing

        combined = pd.concat([existing, recent], ignore_index=True)
        combined = (
            combined.drop_duplicates(subset=["timestamp"])
            .sort_values("timestamp")
            .reset_index(drop=True)
        )
        # Trimma till lookback-gräns för att hålla filen rimlig.
        combined = combined.tail(settings.history_lookback_candles).reset_index(drop=True)
        added = len(combined) - len(existing)
        logger.info("%s: %d nya candles tillagda.", symbol, max(added, 0))
        self.save(symbol, combined)
        return combined

    def update_all(self, symbols: list[str] | None = None) -> dict[str, pd.DataFrame]:
        """Uppdatera alla konfigurerade (eller givna) symboler."""
        symbols = symbols or settings.symbols
        result: dict[str, pd.DataFrame] = {}
        for sym in symbols:
            try:
                result[sym] = self.update_symbol(sym)
            except Exception as exc:  # noqa: BLE001
                logger.error("Misslyckades uppdatera %s: %s", sym, exc)
                result[sym] = self.load(sym)
        return result

    def get_data(self, symbol: str, auto_update: bool = False) -> pd.DataFrame:
        """Bekväm getter: läs lokal data, uppdatera först om begärt."""
        if auto_update:
            return self.update_symbol(symbol)
        df = self.load(symbol)
        if df.empty:
            return self.update_symbol(symbol)
        return df
