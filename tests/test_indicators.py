"""
test_indicators.py
==================
Enhetstester för indikatorer, feature engineering, riskhantering och
prediktions-/backtest-pipeline med syntetisk data.

Kör med:  pytest -q
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.features import indicators as ind  # noqa: E402
from src.features.feature_engineering import (  # noqa: E402
    FEATURE_COLUMNS,
    build_dataset,
    get_training_matrix,
)
from src.risk.risk_manager import compute_risk_plan  # noqa: E402


def _synthetic_ohlcv(n: int = 600, seed: int = 7) -> pd.DataFrame:
    """Generera syntetisk men realistisk OHLCV-serie (geometrisk slumpvandring)."""
    rng = np.random.default_rng(seed)
    rets = rng.normal(0, 0.005, n)
    close = 100 * np.exp(np.cumsum(rets))
    open_ = np.concatenate([[100.0], close[:-1]])
    high = np.maximum(open_, close) * (1 + np.abs(rng.normal(0, 0.002, n)))
    low = np.minimum(open_, close) * (1 - np.abs(rng.normal(0, 0.002, n)))
    volume = rng.lognormal(10, 0.3, n)
    ts = pd.date_range("2024-01-01", periods=n, freq="15min", tz="UTC")
    return pd.DataFrame(
        {"timestamp": ts, "open": open_, "high": high,
         "low": low, "close": close, "volume": volume}
    )


@pytest.fixture(scope="module")
def ohlcv() -> pd.DataFrame:
    return _synthetic_ohlcv()


def test_rsi_bounds(ohlcv):
    r = ind.rsi(ohlcv["close"], 14).dropna()
    assert ((r >= 0) & (r <= 100)).all()


def test_ema_monotone_on_constant():
    s = pd.Series([5.0] * 50)
    assert np.allclose(ind.ema(s, 9).iloc[-1], 5.0)


def test_macd_columns(ohlcv):
    m = ind.macd(ohlcv["close"])
    assert set(m.columns) == {"macd", "macd_signal", "macd_hist"}


def test_atr_positive(ohlcv):
    a = ind.atr(ohlcv["high"], ohlcv["low"], ohlcv["close"]).dropna()
    assert (a > 0).all()


def test_bollinger_order(ohlcv):
    bb = ind.bollinger_bands(ohlcv["close"]).dropna()
    assert (bb["bb_upper"] >= bb["bb_mid"]).all()
    assert (bb["bb_mid"] >= bb["bb_lower"]).all()


def test_adx_bounds(ohlcv):
    a = ind.adx(ohlcv["high"], ohlcv["low"], ohlcv["close"]).dropna()
    assert ((a["adx"] >= 0) & (a["adx"] <= 100)).all()


def test_feature_matrix_shape(ohlcv):
    X, y = get_training_matrix(ohlcv)
    assert list(X.columns) == FEATURE_COLUMNS
    assert len(X) == len(y)
    assert set(y.unique()).issubset({0, 1})


def test_no_lookahead_in_target(ohlcv):
    full = build_dataset(ohlcv)
    # target på rad t ska matcha riktning av candle t+1
    for i in range(len(full) - 2):
        if pd.isna(full["target"].iloc[i]):
            continue
        nxt_bull = full["close"].iloc[i + 1] > full["open"].iloc[i + 1]
        assert int(full["target"].iloc[i]) == int(nxt_bull)


def test_risk_plan_long():
    plan = compute_risk_plan("LONG", entry=100.0, atr=2.0, equity=10000,
                             risk_per_trade=0.01, atr_stop_multiplier=1.5,
                             risk_reward_ratio=2.0)
    assert plan.stop_loss < 100.0 < plan.take_profit
    assert plan.risk_per_unit == pytest.approx(3.0)
    assert plan.reward_per_unit == pytest.approx(6.0)
    assert plan.risk_amount == pytest.approx(100.0)


def test_risk_plan_short():
    plan = compute_risk_plan("SHORT", entry=100.0, atr=2.0)
    assert plan.take_profit < 100.0 < plan.stop_loss


def test_risk_plan_invalid_direction():
    with pytest.raises(ValueError):
        compute_risk_plan("SIDEWAYS", entry=100.0, atr=2.0)


def test_composite_score_history_beats_conviction():
    """Bra historik ska kunna slå högre nuvarande övertygelse."""
    from src.models.recommend import composite_score
    a = composite_score(edge=0.70, win_rate=0.45, n_trades=40)
    b = composite_score(edge=0.68, win_rate=0.58, n_trades=40)
    assert b > a


def test_composite_score_thin_history_uses_prior():
    """För få trades -> neutral prior 0.5, inte den opålitliga win raten."""
    from src.models.recommend import composite_score
    score = composite_score(edge=0.72, win_rate=0.90, n_trades=3)
    expected = 0.5 * 0.72 + 0.5 * 0.5
    assert score == pytest.approx(expected)


def test_composite_score_bounds():
    from src.models.recommend import composite_score
    s = composite_score(edge=1.0, win_rate=1.0, n_trades=100)
    assert 0.0 <= s <= 1.0
