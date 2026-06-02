"""
feature_engineering.py
======================
Bygger en feature-matris från rå OHLCV-data och skapar målvariabeln.

Målvariabel:
    target = 1 om NÄSTA 15m-candle stänger bullish (close > open), annars 0.

VIKTIGT om look-ahead bias:
    Alla features beräknas på data t.o.m. candle *t*. Target avser candle *t+1*.
    Därför skiftar vi target med -1. Sista raden saknar target och tas bort
    vid träning men behålls vid prediktion (vi vill ju predicera den).
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from src.features import indicators as ind
from src.utils.logger import get_logger

logger = get_logger(__name__)

# Lista över feature-kolumner som modellen tränas på. Hålls explicit för att
# garantera samma kolumnordning vid träning och prediktion.
FEATURE_COLUMNS: list[str] = [
    "rsi",
    "macd",
    "macd_signal",
    "macd_hist",
    "ema9",
    "ema21",
    "ema50",
    "ema200",
    "ema9_21_diff",
    "ema50_200_diff",
    "close_vs_ema200",
    "atr",
    "atr_pct",
    "bb_width",
    "bb_pct_b",
    "volume_change",
    "volume_zscore",
    "price_change",
    "price_change_3",
    "adx",
    "plus_di",
    "minus_di",
    "body_ratio",
    "upper_wick_ratio",
    "lower_wick_ratio",
    "pat_doji",
    "pat_hammer",
    "pat_shooting_star",
    "pat_bull_engulfing",
    "pat_bear_engulfing",
    "pat_bull_marubozu",
    "pat_bear_marubozu",
]

TARGET_COLUMN = "target"


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Beräkna alla features (utan target) på en OHLCV-DataFrame.

    Returnerar en kopia med alla indikator- och feature-kolumner tillagda.
    """
    if df.empty:
        return df.copy()

    data = df.copy().reset_index(drop=True)
    o, h, l, c, v = (
        data["open"],
        data["high"],
        data["low"],
        data["close"],
        data["volume"],
    )

    # Momentum
    data["rsi"] = ind.rsi(c, 14)
    macd_df = ind.macd(c)
    data[["macd", "macd_signal", "macd_hist"]] = macd_df

    # EMA-stege
    data["ema9"] = ind.ema(c, 9)
    data["ema21"] = ind.ema(c, 21)
    data["ema50"] = ind.ema(c, 50)
    data["ema200"] = ind.ema(c, 200)
    data["ema9_21_diff"] = (data["ema9"] - data["ema21"]) / c
    data["ema50_200_diff"] = (data["ema50"] - data["ema200"]) / c
    data["close_vs_ema200"] = (c - data["ema200"]) / c

    # Volatilitet
    data["atr"] = ind.atr(h, l, c, 14)
    data["atr_pct"] = data["atr"] / c

    bb = ind.bollinger_bands(c, 20, 2.0)
    data[["bb_mid", "bb_upper", "bb_lower", "bb_width", "bb_pct_b"]] = bb

    # Volym
    data["volume_change"] = v.pct_change()
    vol_mean = v.rolling(20, min_periods=20).mean()
    vol_std = v.rolling(20, min_periods=20).std(ddof=0)
    data["volume_zscore"] = (v - vol_mean) / vol_std.replace(0, np.nan)

    # Prisförändring
    data["price_change"] = c.pct_change()
    data["price_change_3"] = c.pct_change(3)

    # Trendstyrka
    adx_df = ind.adx(h, l, c, 14)
    data[["adx", "plus_di", "minus_di"]] = adx_df

    # Candle-geometri
    body = (c - o).abs()
    rng = (h - l).replace(0, np.nan)
    data["body_ratio"] = body / rng
    data["upper_wick_ratio"] = (h - c.where(c >= o, o)) / rng
    data["lower_wick_ratio"] = (c.where(c <= o, o) - l) / rng

    # Candlestick-patterns
    pats = ind.candlestick_patterns(data)
    for col in pats.columns:
        data[col] = pats[col]

    return data


def add_target(df: pd.DataFrame) -> pd.DataFrame:
    """Lägg till målvariabeln: nästa candle bullish (1) eller inte (0)."""
    data = df.copy()
    next_close = data["close"].shift(-1)
    next_open = data["open"].shift(-1)
    data[TARGET_COLUMN] = (next_close > next_open).astype("Int64")
    # Sista raden har okänt target (NaN) – den används för prediktion, ej träning.
    data.loc[data.index[-1], TARGET_COLUMN] = pd.NA
    return data


def build_dataset(df: pd.DataFrame) -> pd.DataFrame:
    """Komplett pipeline: features + target. Returnerar hela tabellen."""
    feats = build_features(df)
    full = add_target(feats)
    return full


def get_training_matrix(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """Returnera (X, y) för träning, med rensade NaN-rader.

    Tar bort uppvärmningsrader (där indikatorer är NaN) och sista raden
    (saknar target).
    """
    full = build_dataset(df)
    usable = full.dropna(subset=FEATURE_COLUMNS + [TARGET_COLUMN])
    X = usable[FEATURE_COLUMNS].astype(float)
    y = usable[TARGET_COLUMN].astype(int)
    logger.info("Träningsmatris: %d rader, %d features.", len(X), X.shape[1])
    return X, y


def get_latest_feature_row(df: pd.DataFrame) -> pd.DataFrame | None:
    """Returnera senaste fullständiga feature-raden för prediktion.

    Detta är raden för den SENAST STÄNGDA candlen; modellen predicerar
    riktningen för NÄSTA candle.
    """
    feats = build_features(df)
    valid = feats.dropna(subset=FEATURE_COLUMNS)
    if valid.empty:
        logger.warning("Otillräckligt med data för att bygga feature-rad.")
        return None
    return valid[FEATURE_COLUMNS].iloc[[-1]].astype(float)
