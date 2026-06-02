"""
logger.py
=========
Enhetlig logging för hela systemet. Skapar en logger med både konsol-
och roterande filhandler. Anropa `get_logger(__name__)` i varje modul.
"""
from __future__ import annotations

import logging
from logging.handlers import RotatingFileHandler

from config.config import settings

_CONFIGURED: set[str] = set()

_FORMAT = "%(asctime)s | %(levelname)-7s | %(name)s | %(message)s"
_DATEFMT = "%Y-%m-%d %H:%M:%S"


def get_logger(name: str) -> logging.Logger:
    """Returnera en konfigurerad logger.

    Parameters
    ----------
    name : str
        Loggernamn, normalt ``__name__``.
    """
    logger = logging.getLogger(name)
    if name in _CONFIGURED:
        return logger

    logger.setLevel(settings.log_level)
    formatter = logging.Formatter(_FORMAT, datefmt=_DATEFMT)

    # Konsol
    console = logging.StreamHandler()
    console.setLevel(settings.log_level)
    console.setFormatter(formatter)
    logger.addHandler(console)

    # Roterande fil (max 5 MB * 3 backups)
    file_handler = RotatingFileHandler(
        settings.log_dir / "app.log",
        maxBytes=5 * 1024 * 1024,
        backupCount=3,
        encoding="utf-8",
    )
    file_handler.setLevel(settings.log_level)
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

    # Hindra dubbel-loggning via root-loggern
    logger.propagate = False

    _CONFIGURED.add(name)
    return logger
