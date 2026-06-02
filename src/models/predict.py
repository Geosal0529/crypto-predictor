"""
predict.py
==========
Laddar en sparad modell och producerar en prediktion för nästa 15m-candle.

Output-format (enligt krav):
    {
        "bull_probability": 0.67,
        "bear_probability": 0.33,
        "signal": "LONG",          # LONG | SHORT | NO TRADE
        "confidence": "HIGH"       # HIGH | MEDIUM | LOW
    }

Tradingfilter:
    Signal genereras endast om bull_probability > tröskel (LONG)
    eller bear_probability > tröskel (SHORT). Annars "NO TRADE".
"""
from __future__ import annotations

from functools import lru_cache
from typing import Any

import joblib
import pandas as pd

from config.config import settings
from src.features.feature_engineering import get_latest_feature_row
from src.utils.logger import get_logger

logger = get_logger(__name__)


@lru_cache(maxsize=16)
def _load_artifact(symbol: str, mtime: float) -> dict[str, Any]:
    """Ladda modell-artefakt (cachad på fil-mtime så omträning invaliderar cache)."""
    path = settings.model_path(symbol)
    artifact = joblib.load(path)
    logger.info("Laddade modell '%s' för %s.", artifact.get("model_name"), symbol)
    return artifact


def load_model(symbol: str) -> dict[str, Any] | None:
    """Ladda modell för symbol om den finns."""
    path = settings.model_path(symbol)
    if not path.exists():
        logger.warning("Ingen tränad modell för %s. Kör träning först.", symbol)
        return None
    return _load_artifact(symbol, path.stat().st_mtime)


def _confidence_level(prob: float) -> str:
    """Klassificera konfidens utifrån hur långt sannolikheten ligger från 0.5."""
    if prob >= 0.75:
        return "HIGH"
    if prob >= 0.65:
        return "MEDIUM"
    return "LOW"


def predict_next(
    symbol: str, df: pd.DataFrame, threshold: float | None = None
) -> dict[str, Any]:
    """Predicera riktningen på nästa candle.

    Parameters
    ----------
    symbol : str
        Futures-symbol.
    df : pd.DataFrame
        OHLCV-data (minst ~250 rader för att alla indikatorer ska vara giltiga).
    threshold : float, optional
        Sannolikhetströskel för signal. Default från config (0.65).

    Returns
    -------
    dict
        bull_probability, bear_probability, signal, confidence (+ metadata).
    """
    threshold = threshold if threshold is not None else settings.signal_threshold

    artifact = load_model(symbol)
    if artifact is None:
        return {
            "symbol": symbol,
            "error": "no_model",
            "signal": "NO TRADE",
            "confidence": "LOW",
            "bull_probability": None,
            "bear_probability": None,
        }

    row = get_latest_feature_row(df)
    if row is None:
        return {
            "symbol": symbol,
            "error": "insufficient_data",
            "signal": "NO TRADE",
            "confidence": "LOW",
            "bull_probability": None,
            "bear_probability": None,
        }

    pipeline = artifact["pipeline"]
    feature_cols = artifact["feature_columns"]
    row = row[feature_cols]  # garantera kolumnordning

    proba = pipeline.predict_proba(row)[0]
    # Klass 1 = bullish (se feature_engineering.add_target)
    classes = list(pipeline.classes_)
    bull_idx = classes.index(1) if 1 in classes else 1
    bull_prob = float(proba[bull_idx])
    bear_prob = float(1.0 - bull_prob)

    # Tradingfilter
    if bull_prob > threshold:
        signal = "LONG"
        confidence = _confidence_level(bull_prob)
    elif bear_prob > threshold:
        signal = "SHORT"
        confidence = _confidence_level(bear_prob)
    else:
        signal = "NO TRADE"
        confidence = "LOW"

    result = {
        "symbol": symbol,
        "model": artifact.get("model_name"),
        "bull_probability": round(bull_prob, 4),
        "bear_probability": round(bear_prob, 4),
        "signal": signal,
        "confidence": confidence,
        "threshold": threshold,
    }
    logger.info(
        "%s -> bull=%.3f bear=%.3f signal=%s (%s)",
        symbol, bull_prob, bear_prob, signal, confidence,
    )
    return result
