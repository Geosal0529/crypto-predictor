# Crypto Futures Predictor — 15m riktningsanalys (KuCoin Futures)

Ett produktionsklart Python-system som hämtar 15-minuters candles från
**KuCoin Futures**, bygger tekniska features, tränar och jämför tre
maskininlärningsmodeller (XGBoost, LightGBM, Random Forest) och predicerar
**sannolikheten att nästa 15m-candle stänger bullish eller bearish**.
Systemet inkluderar riskhantering, backtesting och en Streamlit-dashboard.

> ⚠️ **Viktigt:** Systemet lägger **ALDRIG riktiga ordrar**. Det analyserar
> endast marknaden och genererar signaler. Ingen orderfunktionalitet finns
> i koden. Detta är ett analys-/forskningsverktyg, inte finansiell rådgivning.

---

## Innehåll

1. [Funktioner](#funktioner)
2. [Mappstruktur](#mappstruktur)
3. [Installation](#installation)
4. [Konfiguration](#konfiguration)
5. [Användning steg för steg](#användning-steg-för-steg)
6. [Hur det fungerar](#hur-det-fungerar)
7. [Prediktionsformat](#prediktionsformat)
8. [Riskhantering](#riskhantering)
9. [Backtesting](#backtesting)
10. [Dashboard](#dashboard)
11. [Tester](#tester)
12. [Begränsningar & disclaimer](#begränsningar--disclaimer)

---

## Funktioner

- **Datainsamling** från KuCoin Futures publika market-data-API (inga nycklar krävs).
- **Lokal lagring** i parquet, med **inkrementell, automatiserbar uppdatering**.
- **Stöd för flera symboler** samtidigt.
- **Features:** RSI, MACD, EMA 9/21/50/200, ATR, Bollinger Bands, volymförändring,
  prisförändring, trendstyrka (ADX) och candlestick-patterns.
- **Tre modeller** jämförs (XGBoost, LightGBM, Random Forest) med Accuracy,
  Precision, Recall, F1 och Confusion Matrix. **Bästa modellen väljs automatiskt.**
- **Prediktion** med tradingfilter (signal endast vid > 65 % sannolikhet).
- **Riskhantering:** stop loss, take profit, risk/reward, ATR-baserad positionering.
- **Backtest:** win rate, profit factor, max drawdown, Sharpe ratio, total return, antal trades.
- **Streamlit-dashboard** med livepris, candles, indikatorer, sannolikheter, signal och backtest.
- **Logging, felhantering, enhetstester** och miljövariabler genomgående.

---

## Mappstruktur

```
crypto-futures-predictor/
├── README.md
├── requirements.txt
├── .env.example              # Mall för miljövariabler
├── .gitignore
├── config/
│   └── config.py             # Central konfiguration (laddar .env)
├── src/
│   ├── data/
│   │   ├── kucoin_client.py  # KuCoin Futures API-klient (endast läsning)
│   │   └── data_manager.py   # Lokal lagring + inkrementell uppdatering
│   ├── features/
│   │   ├── indicators.py     # Tekniska indikatorer (från grunden)
│   │   └── feature_engineering.py  # Feature-matris + målvariabel
│   ├── models/
│   │   ├── train.py          # Träning, jämförelse, autoval av bästa modell
│   │   └── predict.py        # Prediktion + tradingfilter
│   ├── risk/
│   │   └── risk_manager.py   # SL/TP, R/R, ATR-positionering
│   ├── backtest/
│   │   └── backtester.py     # Event-driven backtest + nyckeltal
│   └── utils/
│       └── logger.py         # Enhetlig logging
├── dashboard/
│   └── app.py                # Streamlit-dashboard
├── scripts/
│   ├── update_data.py        # CLI: uppdatera data
│   ├── train_models.py       # CLI: träna modeller
│   └── run_backtest.py       # CLI: kör backtest
├── tests/
│   └── test_indicators.py    # Enhetstester (pytest)
├── data/                     # Lokal candle-data (parquet) — genereras
├── artifacts/                # Sparade modeller + metrics — genereras
└── logs/                     # Loggfiler — genereras
```

---

## Installation

Kräver **Python 3.12**.

```bash
# 1. Gå in i projektmappen
cd crypto-futures-predictor

# 2. Skapa och aktivera virtuell miljö
python3.12 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Installera beroenden
pip install --upgrade pip
pip install -r requirements.txt

# 4. Skapa din .env från mallen
cp .env.example .env
```

> **macOS-tips:** LightGBM kräver OpenMP. Installera vid behov: `brew install libomp`.

---

## Konfiguration

All konfiguration sker via miljövariabler i `.env` (se `.env.example`).
De viktigaste:

| Variabel | Beskrivning | Default |
|---|---|---|
| `SYMBOLS` | Kommaseparerade futures-symboler | `XBTUSDTM,ETHUSDTM` |
| `GRANULARITY_MINUTES` | Candle-upplösning | `15` |
| `HISTORY_LOOKBACK_CANDLES` | Antal candles vid full backfill | `5000` |
| `SIGNAL_THRESHOLD` | Sannolikhetströskel för signal | `0.65` |
| `RISK_PER_TRADE` | Andel kapital som riskeras per trade | `0.01` |
| `ATR_STOP_MULTIPLIER` | SL-avstånd i ATR | `1.5` |
| `RISK_REWARD_RATIO` | TP/SL-förhållande | `2.0` |
| `ACCOUNT_EQUITY` | Antaget kapital för positionsstorlek | `10000` |
| `LOG_LEVEL` | Loggnivå | `INFO` |

**API-nycklar behövs inte** — endast publika market-data-endpoints används.
Nyckelfälten finns med för dem som vill bygga vidare med autentiserade endpoints.

KuCoin-symboler för futures: `XBTUSDTM` = BTC, `ETHUSDTM` = ETH, `SOLUSDTM` = SOL, osv.

---

## Användning steg för steg

```bash
# Steg 1 — Hämta historisk data för alla symboler i .env
python -m scripts.update_data

# (valfritt) Bara vissa symboler:
python -m scripts.update_data --symbols XBTUSDTM ETHUSDTM

# Steg 2 — Träna & jämför modeller, spara bästa per symbol
python -m scripts.train_models
# Välj annan urvalsmetrik:
python -m scripts.train_models --metric accuracy

# Steg 3 — Kör backtest på de sparade modellerna
python -m scripts.run_backtest

# Steg 4 — Starta dashboarden
streamlit run dashboard/app.py
```

### Automatisk datauppdatering

Lägg `update_data` i cron (Linux/macOS) eller Task Scheduler (Windows) så att
ny data hämtas löpande, t.ex. var 15:e minut:

```cron
*/15 * * * * cd /sökväg/till/crypto-futures-predictor && /sökväg/.venv/bin/python -m scripts.update_data
```

### Använd prediktion i egen kod

```python
from src.data.data_manager import DataManager
from src.models.predict import predict_next

dm = DataManager()
df = dm.get_data("XBTUSDTM")          # läser lokal data
print(predict_next("XBTUSDTM", df))   # -> dict med sannolikheter + signal
```

---

## Hur det fungerar

1. **Data:** `kucoin_client.py` paginerar bakåt över `/api/v1/kline/query` och
   normaliserar till en DataFrame (UTC-tid, numeriska kolumner). `data_manager.py`
   sparar till parquet och gör inkrementella uppdateringar.
2. **Features:** `indicators.py` beräknar alla indikatorer från grunden;
   `feature_engineering.py` sätter ihop feature-matrisen och **målvariabeln**.
3. **Mål:** `target = 1` om **nästa** candle stänger bullish (`close > open`),
   annars `0`. Target skiftas `-1` så att features (info t.o.m. candle *t*)
   förutsäger candle *t+1* — **inget look-ahead-läckage** (verifieras i test).
4. **Träning:** kronologisk train/test-split (ingen shuffling), `StandardScaler`
   + klassificerare i en `Pipeline`. Tre modeller tränas, utvärderas och den
   bästa (default efter F1) sparas som artefakt.
5. **Prediktion:** senaste fullständiga feature-raden matas in; `predict_proba`
   ger bull-sannolikhet. Tradingfiltret avgör `LONG`/`SHORT`/`NO TRADE`.

---

## Prediktionsformat

`predict_next(...)` returnerar:

```json
{
  "symbol": "XBTUSDTM",
  "model": "xgboost",
  "bull_probability": 0.67,
  "bear_probability": 0.33,
  "signal": "LONG",
  "confidence": "HIGH",
  "threshold": 0.65
}
```

**Tradingfilter:**
- `bull_probability > 0.65` → `LONG`
- `bear_probability > 0.65` → `SHORT`
- annars → `NO TRADE`

**Confidence:** `HIGH` (≥ 0.75), `MEDIUM` (≥ 0.65), annars `LOW`.

---

## Riskhantering

`risk_manager.compute_risk_plan(direction, entry, atr)` beräknar:

- **Stop loss:** `entry ∓ (ATR_STOP_MULTIPLIER × ATR)`
- **Take profit:** `entry ± (RISK_REWARD_RATIO × SL-avstånd)`
- **Risk/reward:** konfigurerbart förhållande
- **Positionsstorlek:** `(ACCOUNT_EQUITY × RISK_PER_TRADE) / SL-avstånd`
  så att en träffad SL ≈ det avsedda riskbeloppet.

---

## Backtesting

`backtester.run_backtest(symbol, df)` simulerar trades på den kronologiskt
sista delen av datan med modellens signaler och ATR-baserad SL/TP, och
rapporterar:

- **Win rate**, **Profit factor**, **Max drawdown**, **Sharpe ratio**,
  **Total return**, **Antal trades** samt en **equity-kurva**.

Antaganden (dokumenterade i koden): entry på nästa candles open, SL antas
träffa före TP om båda nås i samma candle (konservativt), inga överlappande
positioner, avgifter via `fee_pct`. Sharpe beräknas på per-trade-avkastning
och annualiseras grovt.

---

## Dashboard

```bash
streamlit run dashboard/app.py
```

Mobil-först gränssnitt med två flikar:

- **🔮 Prediktion** — skriv en coin (t.ex. `XRP`, `BTC`, `SOL`) och få bull/bear-
  sannolikhet, signal, confidence, riskplan, candles, indikatorer och backtest.
  Saknas en tränad modell för coinet tränas en **automatiskt** (on-demand) första
  gången, sedan cachas den.
- **⭐ Rekommendation** — skannar listan i `SCAN_SYMBOLS` och föreslår den coin
  som har **störst chans att träffa rätt** (högst riktningssannolikhet ovan tröskeln).

---

## Få en mobil-länk (gratis deploy)

En riktig prediktion kräver att Python-modellerna körs på en server — det går
inte i en ren webbläsarsida (exchange-API:er blockerar webbläsaranrop via CORS).
Enklaste gratisvägen till en **URL du öppnar i mobilen**:

**Streamlit Community Cloud** (ca 10 min):

1. Skapa ett gratis GitHub-konto och ett nytt repo, t.ex. `crypto-predictor`.
2. Lägg upp hela projektmappen i repot (inkl. `requirements.txt`, `packages.txt`,
   `dashboard/app.py`). Ladda **inte** upp `.env` — den ska vara hemlig.
3. Gå till <https://share.streamlit.io>, logga in med GitHub, klicka **New app**.
4. Välj repot, sätt **Main file path** till `dashboard/app.py`, klicka **Deploy**.
5. (Valfritt) Under **Advanced settings → Secrets** kan du lägga miljövariabler,
   t.ex. `SIGNAL_THRESHOLD = "0.65"`. API-nycklar behövs inte.
6. Du får en länk som `https://dittnamn-crypto-predictor.streamlit.app` —
   öppna den i mobilen och lägg till på hemskärmen.

> Första prediktionen per coin tar längre tid (data hämtas + modell tränas),
> därefter cachas allt. På Community Cloud (begränsat RAM) håll `SCAN_SYMBOLS`
> till en handfull coins.

**Alternativ hosting:** Hugging Face Spaces (Streamlit-mall), Render, Railway,
eller en egen VPS. Alla kör server-side Python utan CORS-problem.

---

## Datakälla — varför KuCoin räcker

Eftersom du lägger ordern på KuCoin är **KuCoins eget publika API den bästa
datakällan** — det är exakt samma instrument, ingen "mismatch". De stora
börserna (Binance, Bybit, OKX) rör sig dessutom nästan identiskt på 15m-nivå för
likvida coins, så de "matchar" om du vill ha en korskontroll, men de tillför
ingen bättre riktningsgissning och introducerar små basis-skillnader. Träna och
prediktera på KuCoin-data.

---

## Tester

```bash
pytest -q
```

Testerna täcker indikatorgränser, feature-matrisens form, **frånvaro av
look-ahead i målvariabeln**, samt riskberäkningar — allt på syntetisk data.

---

## Begränsningar & disclaimer

- Modellerna predicerar en svår, brusig signal. Hög accuracy är inte att vänta;
  ~50 % på slumpmässig data är korrekt beteende (visar att läckage saknas).
- Backtesten är förenklad och fångar inte allt (orderbok, partiella fills,
  exakt slippage, finansieringsavgifter).
- **Detta är inte finansiell rådgivning.** Systemet är ett analysverktyg och
  lägger inga ordrar. Använd på egen risk.
- En ofarlig `UserWarning` från LightGBM om "valid feature names" kan synas
  vid träning/prediktion (StandardScaler ger numpy-array till klassificeraren).
  Den påverkar inte resultaten.
```
