"""
train.py
========
Tränar och jämför tre modeller (XGBoost, LightGBM, Random Forest) för att
predicera om nästa 15m-candle stänger bullish.

- Tidsserie-medveten split (ingen shuffling; tränar på äldre, testar på nyare).
- Standardiserar features (StandardScaler) i en sklearn Pipeline.
- Rapporterar Accuracy, Precision, Recall, F1 och Confusion Matrix.
- Väljer automatiskt bästa modell (default: F1) och sparar artefakt + metrics.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

from config.config import settings
from src.data.data_manager import DataManager
from src.features.feature_engineering import FEATURE_COLUMNS, get_training_matrix
from src.utils.logger import get_logger

logger = get_logger(__name__)


@dataclass
class ModelResult:
    """Resultat för en enskild modell."""

    name: str
    accuracy: float
    precision: float
    recall: float
    f1: float
    confusion_matrix: list[list[int]]
    pipeline: Pipeline = field(repr=False, default=None)

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "accuracy": round(self.accuracy, 4),
            "precision": round(self.precision, 4),
            "recall": round(self.recall, 4),
            "f1": round(self.f1, 4),
            "confusion_matrix": self.confusion_matrix,
        }


def _build_models() -> dict[str, Any]:
    """Instansiera de tre klassificerarna med rimliga defaults."""
    return {
        "xgboost": XGBClassifier(
            n_estimators=300,
            max_depth=5,
            learning_rate=0.05,
            subsample=0.9,
            colsample_bytree=0.9,
            eval_metric="logloss",
            tree_method="hist",
            random_state=42,
            n_jobs=-1,
        ),
        "lightgbm": LGBMClassifier(
            n_estimators=300,
            max_depth=-1,
            num_leaves=31,
            learning_rate=0.05,
            subsample=0.9,
            colsample_bytree=0.9,
            random_state=42,
            n_jobs=-1,
            verbose=-1,
        ),
        "random_forest": RandomForestClassifier(
            n_estimators=400,
            max_depth=12,
            min_samples_leaf=5,
            random_state=42,
            n_jobs=-1,
        ),
    }


def _time_split(
    X: pd.DataFrame, y: pd.Series, test_frac: float = 0.2
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Kronologisk train/test-split (ingen shuffling)."""
    n = len(X)
    split = int(n * (1 - test_frac))
    return (
        X.iloc[:split],
        X.iloc[split:],
        y.iloc[:split],
        y.iloc[split:],
    )


def _evaluate(
    name: str, pipeline: Pipeline, X_test: pd.DataFrame, y_test: pd.Series
) -> ModelResult:
    y_pred = pipeline.predict(X_test)
    cm = confusion_matrix(y_test, y_pred).tolist()
    return ModelResult(
        name=name,
        accuracy=accuracy_score(y_test, y_pred),
        precision=precision_score(y_test, y_pred, zero_division=0),
        recall=recall_score(y_test, y_pred, zero_division=0),
        f1=f1_score(y_test, y_pred, zero_division=0),
        confusion_matrix=cm,
        pipeline=pipeline,
    )


def train_symbol(
    symbol: str,
    df: pd.DataFrame | None = None,
    selection_metric: str = "f1",
    test_frac: float = 0.2,
) -> dict[str, Any]:
    """Träna och jämför modeller för en symbol; spara bästa modellen.

    Parameters
    ----------
    symbol : str
        Futures-symbol (t.ex. "XBTUSDTM").
    df : pd.DataFrame, optional
        OHLCV-data. Om None laddas/uppdateras via DataManager.
    selection_metric : str
        Metrik för att välja bästa modell: "f1", "accuracy", "precision", "recall".
    test_frac : float
        Andel av data som används som test (kronologiskt sista delen).

    Returns
    -------
    dict
        Sammanfattning med metrics per modell och vald bästa modell.
    """
    if df is None:
        dm = DataManager()
        df = dm.get_data(symbol, auto_update=False)

    if df.empty or len(df) < 300:
        raise ValueError(
            f"För lite data för {symbol} ({len(df)} rader). Kör datauppdatering först."
        )

    X, y = get_training_matrix(df)
    if y.nunique() < 2:
        raise ValueError(f"Målvariabeln för {symbol} har bara en klass.")

    X_train, X_test, y_train, y_test = _time_split(X, y, test_frac)
    logger.info(
        "%s: train=%d test=%d (positiv andel test=%.2f)",
        symbol,
        len(X_train),
        len(X_test),
        y_test.mean(),
    )

    results: list[ModelResult] = []
    for name, estimator in _build_models().items():
        pipe = Pipeline(
            steps=[("scaler", StandardScaler()), ("clf", estimator)]
        )
        logger.info("Tränar %s för %s ...", name, symbol)
        pipe.fit(X_train, y_train)
        res = _evaluate(name, pipe, X_test, y_test)
        logger.info(
            "%s | acc=%.3f prec=%.3f rec=%.3f f1=%.3f",
            name,
            res.accuracy,
            res.precision,
            res.recall,
            res.f1,
        )
        results.append(res)

    # Välj bästa modell enligt vald metrik
    metric_getter = {
        "f1": lambda r: r.f1,
        "accuracy": lambda r: r.accuracy,
        "precision": lambda r: r.precision,
        "recall": lambda r: r.recall,
    }[selection_metric]
    best = max(results, key=metric_getter)
    logger.info("Bästa modell för %s: %s (%s=%.3f)", symbol, best.name,
                selection_metric, metric_getter(best))

    # Spara bästa modellen (pipeline inkl. scaler) + feature-lista
    artifact = {
        "symbol": symbol,
        "model_name": best.name,
        "pipeline": best.pipeline,
        "feature_columns": FEATURE_COLUMNS,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "selection_metric": selection_metric,
    }
    joblib.dump(artifact, settings.model_path(symbol))
    logger.info("Sparade modell -> %s", settings.model_path(symbol).name)

    # Spara metrics-jämförelse som JSON
    summary = {
        "symbol": symbol,
        "trained_at": artifact["trained_at"],
        "selection_metric": selection_metric,
        "best_model": best.name,
        "models": [r.to_dict() for r in results],
        "n_train": len(X_train),
        "n_test": len(X_test),
    }
    with open(settings.metrics_path(symbol), "w", encoding="utf-8") as fh:
        json.dump(summary, fh, indent=2)
    logger.info("Sparade metrics -> %s", settings.metrics_path(symbol).name)

    return summary


def train_all(symbols: list[str] | None = None) -> dict[str, dict[str, Any]]:
    """Träna alla konfigurerade symboler."""
    symbols = symbols or settings.symbols
    out: dict[str, dict[str, Any]] = {}
    for sym in symbols:
        try:
            out[sym] = train_symbol(sym)
        except Exception as exc:  # noqa: BLE001
            logger.error("Träning misslyckades för %s: %s", sym, exc)
    return out


def ensure_model(symbol: str, max_age_hours: float = 24.0) -> bool:
    """Se till att en (färsk) modell finns för symbol; träna annars.

    Hämtar/uppdaterar data och tränar om modell saknas eller är äldre än
    ``max_age_hours``. Används för on-demand-prediktion i dashboarden.

    Returns
    -------
    bool
        True om en användbar modell finns efter anropet.
    """
    from datetime import datetime, timezone

    path = settings.model_path(symbol)
    needs_training = True
    if path.exists():
        age_h = (
            datetime.now(timezone.utc).timestamp() - path.stat().st_mtime
        ) / 3600.0
        needs_training = age_h > max_age_hours
        if not needs_training:
            logger.info("Färsk modell finns för %s (%.1f h gammal).", symbol, age_h)

    if not needs_training:
        return True

    dm = DataManager()
    logger.info("On-demand: hämtar data och tränar modell för %s ...", symbol)
    df = dm.get_data(symbol, auto_update=True)
    if df.empty or len(df) < 300:
        logger.error("För lite data för %s för att träna on-demand.", symbol)
        return False
    try:
        train_symbol(symbol, df=df)
        return True
    except Exception as exc:  # noqa: BLE001
        logger.error("On-demand-träning misslyckades för %s: %s", symbol, exc)
        return False
