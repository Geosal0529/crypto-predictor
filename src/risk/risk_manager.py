"""
risk_manager.py
===============
Riskhantering: beräknar stop loss, take profit, risk/reward och ATR-baserad
positionsstorlek. Rena beräkningar — INGEN orderläggning.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Any

from config.config import settings


@dataclass
class RiskPlan:
    """Komplett riskplan för en hypotetisk trade."""

    direction: str            # "LONG" eller "SHORT"
    entry: float
    stop_loss: float
    take_profit: float
    risk_per_unit: float      # prisavstånd entry -> SL
    reward_per_unit: float    # prisavstånd entry -> TP
    risk_reward: float
    position_size: float      # antal kontrakt/enheter
    risk_amount: float        # kapital som riskeras (valuta)
    atr: float

    def to_dict(self) -> dict[str, Any]:
        return {k: (round(v, 6) if isinstance(v, float) else v)
                for k, v in asdict(self).items()}


def compute_risk_plan(
    direction: str,
    entry: float,
    atr: float,
    equity: float | None = None,
    risk_per_trade: float | None = None,
    atr_stop_multiplier: float | None = None,
    risk_reward_ratio: float | None = None,
) -> RiskPlan:
    """Beräkna en ATR-baserad riskplan.

    Parameters
    ----------
    direction : str
        "LONG" eller "SHORT".
    entry : float
        Tänkt entrypris (t.ex. senaste close).
    atr : float
        Aktuellt ATR-värde.
    equity, risk_per_trade, atr_stop_multiplier, risk_reward_ratio :
        Override av config-värden.

    Returns
    -------
    RiskPlan
    """
    equity = equity if equity is not None else settings.account_equity
    risk_per_trade = (
        risk_per_trade if risk_per_trade is not None else settings.risk_per_trade
    )
    sl_mult = (
        atr_stop_multiplier
        if atr_stop_multiplier is not None
        else settings.atr_stop_multiplier
    )
    rr = (
        risk_reward_ratio
        if risk_reward_ratio is not None
        else settings.risk_reward_ratio
    )

    direction = direction.upper()
    if direction not in {"LONG", "SHORT"}:
        raise ValueError("direction måste vara 'LONG' eller 'SHORT'.")
    if atr <= 0:
        raise ValueError("ATR måste vara > 0 för positionsstorlek.")

    stop_distance = sl_mult * atr
    reward_distance = rr * stop_distance

    if direction == "LONG":
        stop_loss = entry - stop_distance
        take_profit = entry + reward_distance
    else:  # SHORT
        stop_loss = entry + stop_distance
        take_profit = entry - reward_distance

    risk_amount = equity * risk_per_trade
    # Positionsstorlek så att förlust vid SL ≈ risk_amount
    position_size = risk_amount / stop_distance

    return RiskPlan(
        direction=direction,
        entry=entry,
        stop_loss=stop_loss,
        take_profit=take_profit,
        risk_per_unit=stop_distance,
        reward_per_unit=reward_distance,
        risk_reward=rr,
        position_size=position_size,
        risk_amount=risk_amount,
        atr=atr,
    )
