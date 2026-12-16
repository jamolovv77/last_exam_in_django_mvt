# SAIDGOLD — дастури кор ва гузоштан ба сервер

## 1. Сохтори лоиҳа

```
server/            танзимоти Django (settings.py, urls.py, storage.py)
gold/              барномаи мағоза
  models.py        Category, Product, GoldRate, Testimonial, ContactRequest
  views.py         саҳифаҳо: асосӣ, каталог, маҳсулот, тамос (сайт бе сабти ном аст)
  forms.py         формаи тамос (санҷиши телефон, ҳимоя аз spam)
  panel.py         саҳифаи соҳиби мағоза /magoza/ (бе админка)
  rates.py         нархи худкори тилло (ҳар 3 соат)
  metals.py        саҳифаи «Нархи тилло» /narkh/: металлҳо, курси асъор, таърих
  storage.py       нигоҳ доштани аксҳо дар база
  showcase.py      маҳсулоти намунавӣ барои категорияҳои холӣ
  context_processors.py  телефон, WhatsApp, Telegram барои ҳамаи саҳифаҳо
  tests.py         тестҳои автоматӣ
templates/
  base.html        <head>, SEO, шрифтҳо
  home.html        саҳифаи асосӣ (ҳамаи бахшҳо)
  auth_base.html   қолаби саҳифаи 404
  partials/icons.html  иконкаҳои SVG
static/
  css/main.css     дизайни асосӣ;  css/auth.css — саҳифаи 404
  js/main.js       нуқтаи оғоз
  js/modules/      i18n (TJ/RU), ui, catalog, tools, contact, hero3d (WebGL)
  js/auth.js       ивази забон дар саҳифаи 404
deploy/            Nginx, systemd ва update.sh барои VPS
```

## 2. Дар компютери худ кор кардан

```bash
python -m venv .venv
.venv\Scripts\activate            # Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # Linux/Mac: cp .env.example .env
# дар .env: DEBUG=True гузоред ва ALLOWED_HOSTS=127.0.0.1,localhost
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Сайт: http://127.0.0.1:8000 · Панели идора: http://127.0.0.1:8000/admin

Агар `EMAIL_HOST_PASSWORD` холӣ бошад, паёмҳои email дар терминал чоп мешаванд.

Тестҳо: `python manage.py test gold`

## 3. Саҳифаи соҳиби мағоза — `/magoza/`

Барои кори ҳаррӯза админка лозим нест: `https://САЙТ/magoza/` бо як рамз кушода мешавад.
Дар он ҷо маҳсулот, категория, нархи тилло ва дархостҳои мизоҷон ҳастанд.

- Рамз: тағйирёбандаи муҳити `PANEL_PASSWORD` (на кам аз 8 аломат). Онро дар код нанависед.
- Нархи тилло худкор аст: нархи ҷаҳонӣ × курси доллари Бонки миллии Тоҷикистон.
  Аз ҳамон саҳифа метавон фоизи мағозаро илова кард ё нархро дастӣ навишт.
- **Render:** маълумот танҳо вақте мемонад, ки `DATABASE_URL` ба базаи доимӣ нигоҳ кунад
  (масалан, нақшаи бепули Neon). Аксҳо дар ҳамон база нигоҳ дошта мешаванд.
- Саҳифаи `/narkh/` барои мизоҷон: тилло, нуқра, платина, палладий ва курси асъор.
  Бе калид ва бе пардохт кор мекунад; нархҳо дар хотира нигоҳ дошта мешаванд, на дар база.
  Бриллиант нархи ягонаи ҷаҳонӣ надорад, барои ҳамин он ҷо тугмаи WhatsApp аст.
- Санҷиш: `https://САЙТ/status/` бояд `"database": "postgresql"` ва `"owner_page_ready": true` нишон диҳад.

### Ҳамон чизҳо дар админка

1. **Категорияҳо** — ном, slug ва акси муқова. Slug-ҳои `rings`, `necklaces`,
   `earrings`, `bracelets`, `chains`, `sets` намунаҳои ҳамон категорияро
   бо маҳсулоти воқеии шумо иваз мекунанд.
2. **Молҳо** — ном, акс, вазн, намуна, нарх, тахфиф.
3. **Нархи тилло** — нархи 1 грамм (агар режими худкор хомӯш бошад). Ин нарх дар
   ҳисобкунак ва дар лентаи «Нархи тилло имрӯз» нишон дода мешавад.
4. **Фикрҳои мизоҷон** — танҳо фикрҳои воқеӣ; «Дар сайт нишон диҳед»-ро қайд кунед.
   То фикре набошад, ин бахш пинҳон аст.
5. **Дархостҳои тамос** — мизоҷоне, ки формаи «Занги баргашт»-ро пур карданд.

Вақте ки маҳсулоти воқеӣ зиёд шуд, дар `.env` гузоред: `SITE_SHOW_SAMPLES=False`.

## 4. Гузоштан ба VPS (Ubuntu 22.04/24.04)

Ин лоиҳа **Python/Django** аст, на Node.js — бинобар ин PM2 лозим нест.
Ба ҷои PM2 **Gunicorn + systemd** кор мекунанд (худкор оғоз ва аз нав оғоз мешаванд).

### 4.1 Насби бастаҳо
```bash
sudo apt update && sudo apt install -y python3 python3-venv python3-pip nginx git postgresql certbot python3-certbot-nginx
sudo adduser --system --group --home /srv/saidgold saidgold
sudo usermod -aG www-data saidgold
```

### 4.2 База (PostgreSQL)
```bash
sudo -u postgres psql -c "CREATE USER saidgold WITH PASSWORD 'РАМЗИ_ҚАВӢ';"
sudo -u postgres psql -c "CREATE DATABASE saidgold OWNER saidgold;"
```

### 4.3 Код ва муҳит
```bash
sudo -u saidgold git clone https://github.com/<user>/<repo>.git /srv/saidgold
cd /srv/saidgold
sudo -u saidgold python3 -m venv .venv
sudo -u saidgold .venv/bin/pip install -r requirements.txt
sudo -u saidgold cp .env.example .env
sudo -u saidgold nano .env        # DEBUG=False, SECRET_KEY, домен, DATABASE_URL, email
sudo -u saidgold .venv/bin/python manage.py migrate
sudo -u saidgold .venv/bin/python manage.py collectstatic --noinput
sudo -u saidgold .venv/bin/python manage.py createsuperuser
sudo -u saidgold mkdir -p media
```
Калиди махфӣ: `python3 -c "import secrets; print(secrets.token_urlsafe(50))"`

### 4.4 Gunicorn (systemd)
```bash
sudo cp deploy/saidgold.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now saidgold
sudo systemctl status saidgold     # бояд "active (running)" бошад
```

### 4.5 Nginx ва SSL (HTTPS)
```bash
sudo cp deploy/nginx-saidgold.conf /etc/nginx/sites-available/saidgold
sudo nano /etc/nginx/sites-available/saidgold    # домени худро нависед
sudo ln -s /etc/nginx/sites-available/saidgold /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d saidgold.tj -d www.saidgold.tj
```
Пеш аз ин, дар DNS-и домен сабти `A`-ро ба IP-и сервер равона кунед.
Вақте HTTPS кор кард, дар `.env` `SECURE_HSTS_SECONDS=31536000` гузоред ва
`sudo systemctl restart saidgold` кунед.

### 4.6 Навсозӣ (ҳар дафъа баъд аз `git push`)
```bash
cd /srv/saidgold && sudo -u saidgold bash deploy/update.sh
```

### 4.7 Агар чизе кор накунад
```bash
sudo journalctl -u saidgold -n 100 --no-pager   # хатогиҳои Django/Gunicorn
sudo tail -n 50 /var/log/nginx/error.log         # хатогиҳои Nginx
```

## 5. Render.com (ройгон)

`render.yaml` ва `build.sh` тайёранд: дар Render → New → Blueprint → репозиторийро интихоб кунед.
Дар Environment `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` ва `SITE_*`-ро илова кунед.
**Огоҳӣ:** дар нақшаи ройгони Render аксҳои дар admin боргузоришуда баъд аз ҳар
deploy нест мешаванд. Барои аксҳо VPS (боло) ё Cloudinary/S3 лозим аст.

## 6. Амният

- Рамзҳо **танҳо** дар `.env` (он ба git намеравад). Ҳеҷ гоҳ дар код нанависед.
- Рамзи Gmail, ки пештар дар `settings.py` буд, дар таърихи GitHub мондааст —
  онро дар https://myaccount.google.com/apppasswords **бекор кунед** ва рамзи нав созед.
- `python manage.py check --deploy` пеш аз ҳар release.
