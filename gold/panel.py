"""The owner's page (/magoza/): a very simple alternative to Django admin.

One password from the PANEL_PASSWORD environment variable opens it. The device
stays signed in for half a year; changing the password signs everybody out.
"""
import os
from functools import wraps

from django.conf import settings
from django.contrib import messages
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import connection
from django.db.models import Count
from django.shortcuts import get_object_or_404, redirect, render
from django.utils.crypto import constant_time_compare, salted_hmac
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST

from . import rates
from .models import Category, ContactRequest, GoldRate, Product, ShopSettings
from .panel_forms import CategoryForm, ProductForm, RatesForm
from .showcase import SHOWCASE, photo_url

SESSION_KEY = "panel_key"
REMEMBER = 180 * 24 * 60 * 60           # seconds
MIN_PASSWORD = 8
MAX_FAILS, LOCK_SECONDS = 15, 10 * 60   # wrong passwords before a pause
OWNER_USERNAME = "magoza"


def panel_ready():
    return len(settings.PANEL_PASSWORD) >= MIN_PASSWORD


def _key():
    return salted_hmac("gold.panel", settings.PANEL_PASSWORD, algorithm="sha256").hexdigest()


def _allowed(request):
    if request.user.is_active and request.user.is_superuser:
        return True
    return panel_ready() and constant_time_compare(request.session.get(SESSION_KEY, ""), _key())


def owner_only(view):
    @never_cache
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not _allowed(request):
            return redirect("panel-login")
        return view(request, *args, **kwargs)
    return wrapper


@never_cache
def sign_in(request):
    if _allowed(request):
        return redirect("panel")
    error = ""
    if request.method == "POST" and panel_ready():
        fails = cache.get("panel-fails", 0)
        if fails >= MAX_FAILS:
            error = "Рамз бисёр бор нодуруст навишта шуд. Баъди 10 дақиқа боз кӯшиш кунед."
        elif constant_time_compare(request.POST.get("password", "").strip(), settings.PANEL_PASSWORD):
            request.session.cycle_key()
            request.session[SESSION_KEY] = _key()
            request.session.set_expiry(REMEMBER)
            return redirect("panel")
        else:
            cache.set("panel-fails", fails + 1, LOCK_SECONDS)
            error = "Рамз нодуруст аст. Боз як бор нависед."
    return render(request, "panel/login.html", {"error": error, "ready": panel_ready()})


@require_POST
def sign_out(request):
    request.session.pop(SESSION_KEY, None)
    return redirect("home")


def _owner(request):
    """Every product needs a user; this shared account cannot sign in anywhere."""
    if request.user.is_authenticated:
        return request.user
    user, created = get_user_model().objects.get_or_create(
        username=OWNER_USERNAME, defaults={"is_active": False})
    if created:
        user.set_unusable_password()
        user.save(update_fields=["password"])
    return user


def _with_cover(category):
    sample = next((item for item in SHOWCASE if item["slug"] == category.slug), None)
    if category.image:
        category.cover = category.image.url
    else:
        category.cover = photo_url(sample["photos"][0], 240) if sample else ""
    return category


@owner_only
def home(request):
    categories = Category.objects.filter(is_active=True).annotate(total=Count("products"))
    return render(request, "panel/home.html", {
        "products": Product.objects.select_related("category"),
        "categories": [_with_cover(category) for category in categories],
        "requests": ContactRequest.objects.filter(is_processed=False)[:30],
        "shop": ShopSettings.load(),
        "main_rate": GoldRate.objects.filter(purity="585").first(),
        # Render without a separate database: everything vanishes on a restart.
        "data_at_risk": bool(os.getenv("RENDER_EXTERNAL_HOSTNAME")) and connection.vendor == "sqlite",
    })


@owner_only
def product_edit(request, pk=None):
    product = get_object_or_404(Product, pk=pk) if pk else None
    initial = {} if product else {"category": request.GET.get("category")}
    form = ProductForm(request.POST or None, request.FILES or None, instance=product, initial=initial)
    if request.method == "POST" and form.is_valid():
        if not form.instance.seller_id:
            form.instance.seller = _owner(request)
        saved = form.save()
        result = "дар сайт аст." if saved.is_published else "захира шуд, вале дар сайт пинҳон аст."
        messages.success(request, f"Тайёр! «{saved.name}» {result}")
        return redirect("panel")
    return render(request, "panel/product_form.html", {
        "form": form,
        "product": product,
        "rates": {rate.purity: float(rate.price_per_gram) for rate in GoldRate.objects.all()},
    })


@owner_only
@require_POST
def product_delete(request, pk):
    product = get_object_or_404(Product, pk=pk)
    product.delete()
    messages.success(request, f"«{product.name}» нест карда шуд.")
    return redirect("panel")


@owner_only
def category_edit(request, pk=None):
    category = get_object_or_404(Category, pk=pk) if pk else None
    form = CategoryForm(request.POST or None, request.FILES or None, instance=category)
    if request.method == "POST" and form.is_valid():
        saved = form.save()
        tip = "" if category else " Акнун ба он маҳсулот илова кунед, то дар сайт намоён шавад."
        messages.success(request, f"Тайёр! Категорияи «{saved.name}» захира шуд.{tip}")
        return redirect("panel")
    return render(request, "panel/category_form.html", {
        "form": form,
        "category": _with_cover(Category.objects.get(pk=pk)) if pk else None,
        "has_products": bool(category) and category.products.exists(),
    })


@owner_only
@require_POST
def category_delete(request, pk):
    category = get_object_or_404(Category, pk=pk)
    if category.products.exists():
        messages.error(request, "Дар ин категория маҳсулот ҳаст. Аввал маҳсулоташро нест кунед "
                                "ё ба категорияи дигар гузаронед.")
        return redirect("panel-category", pk=pk)
    if any(item["slug"] == category.slug for item in SHOWCASE):
        category.is_active = False  # a deleted one would come back as a sample
        category.save(update_fields=["is_active"])
    else:
        category.delete()
    messages.success(request, f"Категорияи «{category.name}» нест карда шуд.")
    return redirect("panel")


@owner_only
def rates_edit(request):
    current = {rate.purity: rate.price_per_gram for rate in GoldRate.objects.all()}
    form = RatesForm(request.POST or None, instance=ShopSettings.load(), current=current)
    if request.method == "POST" and form.is_valid():
        if form.save().auto_rates:
            fresh = rates.refresh(force=True)
            rates.apply_rates(ShopSettings.load())  # a new percent works even without the sources
            if fresh:
                messages.success(request, "Тайёр! Нарх аз рӯи курси имрӯза нав шуд.")
            else:
                messages.error(request, "Курс ҳозир гирифта нашуд. Нархи пештара монд, "
                                        "сайт баъдтар худаш боз кӯшиш мекунад.")
        else:
            for purity in rates.PURITIES:
                price = form.cleaned_data[f"rate_{purity}"]
                if price:
                    GoldRate.objects.update_or_create(purity=purity, defaults={"price_per_gram": price})
                else:
                    GoldRate.objects.filter(purity=purity).delete()
            messages.success(request, "Тайёр! Нархи шумо дар сайт аст.")
        return redirect("panel-rates")
    return render(request, "panel/rates.html", {
        "form": form, "shop": ShopSettings.load(), "current": current,
    })


@owner_only
@require_POST
def samples_toggle(request):
    shop = ShopSettings.load()
    shop.show_samples = not shop.show_samples
    shop.save(update_fields=["show_samples"])
    result = "нишон дода мешавад." if shop.show_samples else "дигар нест."
    messages.success(request, f"Маҳсулоти намунавӣ дар сайт {result}")
    return redirect("panel")


@owner_only
@require_POST
def request_done(request, pk):
    ContactRequest.objects.filter(pk=pk).update(is_processed=True)
    return redirect("panel")
