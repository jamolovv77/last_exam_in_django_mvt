"""Live prices of precious metals and currencies for the /narkh/ page.

Everything is kept in memory and refreshed by one background thread, so that
visitors never wait for other websites and the database can stay asleep.
After a restart the data is collected again within a few seconds.

Sources: gold-api.com (live prices), National Bank of Tajikistan (currencies),
fawazahmed0/currency-api (one price per day, for the charts).
"""
import json
import logging
import os
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from .rates import GOLD_URL, NBT_URL, OUNCE_GRAMS, _get

logger = logging.getLogger(__name__)

METALS = ("XAU", "XAG", "XPT", "XPD")          # gold, silver, platinum, palladium
CURRENCIES = ("USD", "EUR", "RUB", "CNY")
HISTORY_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{day}/v1/currencies/usd.min.json"

LIVE_EVERY = 2 * 60                            # seconds
CURRENCY_EVERY = 30 * 60
HISTORY_EVERY = 6 * 60 * 60
DAILY_DAYS, ALL_DAYS = 92, 365                 # older than 92 days: one point a week
MAX_JUMP = 0.25                                # a bigger change in a day is a mistake of the source

_lock = threading.Lock()
_thread = None
_live = {"metals": {}, "updated": None, "currencies": {}}
_history = {}                                  # "2026-12-15" -> [XAU, XAG, XPT, XPD, somoni per dollar]


def _last_day():
    return _history[max(_history)] if _history else None


def update_live():
    """Dollars per troy ounce, right now."""
    last = _last_day()
    fresh = {}
    for index, symbol in enumerate(METALS):
        try:
            price = float(json.loads(_get(GOLD_URL.replace("XAU", symbol)))["price"])
        except Exception as error:
            logger.warning("Live price of %s failed: %s", symbol, error)
            continue
        if price <= 0 or (last and abs(price - last[index]) > MAX_JUMP * last[index]):
            logger.warning("Strange price of %s ignored: %s", symbol, price)
            continue
        fresh[symbol] = price
    with _lock:
        _live["metals"] = {**_live["metals"], **fresh}
        if "XAU" in fresh:
            _live["updated"] = timezone.now().isoformat(timespec="seconds")


def _bank_day(day):
    page = _get(NBT_URL.format(date=day.isoformat()))
    values = {}
    for code in CURRENCIES:
        found = re.search(
            rf"<CharCode>{code}</CharCode>\s*<Nominal>(\d+)</Nominal>\s*<Name>[^<]*</Name>\s*<Value>([\d.]+)</Value>", page)
        if found and float(found[2]) > 0:
            values[code] = float(found[2]) / int(found[1])
    return values


def update_currencies():
    """Somoni for one unit, today and yesterday."""
    today = timezone.localdate()
    now, before = _bank_day(today), _bank_day(today - timedelta(days=1))
    if now:
        with _lock:
            _live["currencies"] = {code: [value, before.get(code)] for code, value in now.items()}


def _fetch_day(day):
    try:
        usd = json.loads(_get(HISTORY_URL.format(day=day)))["usd"]
        return day, [round(1 / usd[symbol.lower()], 3) for symbol in METALS] + [round(usd["tjs"], 4)]
    except Exception:
        return day, None  # a day without data is simply not on the chart


def _wanted_days(today):
    return [(today - timedelta(days=back)).isoformat() for back in range(1, ALL_DAYS + 1)
            if back <= DAILY_DAYS or back % 7 == 0]


def update_history():
    today = timezone.localdate()
    missing = [day for day in _wanted_days(today) if day not in _history]
    with ThreadPoolExecutor(max_workers=6) as pool:
        found = {day: row for day, row in pool.map(_fetch_day, missing) if row}
    oldest = (today - timedelta(days=ALL_DAYS + 7)).isoformat()
    with _lock:
        merged = {**_history, **found}
        _history.clear()
        _history.update({day: row for day, row in merged.items() if day >= oldest})


def snapshot():
    """Current prices together with the previous day's, ready for JSON."""
    with _lock:
        metals, currencies, updated = dict(_live["metals"]), dict(_live["currencies"]), _live["updated"]
        last = _last_day()
    dollar = currencies.get("USD", [None])[0] or (last[-1] if last else None)
    rows = {}
    for index, symbol in enumerate(METALS):
        price = metals.get(symbol) or (last[index] if last else None)
        if price:
            rows[symbol] = {"usd": price, "before": last[index] if last and symbol in metals else None}
    return {
        "updated": updated, "dollar": dollar, "dollar_before": last[-1] if last else None,
        "metals": rows, "currencies": currencies,
    }


def history():
    with _lock:
        return [[day, *_history[day]] for day in sorted(_history)]


def gold_gram():
    """Live price of one gram of pure gold in somoni, or None."""
    with _lock:
        ounce = _live["metals"].get("XAU")
        dollar = _live["currencies"].get("USD", [None])[0]
    return Decimal(str(ounce)) * Decimal(str(dollar)) / OUNCE_GRAMS if ounce and dollar else None


def reset():
    """Forget everything (used by the tests)."""
    with _lock:
        _live.update(metals={}, updated=None, currencies={})
        _history.clear()


def _loop():
    pause = threading.Event()
    every = {update_live: LIVE_EVERY, update_currencies: CURRENCY_EVERY, update_history: HISTORY_EVERY}
    due = dict.fromkeys(every, 0.0)
    while True:
        for job, seconds in every.items():
            if time.monotonic() >= due[job]:
                due[job] = time.monotonic() + seconds
                try:
                    job()
                except Exception as error:
                    logger.warning("Prices page: %s failed: %s", job.__name__, error)
                    due[job] = time.monotonic() + LIVE_EVERY  # try again soon
        pause.wait(15)


def running():
    return _thread is not None and _thread.is_alive()


def _launch():
    global _thread
    _thread = threading.Thread(target=_loop, name="metal-prices", daemon=True)
    _thread.start()


def _after_fork():
    """Threads do not survive a fork, so a gunicorn worker needs its own one."""
    global _lock
    _lock = threading.Lock()  # the parent could have been holding it
    _launch()


def start():
    """Start the background thread once per process (called from wsgi.py).

    With "gunicorn --preload" wsgi.py runs only in the master process, while the
    visitors are served by its forked workers: the hook starts the thread there too.
    """
    if running():
        return False
    if _thread is None and hasattr(os, "register_at_fork"):
        os.register_at_fork(after_in_child=_after_fork)
    _launch()
    return True
