#!/usr/bin/env python3
"""
app.py — Streamlit-dashboard (mobil-först)
=========================================
Enkelt webbgränssnitt optimerat för mobil. Skriv en coin (t.ex. "XRP" eller
"BTC") och få en prediktion för nästa 15m-candle, eller låt appen skanna en
lista av KuCoin-coins och rekommendera den med störst chans att träffa rätt.

Visar: livepris, senaste candles, indikatorer, bull/bear-sannolikhet, signal,
modellens confidence och backtest.

Kör lokalt:   streamlit run dashboard/app.py
Deploy:       se README (Streamlit Community Cloud ger en mobil-URL).

OBS: Systemet lägger ALDRIG ordrar. Endast analys och signaler.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pandas as pd  # noqa: E402
import plotly.graph_objects as go  # noqa: E402
import streamlit as st  # noqa: E402

from config.config import settings  # noqa: E402
from src.backtest.backtester import run_backtest  # noqa: E402
from src.data.data_manager import DataManager  # noqa: E402
from src.data.kucoin_client import KuCoinFuturesClient  # noqa: E402
from src.features.feature_engineering import build_features  # noqa: E402
from src.models.predict import load_model, predict_next  # noqa: E402
from src.models.recommend import scan_and_recommend  # noqa: E402
from src.models.train import ensure_model  # noqa: E402
from src.risk.risk_manager import compute_risk_plan  # noqa: E402
from src.utils.symbols import resolve_symbol  # noqa: E402

st.set_page_config(page_title="Crypto Predictor", page_icon="📈", layout="centered")


@st.cache_resource
def _client() -> KuCoinFuturesClient:
    return KuCoinFuturesClient()


@st.cache_resource
def _dm() -> DataManager:
    return DataManager(_client())


@st.cache_data(ttl=30)
def _live_price(symbol: str):
    return _client().get_last_price(symbol)


@st.cache_data(ttl=120, show_spinner=False)
def _prepare(symbol: str) -> bool:
    """Hämta data + säkerställ modell. Cachad så upprepade vyer går snabbt."""
    return ensure_model(symbol, max_age_hours=24.0)


def _candle_chart(df: pd.DataFrame, n: int = 100) -> go.Figure:
    d = df.tail(n)
    fig = go.Figure(
        data=[go.Candlestick(x=d["timestamp"], open=d["open"], high=d["high"],
                             low=d["low"], close=d["close"], name="Pris")]
    )
    feats = build_features(df).tail(n)
    for col, color in [("ema21", "#ff9f43"), ("ema50", "#54a0ff"),
                       ("ema200", "#5f27cd")]:
        if col in feats:
            fig.add_trace(go.Scatter(x=feats["timestamp"], y=feats[col],
                          mode="lines", name=col.upper(),
                          line=dict(width=1, color=color)))
    fig.update_layout(height=360, xaxis_rangeslider_visible=False,
                      margin=dict(l=4, r=4, t=10, b=4),
                      legend=dict(orientation="h", y=1.05))
    return fig


def _render_prediction(symbol: str, threshold: float) -> None:
    """Hämta data, säkerställ modell och visa prediktion + detaljer."""
    with st.spinner(f"Analyserar {symbol} ..."):
        ok = _prepare(symbol)
        df = _dm().get_data(symbol, auto_update=False)

    if not ok or df.empty:
        st.error(
            f"Kunde inte hämta data/träna modell för **{symbol}**. "
            "Kontrollera att symbolen finns på KuCoin Futures."
        )
        return

    live = _live_price(symbol)
    last_close = float(df["close"].iloc[-1])

    c1, c2 = st.columns(2)
    c1.metric("Livepris", f"{live:,.4f}" if live else f"{last_close:,.4f}")
    c2.metric(
        "Senaste candle",
        "🟢 Bullish" if df["close"].iloc[-1] > df["open"].iloc[-1] else "🔴 Bearish",
    )

    pred = predict_next(symbol, df, threshold=threshold)
    bull = pred.get("bull_probability") or 0.0
    bear = pred.get("bear_probability") or 0.0
    signal = pred.get("signal", "NO TRADE")
    conf = pred.get("confidence", "LOW")
    icon = {"LONG": "🟢", "SHORT": "🔴", "NO TRADE": "⚪"}.get(signal, "⚪")

    st.markdown(f"### {icon} {signal} &nbsp; · &nbsp; {conf}")
    p1, p2 = st.columns(2)
    p1.metric("Bull", f"{bull*100:.1f}%")
    p2.metric("Bear", f"{bear*100:.1f}%")
    st.progress(min(max(bull, 0.0), 1.0), text=f"Bull {bull*100:.0f}%")
    st.caption(f"Modell: {pred.get('model')} · tröskel {threshold*100:.0f}%")

    if signal in {"LONG", "SHORT"}:
        feats = build_features(df)
        atr = float(feats["atr"].dropna().iloc[-1])
        plan = compute_risk_plan(signal, last_close, atr)
        st.markdown("**Riskplan (hypotetisk):**")
        st.dataframe(
            pd.DataFrame([{
                "Entry": round(plan.entry, 4),
                "Stop loss": round(plan.stop_loss, 4),
                "Take profit": round(plan.take_profit, 4),
                "R/R": plan.risk_reward,
                "Storlek": round(plan.position_size, 4),
            }]),
            use_container_width=True, hide_index=True,
        )

    with st.expander("📊 Candles & indikatorer"):
        st.plotly_chart(_candle_chart(df), use_container_width=True)
        feats = build_features(df)
        latest = feats.iloc[-1]
        ind_map = {
            "RSI(14)": "rsi", "MACD": "macd", "EMA9": "ema9", "EMA21": "ema21",
            "EMA50": "ema50", "EMA200": "ema200", "ATR(14)": "atr",
            "BB %B": "bb_pct_b", "ADX": "adx", "Volymförändr.": "volume_change",
            "Prisförändr.": "price_change",
        }
        show = {k: round(float(latest[v]), 4) for k, v in ind_map.items()
                if v in feats and pd.notna(latest[v])}
        st.dataframe(pd.DataFrame(show, index=["Värde"]).T,
                     use_container_width=True)

    with st.expander("🧪 Backtest"):
        if st.button("Kör backtest", key=f"bt_{symbol}"):
            with st.spinner("Backtestar ..."):
                try:
                    res = run_backtest(symbol, df, threshold=threshold)
                    s = res.summary()
                    b1, b2, b3 = st.columns(3)
                    b1.metric("Trades", s["n_trades"])
                    b2.metric("Win rate", f"{s['win_rate']*100:.0f}%")
                    b3.metric("Profit factor", f"{s['profit_factor']:.2f}")
                    b4, b5, b6 = st.columns(3)
                    b4.metric("Max DD", f"{s['max_drawdown']*100:.0f}%")
                    b5.metric("Sharpe", f"{s['sharpe_ratio']:.2f}")
                    b6.metric("Avkastn.", f"{s['total_return']*100:.0f}%")
                    if res.equity_curve:
                        eq = go.Figure(go.Scatter(y=res.equity_curve, mode="lines"))
                        eq.update_layout(height=240, margin=dict(l=4, r=4, t=10, b=4))
                        st.plotly_chart(eq, use_container_width=True)
                except Exception as exc:  # noqa: BLE001
                    st.error(f"Backtest misslyckades: {exc}")


def main() -> None:
    st.title("📈 Crypto Predictor")
    st.caption("Endast analys & signaler — lägger **inga** ordrar. Ej finansiell rådgivning.")

    threshold = st.slider("Signaltröskel", 0.50, 0.90,
                          float(settings.signal_threshold), 0.01)

    tab_predict, tab_recommend = st.tabs(["🔮 Prediktion", "⭐ Rekommendation"])

    # --- Flik 1: skriv en coin --------------------------------------- #
    with tab_predict:
        with st.form("predict_form"):
            raw = st.text_input("Skriv en coin (t.ex. XRP, BTC, SOL)", value="BTC")
            submitted = st.form_submit_button("Prediktera", use_container_width=True)
        if submitted and raw.strip():
            symbol = resolve_symbol(raw)
            st.caption(f"KuCoin-symbol: `{symbol}`")
            _render_prediction(symbol, threshold)

    # --- Flik 2: rekommendera bästa coin ----------------------------- #
    with tab_recommend:
        st.write(
            "Skannar en lista av KuCoin-coins och föreslår den med störst "
            "riktningsövertygelse just nu."
        )
        st.caption("Coins: " + ", ".join(settings.scan_symbols))
        if st.button("Hitta bästa coin", use_container_width=True):
            with st.spinner("Skannar marknaden (kan ta en stund första gången) ..."):
                result = scan_and_recommend(threshold=threshold)
            rec = result.get("recommendation")
            if rec:
                icon = {"LONG": "🟢", "SHORT": "🔴"}.get(rec["signal"], "⚪")
                wr = rec.get("backtest_win_rate")
                wr_txt = f", historik {wr*100:.0f}% win" if wr is not None else ""
                st.success(
                    f"**Rekommendation: {rec['symbol']}** {icon} {rec['signal']} "
                    f"(poäng {rec['score']*100:.0f}, {rec['edge']*100:.1f}% "
                    f"övertygelse{wr_txt}, {rec['confidence']})"
                )
            else:
                st.info("Ingen coin når tröskeln just nu — NO TRADE överallt.")
            if result["ranked"]:
                table = pd.DataFrame(result["ranked"])[
                    ["symbol", "signal", "score", "edge",
                     "backtest_win_rate", "backtest_trades", "confidence"]
                ]
                table.columns = ["Symbol", "Signal", "Poäng", "Övertygelse",
                                 "Win rate", "Trades", "Conf."]
                st.dataframe(table, use_container_width=True, hide_index=True)


if __name__ == "__main__":
    main()
