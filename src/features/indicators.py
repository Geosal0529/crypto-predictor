"""
indicators.py
=============
Tekniska indikatorer, implementerade från grunden med pandas/numpy för att
undvika tunga/ostabila beroenden. Alla funktioner tar en OHLCV-DataFrame och
returnerar en Series eller DataFrame med samma index.

Förväntade kolumner: open, high, low, close, volume.
"""
from __future__ import annotations

import numpy as np
import pandas as pd


# --------------------------------------------------------------------------- #
# Glidande medelvärden
# --------------------------------------------------------------------------- #
def ema(series: pd.Series, period: int) -> pd.Series:
    """Exponentiellt glidande medelvärde."""
    return series.ewm(span=period, adjust=False).mean()


def sma(series: pd.Series, period: int) -> pd.Series:
    """Enkelt glidande medelvärde."""
    return series.rolling(window=period, min_periods=period).mean()


# --------------------------------------------------------------------------- #
# RSI (Wilder)
# --------------------------------------------------------------------------- #
def rsi(close: pd.Series, period: int = 14) -> pd.Series:
    """Relative Strength Index enligt Wilders utjämning."""
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    # Wilder = EMA med alpha = 1/period
    avg_gain = gain.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    out = 100 - (100 / (1 + rs))
    # När avg_loss = 0 är RSI 100 (rent uppåt)
    out = out.where(avg_loss != 0, 100.0)
    return out


# --------------------------------------------------------------------------- #
# MACD
# --------------------------------------------------------------------------- #
def macd(
    close: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9
) -> pd.DataFrame:
    """MACD-linje, signallinje och histogram."""
    macd_line = ema(close, fast) - ema(close, slow)
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    hist = macd_line - signal_line
    return pd.DataFrame(
        {"macd": macd_line, "macd_signal": signal_line, "macd_hist": hist}
    )


# --------------------------------------------------------------------------- #
# ATR (Wilder)
# --------------------------------------------------------------------------- #
def true_range(high: pd.Series, low: pd.Series, close: pd.Series) -> pd.Series:
    prev_close = close.shift(1)
    tr = pd.concat(
        [
            (high - low),
            (high - prev_close).abs(),
            (low - prev_close).abs(),
        ],
        axis=1,
    ).max(axis=1)
    return tr


def atr(
    high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14
) -> pd.Series:
    """Average True Range (Wilder)."""
    tr = true_range(high, low, close)
    return tr.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()


# --------------------------------------------------------------------------- #
# Bollinger Bands
# --------------------------------------------------------------------------- #
def bollinger_bands(
    close: pd.Series, period: int = 20, num_std: float = 2.0
) -> pd.DataFrame:
    """Bollinger Bands: mitt (SMA), övre, undre, bandbredd och %B."""
    mid = sma(close, period)
    std = close.rolling(window=period, min_periods=period).std(ddof=0)
    upper = mid + num_std * std
    lower = mid - num_std * std
    width = (upper - lower) / mid.replace(0, np.nan)
    pct_b = (close - lower) / (upper - lower).replace(0, np.nan)
    return pd.DataFrame(
        {
            "bb_mid": mid,
            "bb_upper": upper,
            "bb_lower": lower,
            "bb_width": width,
            "bb_pct_b": pct_b,
        }
    )


# --------------------------------------------------------------------------- #
# ADX — trendstyrka
# --------------------------------------------------------------------------- #
def adx(
    high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14
) -> pd.DataFrame:
    """Average Directional Index (trendstyrka) plus +DI och -DI."""
    up_move = high.diff()
    down_move = -low.diff()

    plus_dm = np.where((up_move > down_move) & (up_move > 0), up_move, 0.0)
    minus_dm = np.where((down_move > up_move) & (down_move > 0), down_move, 0.0)
    plus_dm = pd.Series(plus_dm, index=high.index)
    minus_dm = pd.Series(minus_dm, index=high.index)

    tr = true_range(high, low, close)
    atr_ = tr.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()

    plus_di = 100 * (
        plus_dm.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
        / atr_.replace(0, np.nan)
    )
    minus_di = 100 * (
        minus_dm.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
        / atr_.replace(0, np.nan)
    )
    dx = 100 * (plus_di - minus_di).abs() / (plus_di + minus_di).replace(0, np.nan)
    adx_ = dx.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
    return pd.DataFrame({"adx": adx_, "plus_di": plus_di, "minus_di": minus_di})


# --------------------------------------------------------------------------- #
# Candlestick-patterns (binära flaggor)
# --------------------------------------------------------------------------- #
def candlestick_patterns(df: pd.DataFrame) -> pd.DataFrame:
    """Beräkna ett urval candlestick-patterns som binära kolumner.

    Patterns: doji, hammer, shooting_star, bullish_engulfing,
    bearish_engulfing, bullish_marubozu, bearish_marubozu.
    """
    o, h, l, c = df["open"], df["high"], df["low"], df["close"]
    body = (c - o).abs()
    rng = (h - l).replace(0, np.nan)
    upper_wick = h - c.where(c >= o, o)
    lower_wick = c.where(c <= o, o) - l
    body_ratio = body / rng

    prev_o, prev_c = o.shift(1), c.shift(1)

    doji = (body_ratio < 0.1).astype(int)

    hammer = (
        (lower_wick >= 2 * body)
        & (upper_wick <= body)
        & (body_ratio > 0.0)
    ).astype(int)

    shooting_star = (
        (upper_wick >= 2 * body)
        & (lower_wick <= body)
        & (body_ratio > 0.0)
    ).astype(int)

    bullish_engulfing = (
        (prev_c < prev_o)  # föregående bearish
        & (c > o)  # aktuell bullish
        & (c >= prev_o)
        & (o <= prev_c)
    ).astype(int)

    bearish_engulfing = (
        (prev_c > prev_o)  # föregående bullish
        & (c < o)  # aktuell bearish
        & (o >= prev_c)
        & (c <= prev_o)
    ).astype(int)

    bullish_marubozu = ((c > o) & (body_ratio > 0.9)).astype(int)
    bearish_marubozu = ((c < o) & (body_ratio > 0.9)).astype(int)

    return pd.DataFrame(
        {
            "pat_doji": doji,
            "pat_hammer": hammer,
            "pat_shooting_star": shooting_star,
            "pat_bull_engulfing": bullish_engulfing,
            "pat_bear_engulfing": bearish_engulfing,
            "pat_bull_marubozu": bullish_marubozu,
            "pat_bear_marubozu": bearish_marubozu,
        }
    ).fillna(0).astype(int)
