#!/usr/bin/env python3
"""
train_models.py
===============
CLI för att träna och jämföra modeller för alla konfigurerade symboler.
Skriver ut metrics-jämförelse och sparar bästa modellen per symbol.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config.config import settings  # noqa: E402
from src.models.train import train_symbol  # noqa: E402
from src.utils.logger import get_logger  # noqa: E402

logger = get_logger("train_models")


def _print_summary(summary: dict) -> None:
    print(f"\n=== {summary['symbol']} ===")
    print(f"Bästa modell: {summary['best_model']} "
          f"(urvalsmetrik: {summary['selection_metric']})")
    header = f"{'Modell':<14}{'Acc':>8}{'Prec':>8}{'Rec':>8}{'F1':>8}"
    print(header)
    print("-" * len(header))
    for m in summary["models"]:
        print(f"{m['name']:<14}{m['accuracy']:>8.3f}{m['precision']:>8.3f}"
              f"{m['recall']:>8.3f}{m['f1']:>8.3f}")
        print(f"  Confusion matrix: {m['confusion_matrix']}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Träna prediktionsmodeller.")
    parser.add_argument("--symbols", nargs="*", default=None)
    parser.add_argument(
        "--metric",
        default="f1",
        choices=["f1", "accuracy", "precision", "recall"],
        help="Metrik för automatiskt modellval.",
    )
    args = parser.parse_args()
    symbols = args.symbols or settings.symbols

    for sym in symbols:
        try:
            summary = train_symbol(sym, selection_metric=args.metric)
            _print_summary(summary)
        except Exception as exc:  # noqa: BLE001
            logger.error("Träning misslyckades för %s: %s", sym, exc)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
