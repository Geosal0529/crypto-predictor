#!/usr/bin/env python3
"""
run_backtest.py
===============
CLI för att köra backtest på sparade modeller och skriva ut nyckeltal.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.config import settings  # noqa: E402
from src.backtest.backtester import run_backtest  # noqa: E402
from src.data.data_manager import DataManager  # noqa: E402
from src.utils.logger import get_logger  # noqa: E402

logger = get_logger("run_backtest")


def main() -> int:
    parser = argparse.ArgumentParser(description="Kör backtest.")
    parser.add_argument("--symbols", nargs="*", default=None)
    parser.add_argument("--test-frac", type=float, default=0.2)
    parser.add_argument("--max-hold", type=int, default=8)
    args = parser.parse_args()
    symbols = args.symbols or settings.symbols

    dm = DataManager()
    for sym in symbols:
        df = dm.load(sym)
        if df.empty:
            logger.warning("Ingen data för %s, hoppar över.", sym)
            continue
        try:
            result = run_backtest(
                sym, df, test_frac=args.test_frac, max_hold=args.max_hold
            )
            print(f"\n=== Backtest {sym} ===")
            for k, val in result.summary().items():
                print(f"{k:>16}: {val}")
        except Exception as exc:  # noqa: BLE001
            logger.error("Backtest misslyckades för %s: %s", sym, exc)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
