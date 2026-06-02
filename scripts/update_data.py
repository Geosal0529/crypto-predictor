#!/usr/bin/env python3
"""
update_data.py
==============
CLI för att hämta/uppdatera candle-data för alla konfigurerade symboler.

Körs manuellt eller via cron/Task Scheduler för automatisk uppdatering.
Exempel på cron (var 15:e minut):
    */15 * * * * cd /sökväg/till/projekt && /sökväg/venv/bin/python -m scripts.update_data
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

# Gör projektroten importbar oavsett varifrån skriptet körs.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.config import settings  # noqa: E402
from src.data.data_manager import DataManager  # noqa: E402
from src.utils.logger import get_logger  # noqa: E402

logger = get_logger("update_data")


def main() -> int:
    parser = argparse.ArgumentParser(description="Uppdatera candle-data.")
    parser.add_argument(
        "--symbols",
        nargs="*",
        default=None,
        help="Symboler att uppdatera (default: från config).",
    )
    args = parser.parse_args()
    symbols = args.symbols or settings.symbols

    logger.info("Startar datauppdatering för: %s", ", ".join(symbols))
    dm = DataManager()
    results = dm.update_all(symbols)
    for sym, df in results.items():
        logger.info("%s: %d rader lokalt.", sym, len(df))
    logger.info("Klar.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
