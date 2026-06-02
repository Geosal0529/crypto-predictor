"""
recommend.py
============
Skannar en lista av KuCoin-coins, kör prediktion för var och en och
rekommenderar den med störst chans att träffa rätt.

Rankingen bygger på en SAMMANSATT poäng (composite score) som väger ihop:
  1. Modellens nuvarande riktningsövertygelse (edge = max(bull, bear)), och
  2. Coinets HISTORISKA träffsäkerhet i backtest (win rate),
så att en coin som modellen är säker på men som historiskt presterat dåligt
rankas lägre än en med något lägre övertygelse men bättre historik.

Coins med för få historiska trades får en neutral prior (0.5) istället för
sin (opålitliga) win rate, så att de inte över- eller underviktas felaktigt.
"""
from __future__ import annotations

from typing import Any

from config.config import settings
from src.backtest.backtester import run_backtest
from src.data.data_manager import DataManager
from src.models.predict import predict_next
from src.models.train import ensure_model
from src.utils.logger import get_logger

logger = get_logger(__name__)

# Minsta antal historiska trades för att lita på en coins win rate.
_MIN_TRADES_FOR_TRUST = 10
# Neutral prior när historik saknas/är för tunn.
_NEUTRAL_WINRATE = 0.5


def composite_score(
    edge: float,
    win_rate: float | None,
    n_trades: int,
    min_trades: int = _MIN_TRADES_FOR_TRUST,
    edge_weight: float = 0.5,
) -> float:
    """Väg ihop nuvarande övertygelse och historisk träffsäkerhet.

    Parameters
    ----------
    edge : float
        Modellens riktningssannolikhet just nu, max(bull, bear) i [0.5, 1.0].
    win_rate : float | None
        Historisk backtest-win-rate i [0, 1], eller None om okänd.
    n_trades : int
        Antal historiska trades bakom win_rate.
    min_trades : int
        Tröskel för att lita på win_rate. Under denna används neutral prior.
    edge_weight : float
        Vikt på nuvarande övertygelse (resten viktas på historik), i [0, 1].

    Returns
    -------
    float
        Sammanvägd poäng i [0, 1]. Högre = bättre.
    """
    reliability = (
        win_rate if (win_rate is not None and n_trades >= min_trades)
        else _NEUTRAL_WINRATE
    )
    edge_weight = min(max(edge_weight, 0.0), 1.0)
    return edge_weight * edge + (1.0 - edge_weight) * reliability


def _backtest_stats(symbol: str, df, threshold: float) -> tuple[float | None, int, float]:
    """Returnera (win_rate, n_trades, profit_factor) eller (None, 0, 0) vid fel."""
    try:
        res = run_backtest(symbol, df, threshold=threshold)
        return res.win_rate, res.n_trades, res.profit_factor
    except Exception as exc:  # noqa: BLE001
        logger.warning("Backtest för %s misslyckades vid skanning: %s", symbol, exc)
        return None, 0, 0.0


def scan_and_recommend(
    symbols: list[str] | None = None,
    threshold: float | None = None,
    auto_train: bool = True,
    max_age_hours: float = 24.0,
    weight_by_backtest: bool = True,
    edge_weight: float = 0.5,
) -> dict[str, Any]:
    """Skanna symboler och returnera rankad lista + rekommendation.

    Parameters
    ----------
    symbols : list[str], optional
        KuCoin-symboler att skanna. Default: config.scan_symbols.
    threshold : float, optional
        Signaltröskel. Default från config.
    auto_train : bool
        Träna saknade/föråldrade modeller on-demand.
    max_age_hours : float
        Maxålder på modell innan omträning (vid auto_train).
    weight_by_backtest : bool
        Om True vägs historisk win rate in i rankingen (annars bara edge).
    edge_weight : float
        Vikt på nuvarande övertygelse vs. historik (0.5 = lika).

    Returns
    -------
    dict
        {
          "ranked": [ {symbol, signal, bull_probability, bear_probability,
                       confidence, edge, backtest_win_rate, backtest_trades,
                       profit_factor, score}, ... ],   # sorterad på score
          "recommendation": <bästa tradable dict eller None>,
          "scanned": <antal>,
          "weighted_by_backtest": <bool>,
        }
    """
    symbols = symbols or settings.scan_symbols
    threshold = threshold if threshold is not None else settings.signal_threshold
    dm = DataManager()

    rows: list[dict[str, Any]] = []
    for sym in symbols:
        try:
            if auto_train and not ensure_model(sym, max_age_hours=max_age_hours):
                logger.warning("Hoppar över %s (ingen modell).", sym)
                continue
            df = dm.get_data(sym, auto_update=False)
            if df.empty:
                continue
            pred = predict_next(sym, df, threshold=threshold)
            if pred.get("bull_probability") is None:
                continue
            bull = pred["bull_probability"]
            bear = pred["bear_probability"]
            edge = max(bull, bear)

            if weight_by_backtest:
                win_rate, n_trades, pf = _backtest_stats(sym, df, threshold)
            else:
                win_rate, n_trades, pf = None, 0, 0.0

            score = composite_score(
                edge, win_rate, n_trades, edge_weight=edge_weight
            )

            rows.append(
                {
                    "symbol": sym,
                    "signal": pred["signal"],
                    "bull_probability": bull,
                    "bear_probability": bear,
                    "confidence": pred["confidence"],
                    "model": pred.get("model"),
                    "edge": round(edge, 4),
                    "backtest_win_rate": round(win_rate, 4) if win_rate is not None else None,
                    "backtest_trades": n_trades,
                    "profit_factor": round(pf, 4),
                    "score": round(score, 4),
                }
            )
        except Exception as exc:  # noqa: BLE001
            logger.error("Skanning misslyckades för %s: %s", sym, exc)

    # Sortera fallande på sammanvägd poäng
    rows.sort(key=lambda r: r["score"], reverse=True)

    # Rekommendation = högsta score bland coins som faktiskt ger en signal
    tradable = [r for r in rows if r["signal"] in {"LONG", "SHORT"}]
    recommendation = tradable[0] if tradable else None

    logger.info(
        "Skanning klar: %d coins, rekommendation=%s (score=%.3f)",
        len(rows),
        recommendation["symbol"] if recommendation else "ingen",
        recommendation["score"] if recommendation else 0.0,
    )
    return {
        "ranked": rows,
        "recommendation": recommendation,
        "scanned": len(rows),
        "weighted_by_backtest": weight_by_backtest,
        "threshold": threshold,
    }
