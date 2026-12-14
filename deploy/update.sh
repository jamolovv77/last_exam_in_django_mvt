#!/usr/bin/env bash
# Run on the server after every change:  bash deploy/update.sh
set -euo pipefail
cd /srv/saidgold
git pull --ff-only
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py collectstatic --noinput
python manage.py check --deploy
sudo systemctl restart saidgold
echo "SAIDGOLD updated."
