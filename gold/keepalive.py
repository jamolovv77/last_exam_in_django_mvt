"""Keeps the free Render instance awake.

Render puts a free web service to sleep after 15 minutes without inbound
traffic. While the site is running, a small background thread opens the site's
own public address every 5 minutes, so that limit is never reached.

It only runs on Render (RENDER_EXTERNAL_HOSTNAME is set there automatically).
Set KEEP_ALIVE=False in the environment to turn it off, e.g. on a paid plan.
"""
import logging
import os
import threading
import urllib.request

logger = logging.getLogger(__name__)

INTERVAL = 5 * 60  # seconds; two missed pings still stay under 15 minutes
_started = threading.Event()


def ping(url):
    """Open the URL once. Never raises: a failed ping must not hurt the site."""
    try:
        request = urllib.request.Request(url, headers={"User-Agent": "saidgold-keepalive"})
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status
    except Exception as error:
        logger.warning("Keep-alive ping failed: %s", error)
        return None


def _loop(url):
    pause = threading.Event()
    while True:
        pause.wait(INTERVAL)
        ping(url)


def start():
    """Start the thread once per process. Returns True if it was started."""
    host = os.getenv("RENDER_EXTERNAL_HOSTNAME", "")
    enabled = os.getenv("KEEP_ALIVE", "True").strip().lower() in ("true", "1", "yes", "on")
    if not host or not enabled or _started.is_set():
        return False
    _started.set()
    threading.Thread(
        target=_loop, args=(f"https://{host}/robots.txt",), name="keepalive", daemon=True,
    ).start()
    # WARNING level so that it is visible in the Render logs.
    logger.warning("Keep-alive started: pinging https://%s every %s s", host, INTERVAL)
    return True
