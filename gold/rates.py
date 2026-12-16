"""Automatic gold price in somoni.

World gold price (US dollars per troy ounce) x dollar rate of the National Bank
of Tajikistan / 31.1035 = price of one gram of pure gold. Each purity is a share
of it, and the shop can add its own percent. When the sources are unavailable,
or return something strange, the last good prices stay on the site.
"""
import json
import logging
import re
import threading
import urllib.request
from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.db import close_old_connections, transaction
from django.utils import timezone

logger = logging.getLogger(__name__)

PURITIES = ("375", "500", "585", "750", "875", "999")
OUNCE_GRAMS = Decimal("31.1034768")
CHECK_EVERY = 3 * 60 * 60                  # seconds
MIN_AGE = timedelta(hours=2, minutes=30)   # a restart must not ask the sources again
TIMEOUT = 8                                # seconds; three calls must fit in one web request
SANE = (Decimal("100"), Decimal("20000"))  # somoni per gram of pure gold
MAX_JUMP = Decimal("0.20")                 # bigger changes need a second source

GOLD_URL = "https://api.gold-api.com/price/XAU"
NBT_URL = "https://nbt.tj/en/kurs/export_xml.php?date={date}&export=xmlout"
BACKUP_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.json"
USD_RE = re.compile(
    r"<CharCode>USD</CharCode>\s*<Nominal>(\d+)</Nominal>\s*<Name>[^<]*</Name>\s*<Value>([\d.]+)</Value>")

_started = threading.Event()


def _get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        return response.read(2_000_000).decode("utf-8", "replace")


def _main_source():
    ounce = Decimal(str(json.loads(_get(GOLD_URL))["price"]))
    found = USD_RE.search(_get(NBT_URL.format(date=timezone.localdate().isoformat())))
    if not found:
        raise ValueError("no USD rate in the National Bank answer")
    return ounce * Decimal(found[2]) / Decimal(found[1]) / OUNCE_GRAMS


def _backup_source():
    return Decimal(str(json.loads(_get(BACKUP_URL))["xau"]["tjs"])) / OUNCE_GRAMS


def _try(source):
    try:
        value = source()
        if SANE[0] <= value <= SANE[1]:
            return value
        logger.warning("Gold price out of range: %s", value)
    except Exception as error:
        logger.warning("Gold price source failed: %s", error)
    return None


def _close(a, b, share):
    return abs(a - b) <= share * b


def fetch_pure_gram(last=None):
    """Somoni for one gram of pure gold, or None when no source can be trusted."""
    value = _try(_main_source)
    if value is not None and (not last or _close(value, last, MAX_JUMP)):
        return value
    backup = _try(_backup_source)
    if backup is None:
        return None
    if value is None:
        return backup if not last or _close(backup, last, MAX_JUMP) else None
    # An unusual jump: believe it only when both sources say the same.
    return value if _close(value, backup, Decimal("0.05")) else None


def apply_rates(shop):
    """Write the price of every purity from the saved price of pure gold."""
    from .models import GoldRate
    if not shop.auto_rates or not shop.pure_gram_price:
        return
    gram = shop.pure_gram_price * (100 + shop.markup_percent) / 100
    with transaction.atomic():
        for purity in PURITIES:
            price = (gram * int(purity) / 1000).quantize(Decimal("1"), ROUND_HALF_UP)
            GoldRate.objects.update_or_create(purity=purity, defaults={"price_per_gram": price})


def refresh(force=False):
    """Ask the sources and update the prices. Returns True when they are fresh."""
    from .models import ShopSettings
    shop = ShopSettings.load()
    if not shop.auto_rates:
        return False
    if not force and shop.rates_checked_at and timezone.now() - shop.rates_checked_at < MIN_AGE:
        return True
    value = fetch_pure_gram(shop.pure_gram_price)
    if value is None:
        return False
    ShopSettings.objects.filter(pk=shop.pk).update(
        pure_gram_price=value.quantize(Decimal("0.01")), rates_checked_at=timezone.now())
    apply_rates(ShopSettings.load())
    return True


def current_rates():
    """{purity: somoni per gram} for the site: live in automatic mode, else as saved."""
    from . import metals
    from .models import GoldRate, ShopSettings
    shop = ShopSettings.load()
    gram = metals.gold_gram() if shop.auto_rates else None
    if gram and (not shop.pure_gram_price or _close(gram, shop.pure_gram_price, MAX_JUMP)):
        gram = gram * (100 + shop.markup_percent) / 100
        return {p: (gram * int(p) / 1000).quantize(Decimal("1"), ROUND_HALF_UP) for p in PURITIES}
    return {rate.purity: rate.price_per_gram for rate in GoldRate.objects.all()}


def _loop():
    pause = threading.Event()
    while True:
        try:
            close_old_connections()
            refresh()
        except Exception:
            logger.exception("Gold price update failed")
        finally:
            close_old_connections()
        pause.wait(CHECK_EVERY)


def start():
    """Start the background updater once per process (called from wsgi.py)."""
    if _started.is_set():
        return False
    _started.set()
    threading.Thread(target=_loop, name="gold-rates", daemon=True).start()
    return True
