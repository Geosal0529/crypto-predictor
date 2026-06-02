"""
backtester.py
=============
Event-driven backtest som använder den tränade modellen för att generera
signaler och simulerar trades med ATR-baserad SL/TP. Producerar:

    - Win rate
    - Profit factor
    - Max drawdown
    - Sharpe ratio
    - Total return
    - Antal trades

Antaganden / förenklingar (dokumenterade för transparens):
    - Entry sker på NÄSTA candles open efter signalen.
    - SL/TP sätts från ATR vid signaltillfället.
    - Om både SL och TP nås i samma candle antas SL träffa först (konservativt).
    - Inga överlappande trades (positionen stängs innan ny öppnas).
    - Avgifter/slippage modelleras via parametern ``fee_pct`` (per sida).
    - Sharpe beräknas på per-trade-avkastning och annualiseras grovt.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any

import numpy as np
import pandas as pd

from config.config import settings
from src.features.feature_engineering import FEATURE_COLUMNS, build_features
from src.models.predict import load_model
from src.utils.logger import get_logger

logger = get_logger(__name__)

# 15m-candles per år (≈ 365 * 24 * 4) för grov annualisering av Sharpe.
_CANDLES_PER_YEAR = 365 * 24 * 4


@dataclass
class Trade:
    entry_index: int
    exit_index: int
    direction: str
    entry: float
    exit: float
    stop_loss: float
    take_profit: float
    outcome: str          # "TP", "SL", "TIME"
    return_pct: float     # avkastning på riskbeloppet (R-multipel * risk_per_trade)


@dataclass
class BacktestResult:
    symbol: str
    n_trades: int
    win_rate: float
    profit_factor: float
    max_drawdown: float
    sharpe_ratio: float
    total_return: float
    final_equity: float
    initial_equity: float
    trades: list[Trade] = field(default_factory=list, repr=False)
    equity_curve: list[float] = field(default_factory=list, repr=False)

    def summary(self) -> dict[str, Any]:
        return {
            "symbol": self.symbol,
            "n_trades": self.n_trades,
            "win_rate": round(self.win_rate, 4),
            "profit_factor": round(self.profit_factor, 4),
            "max_drawdown": round(self.max_drawdown, 4),
            "sharpe_ratio": round(self.sharpe_ratio, 4),
            "total_return": round(self.total_return, 4),
            "final_equity": round(self.final_equity, 2),
            "initial_equity": round(self.initial_equity, 2),
        }


def _predict_proba_matrix(pipeline, feats: pd.DataFrame) -> np.ndarray:
    """Bull-sannolikhet för varje rad i feats (klass 1 = bullish)."""
    X = feats[FEATURE_COLUMNS].astype(float)
    proba = pipeline.predict_proba(X)
    classes = list(pipeline.classes_)
    bull_idx = classes.index(1) if 1 in classes else 1
    return proba[:, bull_idx]


def run_backtest(
    symbol: str,
    df: pd.DataFrame,
    *,
    test_frac: float = 0.2,
    threshold: float | None = None,
    max_hold: int = 8,
    fee_pct: float = 0.0006,
) -> BacktestResult:
    """Kör backtest på den kronologiskt sista delen av datan.

    Parameters
    ----------
    symbol : str
        Futures-symbol.
    df : pd.DataFrame
        OHLCV-data.
    test_frac : float
        Andel av datan (sista delen) som backtestas.
    threshold : float, optional
        Signaltröskel. Default från config.
    max_hold : int
        Max antal candles att hålla en position innan tidsutgång.
    fee_pct : float
        Avgift per sida (t.ex. 0.0006 = 0,06 %).
    """
    threshold = threshold if threshold is not None else settings.signal_threshold
    artifact = load_model(symbol)
    if artifact is None:
        raise ValueError(f"Ingen tränad modell för {symbol}.")

    pipeline = artifact["pipeline"]
    feats = build_features(df).reset_index(drop=True)
    feats = feats.dropna(subset=FEATURE_COLUMNS).reset_index(drop=True)
    if len(feats) < 50:
        raise ValueError("För lite giltig feature-data för backtest.")

    bull_proba = _predict_proba_matrix(pipeline, feats)

    n = len(feats)
    start = int(n * (1 - test_frac))

    equity = settings.account_equity
    initial_equity = equity
    risk_per_trade = settings.risk_per_trade
    sl_mult = settings.atr_stop_multiplier
    rr = settings.risk_reward_ratio

    highs = feats["high"].to_numpy()
    lows = feats["low"].to_numpy()
    opens = feats["open"].to_numpy()
    closes = feats["close"].to_numpy()
    atrs = feats["atr"].to_numpy()

    trades: list[Trade] = []
    equity_curve: list[float] = [equity]

    i = start
    while i < n - 1:
        bp = bull_proba[i]
        sp = 1.0 - bp

        if bp > threshold:
            direction = "LONG"
        elif sp > threshold:
            direction = "SHORT"
        else:
            i += 1
            continue

        atr = atrs[i]
        if not math.isfinite(atr) or atr <= 0:
            i += 1
            continue

        entry_idx = i + 1
        entry = opens[entry_idx]
        stop_dist = sl_mult * atr
        reward_dist = rr * stop_dist

        if direction == "LONG":
            sl = entry - stop_dist
            tp = entry + reward_dist
        else:
            sl = entry + stop_dist
            tp = entry - reward_dist

        # Simulera framåt
        outcome = "TIME"
        exit_price = closes[min(entry_idx + max_hold, n - 1)]
        exit_idx = min(entry_idx + max_hold, n - 1)

        for j in range(entry_idx, min(entry_idx + max_hold + 1, n)):
            hi, lo = highs[j], lows[j]
            if direction == "LONG":
                hit_sl = lo <= sl
                hit_tp = hi >= tp
            else:
                hit_sl = hi >= sl
                hit_tp = lo <= tp

            if hit_sl and hit_tp:
                outcome, exit_price, exit_idx = "SL", sl, j  # konservativt
                break
            if hit_sl:
                outcome, exit_price, exit_idx = "SL", sl, j
                break
            if hit_tp:
                outcome, exit_price, exit_idx = "TP", tp, j
                break

        # PnL i prisenheter
        if direction == "LONG":
            price_pnl = exit_price - entry
        else:
            price_pnl = entry - exit_price

        # R-multipel = pris-PnL / stop_dist
        r_multiple = price_pnl / stop_dist
        # Avgift uttryckt i R: två sidor * fee_pct * entry / stop_dist
        fee_r = (2 * fee_pct * entry) / stop_dist
        r_multiple -= fee_r

        trade_return = r_multiple * risk_per_trade  # avkastning på equity
        equity *= (1 + trade_return)
        equity_curve.append(equity)

        trades.append(
            Trade(
                entry_index=entry_idx,
                exit_index=exit_idx,
                direction=direction,
                entry=float(entry),
                exit=float(exit_price),
                stop_loss=float(sl),
                take_profit=float(tp),
                outcome=outcome,
                return_pct=float(trade_return),
            )
        )

        # Hoppa förbi trade-exit (inga överlappande positioner)
        i = exit_idx + 1

    return _compute_metrics(symbol, trades, equity_curve, initial_equity, max_hold)


def _compute_metrics(
    symbol: str,
    trades: list[Trade],
    equity_curve: list[float],
    initial_equity: float,
    max_hold: int,
) -> BacktestResult:
    n_trades = len(trades)
    if n_trades == 0:
        logger.warning("Inga trades genererades för %s i backtesten.", symbol)
        return BacktestResult(
            symbol=symbol, n_trades=0, win_rate=0.0, profit_factor=0.0,
            max_drawdown=0.0, sharpe_ratio=0.0, total_return=0.0,
            final_equity=initial_equity, initial_equity=initial_equity,
            trades=[], equity_curve=equity_curve,
        )

    returns = np.array([t.return_pct for t in trades])
    wins = returns[returns > 0]
    losses = returns[returns < 0]

    win_rate = len(wins) / n_trades
    gross_profit = wins.sum()
    gross_loss = -losses.sum()
    profit_factor = (
        gross_profit / gross_loss if gross_loss > 0 else float("inf")
    )

    # Max drawdown på equity-kurvan
    eq = np.array(equity_curve)
    running_max = np.maximum.accumulate(eq)
    drawdowns = (eq - running_max) / running_max
    max_drawdown = float(drawdowns.min())  # negativt tal

    # Sharpe: beräknas på per-trade-avkastning och annualiseras grovt med
    # roten ur uppskattat antal trades per år (givet genomsnittlig hålltid).
    mean_r = returns.mean()
    std_r = returns.std(ddof=1) if n_trades > 1 else 0.0
    if std_r > 0:
        trades_per_year = _CANDLES_PER_YEAR / max(max_hold, 1)
        sharpe = (mean_r / std_r) * math.sqrt(trades_per_year)
    else:
        sharpe = 0.0

    final_equity = float(eq[-1])
    total_return = (final_equity - initial_equity) / initial_equity

    result = BacktestResult(
        symbol=symbol,
        n_trades=n_trades,
        win_rate=win_rate,
        profit_factor=profit_factor,
        max_drawdown=max_drawdown,
        sharpe_ratio=float(sharpe),
        total_return=total_return,
        final_equity=final_equity,
        initial_equity=initial_equity,
        trades=trades,
        equity_curve=equity_curve,
    )
    logger.info(
        "Backtest %s | trades=%d win=%.1f%% PF=%.2f MDD=%.1f%% ret=%.1f%%",
        symbol, n_trades, win_rate * 100, profit_factor,
        max_drawdown * 100, total_return * 100,
    )
    return result
