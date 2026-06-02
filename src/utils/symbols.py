"""
symbols.py
==========
Hjälpfunktioner för att översätta användarvänliga coin-namn (t.ex. "XRP",
"BTC", "btc/usdt") till KuCoin Futures-symboler (t.ex. "XRPUSDTM",
"XBTUSDTM") samt validera mot aktiva kontrakt.

KuCoin använder "XBT" istället för "BTC" för Bitcoin.
"""
from __future__ import annotations

from src.data.kucoin_client import KuCoinFuturesClient
from src.utils.logger import get_logger

logger = get_logger(__name__)

# Manuella alias för fall där coin-koden skiljer sig från KuCoins.
_ALIASES = {
    "BTC": "XBT",
    "BITCOIN": "XBT",
}

_SUFFIXES = ("USDTM", "USDT", "PERP", "USD")


def resolve_symbol(user_input: str) -> str:
    """Översätt fri text till en KuCoin Futures-symbol.

    Exempel:
        "xrp"        -> "XRPUSDTM"
        "BTC"        -> "XBTUSDTM"
        "ETH/USDT"   -> "ETHUSDTM"
        "SOLUSDTM"   -> "SOLUSDTM"
    """
    s = user_input.strip().upper().replace("/", "").replace("-", "").replace(" ", "")
    if s.endswith("USDTM"):
        return s
    for suf in _SUFFIXES:
        if s.endswith(suf):
            s = s[: -len(suf)]
            break
    s = _ALIASES.get(s, s)
    return f"{s}USDTM"


def is_valid_symbol(symbol: str, client: KuCoinFuturesClient | None = None) -> bool:
    """Kontrollera att symbolen finns bland aktiva KuCoin-kontrakt.

    Returnerar True även om listan inte kunde hämtas (för att inte blockera
    offline-läge) — då loggas en varning istället.
    """
    client = client or KuCoinFuturesClient()
    active = client.get_active_symbols()
    if not active:
        logger.warning("Kunde inte hämta aktiva kontrakt; hoppar över validering.")
        return True
    return symbol in set(active)
