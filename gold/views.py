import logging
import time

from django.conf import settings
from django.contrib import messages
from django.contrib.auth import logout
from django.core.mail import send_mail
from django.db import connection
from django.db.models import Count, F, Q
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.http import require_GET, require_POST

from . import metals
from .forms import ContactForm
from .models import Category, Product, ShopSettings, StoredFile, Testimonial
from .panel import panel_ready
from .rates import PURITIES, current_rates
from .showcase import DEFAULT_CATEGORY_PHOTO, SHOWCASE, photo_url

logger = logging.getLogger(__name__)

CONTACT_COOLDOWN = 30             # min seconds between two contact messages


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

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
        "price": _number(product.final_price()) or None,  # no price = "ask us"
        "old_price": _number(product.price) or None if product.is_discounted and product.discount_percent else None,
        "discount": product.discount_percent if product.is_discounted and product.price else 0,
        "weight": _number(product.weight_grams) if product.weight_grams and product.weight_grams > 0 else None,
        "purity": product.purity,
        "size": product.size,
        "image": product.image.url if product.image else "",
        "url": product.get_absolute_url(),
        "sample": False,
    } for product in products]

    # Fill categories without real products with clearly-labelled samples.
    if settings.SITE["show_samples"] and ShopSettings.load().show_samples:
        removed = set(Category.objects.filter(is_active=False).values_list("slug", flat=True))
        filled = {p["category"] for p in products_data}
        known = {c["slug"] for c in categories_data}
        for sample in SHOWCASE:
            if sample["slug"] in filled or sample["slug"] in removed:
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

    rates = {purity: _number(price) for purity, price in current_rates().items()}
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
def prices(request):
    """Live prices of gold, silver and other metals."""
    shop = ShopSettings.load()
    rates = {purity: _number(price) for purity, price in current_rates().items()}
    return render(request, "prices.html", {
        "metals": [("XAU", "Тилло", "Au"), ("XAG", "Нуқра", "Ag"),
                   ("XPT", "Платина", "Pt"), ("XPD", "Палладий", "Pd")],
        "purities": PURITIES,
        "main_rate": rates.get("585"),
        "price_data": {
            "now": metals.snapshot(),
            "shop": {"auto": shop.auto_rates, "markup": _number(shop.markup_percent), "rates": rates},
            "nowUrl": reverse("prices-now"), "historyUrl": reverse("prices-history"),
        },
    })


@require_GET
def prices_now(request):
    response = JsonResponse(metals.snapshot())
    response["Cache-Control"] = "no-store"
    return response


@require_GET
def prices_history(request):
    days = metals.history()
    response = JsonResponse({"days": days})
    # Just after a restart the list is still short: browsers must not keep it.
    response["Cache-Control"] = "public, max-age=1800" if len(days) > 60 else "no-store"
    return response


@require_GET
def media_file(request, name):
    """A photo kept in the database. File names never repeat, so browsers may keep it."""
    stored = get_object_or_404(StoredFile, name=name)
    response = HttpResponse(bytes(stored.content), content_type="image/jpeg")
    response["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


@require_GET
def status(request):
    """Short self-check after a deploy; shows no private data."""
    return JsonResponse({
        "database": connection.vendor,
        "photos_in_database": settings.MEDIA_IN_DB,
        "owner_page_ready": panel_ready(),
        "gold_price_updated": ShopSettings.load().rates_checked_at,
        "live_prices": {"running": metals.running(), "updated": metals.snapshot()["updated"],
                        "days": len(metals.history())},
    })


@require_GET
def robots_txt(request):
    sitemap = request.build_absolute_uri("/sitemap.xml")
    body = f"User-agent: *\nDisallow: /admin/\n\nSitemap: {sitemap}\n"
    return HttpResponse(body, content_type="text/plain")


@require_GET
def sitemap_xml(request):
    products = Product.objects.filter(is_published=True).only("pk", "updated_at")
    return render(request, "sitemap.xml", {
        "base": request.build_absolute_uri("/").rstrip("/"),
        "products": products,
    }, content_type="application/xml")


@require_POST
def sign_out(request):
    """Staff sign in through /admin/; this is the "log out" button in the site header."""
    logout(request)
    return redirect("home")
