import logging
import secrets
import string
import time

from django.conf import settings
from django.contrib import messages
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db.models import Count, F, Q
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_GET, require_POST

from .forms import ContactForm
from .models import Category, GoldRate, Product, Testimonial
from .roles import CUSTOMER_GROUP
from .showcase import DEFAULT_CATEGORY_PHOTO, SHOWCASE, photo_url

logger = logging.getLogger(__name__)
User = get_user_model()

EMAIL_CODE_TTL = 10 * 60          # verification code lifetime, seconds
EMAIL_RESEND_COOLDOWN = 60        # min seconds between two emails
MAX_CODE_ATTEMPTS = 5             # wrong codes before the code is burned
CONTACT_COOLDOWN = 30             # min seconds between two contact messages
SESSION_KEYS = ("pending_user", "pending_email", "email_code",
                "email_code_expires", "email_code_attempts")


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def _add_customer_group(user):
    group, _ = Group.objects.get_or_create(name=CUSTOMER_GROUP)
    user.groups.add(group)


def _number(value):
    return float(value) if value is not None else None


def _storefront_context(request):
    """Everything the public storefront page needs, as JSON-safe data."""
    products = list(
        Product.objects.filter(is_published=True, is_available=True)
        .select_related("category")
    )
    categories = list(
        Category.objects.filter(is_active=True).annotate(
            product_count=Count("products", filter=Q(
                products__is_published=True, products__is_available=True)),
        )
    )
    showcase_by_slug = {item["slug"]: item for item in SHOWCASE}

    categories_data = []
    for index, category in enumerate(categories):
        sample = showcase_by_slug.get(category.slug)
        fallback = SHOWCASE[index % len(SHOWCASE)]["photos"][0] if SHOWCASE else DEFAULT_CATEGORY_PHOTO
        photo = sample["photos"][0] if sample else fallback
        cover = category.image.url if category.image else photo_url(photo)
        categories_data.append({
            "slug": category.slug, "name": category.name,
            "name_ru": sample["name_ru"] if sample else category.name,
            "image": cover, "sample": False,
        })

    products_data = [{
        "id": str(product.pk),
        "name": product.name,
        "category": product.category.slug,
        "description": product.description,
        "price": _number(product.final_price()),
        "old_price": _number(product.price) if product.is_discounted and product.discount_percent else None,
        "discount": product.discount_percent if product.is_discounted else 0,
        "weight": _number(product.weight_grams) if product.weight_grams and product.weight_grams > 0 else None,
        "purity": product.purity,
        "size": product.size,
        "image": product.image.url if product.image else "",
        "url": product.get_absolute_url(),
        "sample": False,
    } for product in products]

    # Fill categories without real products with clearly-labelled samples.
    if settings.SITE["show_samples"]:
        filled = {p["category"] for p in products_data}
        known = {c["slug"] for c in categories_data}
        for sample in SHOWCASE:
            if sample["slug"] in filled:
                continue
            if sample["slug"] not in known:
                categories_data.append({
                    "slug": sample["slug"], "name": sample["name"], "name_ru": sample["name_ru"],
                    "image": photo_url(sample["photos"][0]), "sample": True,
                })
            for index, item_name in enumerate(sample["items"]):
                products_data.append({
                    "id": f"{sample['slug']}-{index + 1}", "name": item_name,
                    "category": sample["slug"], "description": "", "price": None,
                    "old_price": None, "discount": 0, "weight": None, "purity": "585",
                    "size": "", "url": "",
                    "image": photo_url(sample["photos"][index % len(sample["photos"])], 640),
                    "sample": True,
                })

    # Categories without any product to show only add noise.
    with_items = {p["category"] for p in products_data}
    categories_data = [c for c in categories_data if c["slug"] in with_items]

    rates = {rate.purity: _number(rate.price_per_gram) for rate in GoldRate.objects.all()}
    years = max(timezone.now().year - settings.SITE["founded"], 1)
    return {
        "store_data": {
            "products": products_data,
            "categories": categories_data,
            "rates": rates,
        },
        "stats": {
            "years": years,
            "products": len(products),
            "categories": len(categories),
        },
        "rates": rates,
        "testimonials": Testimonial.objects.filter(is_published=True)[:9],
        "contact_form": ContactForm(),
    }


# --------------------------------------------------------------------------
# Public storefront
# --------------------------------------------------------------------------

@require_GET
def home(request):
    return render(request, "home.html", _storefront_context(request))


@require_GET
def catalog(request):
    context = _storefront_context(request)
    context["store_data"]["initial"] = {
        "query": request.GET.get("q", "").strip()[:80],
        "category": request.GET.get("category", "").strip()[:140],
    }
    return render(request, "home.html", context)


@require_GET
def product_detail(request, product_id):
    product = get_object_or_404(
        Product.objects.select_related("category"), pk=product_id, is_published=True)
    # F() makes the increment atomic (no lost views under concurrent requests).
    Product.objects.filter(pk=product.pk).update(views_count=F("views_count") + 1)
    context = _storefront_context(request)
    context["store_data"]["initial"] = {"open": str(product.pk)}
    context["product"] = product
    return render(request, "home.html", context)


@require_POST
def contact(request):
    wants_json = request.headers.get("Accept", "").startswith("application/json")
    form = ContactForm(request.POST)

    now = int(time.time())
    last_sent = request.session.get("contact_sent_at", 0)
    if now - last_sent < CONTACT_COOLDOWN:
        error = "Паёми шумо аллакай қабул шуд. Лутфан каме сабр кунед."
        if wants_json:
            return JsonResponse({"ok": False, "errors": {"__all__": [error]}}, status=429)
        messages.error(request, error)
        return redirect("/#contact")

    if not form.is_valid():
        errors = {field: [str(e) for e in errs] for field, errs in form.errors.items()}
        if "website" in errors:  # honeypot hit: pretend success, store nothing
            return JsonResponse({"ok": True}) if wants_json else redirect("/#contact")
        if wants_json:
            return JsonResponse({"ok": False, "errors": errors}, status=400)
        messages.error(request, " ".join(e for errs in errors.values() for e in errs))
        return redirect("/#contact")

    contact_request = form.save()
    request.session["contact_sent_at"] = now

    notify = settings.SITE["notify_email"]
    if notify:
        try:
            send_mail(
                f"SAIDGOLD: дархости нав аз {contact_request.name}",
                f"Ном: {contact_request.name}\nТелефон: {contact_request.phone}\n"
                f"Маҳсулот: {contact_request.product or '—'}\n\n{contact_request.message}",
                None, [notify], fail_silently=False,
            )
        except Exception:
            logger.exception("Contact notification email failed")

    if wants_json:
        return JsonResponse({"ok": True})
    messages.success(request, "Ташаккур! Мо ба зудӣ ба шумо занг мезанем.")
    return redirect("/#contact")


@require_GET
def robots_txt(request):
    sitemap = request.build_absolute_uri("/sitemap.xml")
    body = f"User-agent: *\nDisallow: /admin/\nDisallow: /confirm-email/\n\nSitemap: {sitemap}\n"
    return HttpResponse(body, content_type="text/plain")


@require_GET
def sitemap_xml(request):
    products = Product.objects.filter(is_published=True).only("pk", "updated_at")
    return render(request, "sitemap.xml", {
        "base": request.build_absolute_uri("/").rstrip("/"),
        "products": products,
    }, content_type="application/xml")


# --------------------------------------------------------------------------
# Accounts
# --------------------------------------------------------------------------

def _send_code(request, user, email):
    """Generate, store and email a 5-digit code. Returns an error text or None."""
    sent_at = request.session.get("email_code_expires", 0) - EMAIL_CODE_TTL
    if time.time() - sent_at < EMAIL_RESEND_COOLDOWN and request.session.get("pending_email") == email:
        return "Рамз ҳоло фиристода шуд. Як дақиқа сабр кунед."

    code = "".join(secrets.choice(string.digits) for _ in range(5))
    try:
        send_mail(
            "Рамзи тасдиқи SAIDGOLD",
            f"Рамзи тасдиқ: {code}\nРамз 10 дақиқа эътибор дорад.\n\n"
            "Агар шумо дар SAIDGOLD сабти ном накарда бошед, ин паёмро нодида гиред.",
            None, [email], fail_silently=False,
        )
    except Exception:
        logger.exception("Verification email failed for %s", email)
        return "Email фиристода нашуд. Суроғаро санҷед ё баъдтар кӯшиш кунед."

    request.session.update({
        "pending_user": user.get_username(),
        "pending_email": email,
        "email_code": code,
        "email_code_expires": int(time.time()) + EMAIL_CODE_TTL,
        "email_code_attempts": 0,
    })
    return None


def registration(request):
    if request.method != "POST":
        if request.user.is_authenticated:
            return redirect("home")
        return render(request, "registration.html")

    username = request.POST.get("username", "").strip()[:150]
    email = request.POST.get("email", "").strip().lower()
    password = request.POST.get("password", "")

    def fail(message):
        return render(request, "registration.html", {
            "error": message, "username": username, "email": email,
        })

    if not username:
        return fail("Номро ворид кунед.")
    try:
        validate_email(email)
    except ValidationError:
        return fail("Email-ро дуруст ворид кунед.")
    if User.objects.filter(email__iexact=email, is_active=True).exists():
        return fail("Ин email аллакай сабти ном шудааст. Ба саҳифаи воридшавӣ гузаред.")
    try:
        validate_password(password, User(username=username, email=email))
    except ValidationError as error:
        return fail(" ".join(error.messages))

    user = User.objects.filter(email__iexact=email, is_active=False).first()
    if user:
        user.set_password(password)
        user.save(update_fields=["password"])
    else:
        base = username[:140]
        new_username, count = base, 1
        while User.objects.filter(username=new_username).exists():
            new_username = f"{base}{count}"
            count += 1
        user = User.objects.create_user(
            username=new_username, email=email, password=password, is_active=False,
        )

    error = _send_code(request, user, email)
    if error:
        return fail(error)
    return redirect("confirm_email")


def confirm_email(request):
    username = request.session.get("pending_user")
    email = request.session.get("pending_email", "")
    if not username:
        return redirect("registration")

    def fail(message):
        return render(request, "confirm_email.html", {"error": message, "email": email})

    if request.method != "POST":
        return render(request, "confirm_email.html", {"email": email})

    user = User.objects.filter(username=username, is_active=False).first()
    if not user:
        for key in SESSION_KEYS:
            request.session.pop(key, None)
        return render(request, "registration.html", {
            "error": "Корбар ёфт нашуд. Аз нав сабти ном кунед.",
        })

    if request.POST.get("action") == "resend":
        error = _send_code(request, user, email)
        if error:
            return fail(error)
        return render(request, "confirm_email.html", {"email": email, "notice": "Рамзи нав фиристода шуд."})

    saved_code = request.session.get("email_code") or ""
    attempts = request.session.get("email_code_attempts", 0)
    if not saved_code or time.time() > request.session.get("email_code_expires", 0):
        return fail("Муҳлати рамз гузашт. «Рамзи нав»-ро пахш кунед.")
    if attempts >= MAX_CODE_ATTEMPTS:
        request.session["email_code"] = ""
        return fail("Кӯшишҳо зиёд шуданд. «Рамзи нав»-ро пахш кунед.")

    code = request.POST.get("code", "").strip()
    if not secrets.compare_digest(code, saved_code):
        request.session["email_code_attempts"] = attempts + 1
        left = MAX_CODE_ATTEMPTS - attempts - 1
        return fail(f"Рамз нодуруст аст. Боз {left} кӯшиш монд." if left else
                    "Рамз нодуруст аст. «Рамзи нав»-ро пахш кунед.")

    user.is_active = True
    user.save(update_fields=["is_active"])
    _add_customer_group(user)
    for key in SESSION_KEYS:
        request.session.pop(key, None)
    login(request, user)
    messages.success(request, "Хуш омадед! Ҳисоби шумо тасдиқ шуд.")
    return redirect("home")


def sign_in(request):
    if request.user.is_authenticated:
        return redirect("home")

    next_url = request.POST.get("next") or request.GET.get("next", "")
    if request.method == "POST":
        login_id = request.POST.get("login", "").strip()
        password = request.POST.get("password", "")
        username = login_id
        if "@" in login_id:
            account = (User.objects.filter(email__iexact=login_id)
                       .order_by("-is_active", "-date_joined").first())
            if account:
                username = account.get_username()
        user = authenticate(request, username=username, password=password)

        if user is not None and user.is_active:
            if not user.is_superuser and not user.is_staff and not user.groups.exists():
                _add_customer_group(user)
            login(request, user)
            # Only redirect back to our own site (prevents open-redirect attacks).
            if url_has_allowed_host_and_scheme(
                next_url, allowed_hosts={request.get_host()}, require_https=request.is_secure()
            ):
                return redirect(next_url)
            return redirect("home")

        return render(request, "login.html", {
            "error": "Email/номи корбар ё рамз нодуруст аст.",
            "login": login_id, "next": next_url,
        })

    return render(request, "login.html", {"next": next_url})


@require_POST
def sign_out(request):
    logout(request)
    return redirect("home")
