"""
config.py
=========
Central konfiguration. Laddar miljövariabler från `.env` (om filen finns)
och exponerar en typad `Settings`-instans som resten av systemet importerar.

Inga hemligheter hårdkodas — allt kommer från miljövariabler.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

# Projektets rotkatalog (två nivåer upp från denna fil: config/config.py -> rot)
PROJECT_ROOT = Path(__file__).resolve().parents[1]

# Ladda .env från projektroten om den finns. override=False så att redan
# satta miljövariabler (t.ex. i CI eller docker) vinner.
load_dotenv(PROJECT_ROOT / ".env", override=False)

DATA_DIR = PROJECT_ROOT / "data"
LOG_DIR = PROJECT_ROOT / "logs"
ARTIFACT_DIR = PROJECT_ROOT / "artifacts"

for _d in (DATA_DIR, LOG_DIR, ARTIFACT_DIR):
    _d.mkdir(parents=True, exist_ok=True)


def _get_list(key: str, default: str) -> list[str]:
    raw = os.getenv(key, default)
    return [s.strip() for s in raw.split(",") if s.strip()]


def _get_float(key: str, default: float) -> float:
    try:
        return float(os.getenv(key, str(default)))
    except (TypeError, ValueError):
        return default


def _get_int(key: str, default: int) -> int:
    try:
        return int(os.getenv(key, str(default)))
    except (TypeError, ValueError):
        return default


@dataclass(frozen=True)
class Settings:
    """Oföränderlig konfiguration för hela applikationen."""

    # API
    api_key: str = os.getenv("KUCOIN_API_KEY", "")
    api_secret: str = os.getenv("KUCOIN_API_SECRET", "")
    api_passphrase: str = os.getenv("KUCOIN_API_PASSPHRASE", "")
    base_url: str = os.getenv(
        "KUCOIN_FUTURES_BASE_URL", "https://api-futures.kucoin.com"
    )

    # Data
    symbols: list[str] = field(default_factory=lambda: _get_list("SYMBOLS", "XBTUSDTM,ETHUSDTM"))
    # Lista som "rekommendera bästa coin"-skannern går igenom
    scan_symbols: list[str] = field(
        default_factory=lambda: _get_list(
            "SCAN_SYMBOLS",
            "XBTUSDTM,ETHUSDTM,SOLUSDTM,XRPUSDTM,DOGEUSDTM,BNBUSDTM,"
            "ADAUSDTM,LINKUSDTM,AVAXUSDTM,LTCUSDTM",
        )
    )
    granularity_minutes: int = _get_int("GRANULARITY_MINUTES", 15)
    history_lookback_candles: int = _get_int("HISTORY_LOOKBACK_CANDLES", 5000)

    # Signal
    signal_threshold: float = _get_float("SIGNAL_THRESHOLD", 0.65)

    # Risk
    risk_per_trade: float = _get_float("RISK_PER_TRADE", 0.01)
    atr_stop_multiplier: float = _get_float("ATR_STOP_MULTIPLIER", 1.5)
    risk_reward_ratio: float = _get_float("RISK_REWARD_RATIO", 2.0)
    account_equity: float = _get_float("ACCOUNT_EQUITY", 10_000.0)

    # Logging
    log_level: str = os.getenv("LOG_LEVEL", "INFO").upper()

    # Sökvägar (beräknade, inte från env)
    data_dir: Path = DATA_DIR
    log_dir: Path = LOG_DIR
    artifact_dir: Path = ARTIFACT_DIR

    def data_path(self, symbol: str) -> Path:
        """Sökväg till lokal parquet-fil för en symbol."""
        return self.data_dir / f"{symbol}_{self.granularity_minutes}m.parquet"

    def model_path(self, symbol: str) -> Path:
        """Sökväg till sparad modell-artefakt för en symbol."""
        return self.artifact_dir / f"{symbol}_model.joblib"

    def metrics_path(self, symbol: str) -> Path:
        """Sökväg till sparade träningsmetrics (JSON)."""
        return self.artifact_dir / f"{symbol}_metrics.json"


# Singleton som importeras överallt: `from config.config import settings`
settings = Settings()
