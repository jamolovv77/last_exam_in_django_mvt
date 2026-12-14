import os

# Always use the real settings, even if the host still sets the old module name.
os.environ["DJANGO_SETTINGS_MODULE"] = "server.settings"

from server.wsgi import application  # noqa: E402,F401
