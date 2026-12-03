import secrets,string
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import Group
from django.core.mail import send_mail
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils.http import url_has_allowed_host_and_scheme

from .models import Category, Product
from .roles import CUSTOMER_GROUP


User = get_user_model()


def registration(request):
    if request.method != "POST":
        if request.user.is_authenticated:
            return redirect("home")
        return render(request, "registration.html")

    username = request.POST.get("username", "").strip()
    email = request.POST.get("email", "").strip().lower()
    password = request.POST.get("password", "")

    if len(username) < 3:
        return render(request, "registration.html", {
            "error": "Номи корбар бояд камаш 3 ҳарф дошта бошад.",
            "username": username,"email": email,
        })

    if "@" not in email:
        return render(request, "registration.html", {
            "error": "Email-ро дуруст ворид кунед.",
            "username": username,"email": email,
        })

    if len(password) < 8:
        return render(request, "registration.html", {
            "error": "Рамз бояд камаш 8 аломат дошта бошад.",
            "username": username,"email": email,
        })

    user = User.objects.filter(email__iexact=email).first()
    if user and user.is_active:
        return render(request, "registration.html", {
            "error": "Ин email аллакай сабти ном шудааст. Ба саҳифаи воридшавӣ гузаред.",
            "username": username,"email": email,
        })

    if user:
        user.set_password(password)
        user.save(update_fields=["password"])
    else:
        new_username = username
        while User.objects.filter(username=new_username).exists():
            new_username = f"{username[:125]}{secrets.token_hex(3)}"

        user = User.objects.create_user(
            username=new_username,email=email,password=password,is_active=False,
        )

    code = "".join(secrets.choice(string.digits) for _ in range(5))
    try:
        send_mail(
            "Рамзи тасдиқи SAIDGOLD",
            f"Рамзи тасдиқ: {code}\nРамз 10 дақиқа эътибор дорад.",
            None,
            [email],
            fail_silently=False,
        )
    except Exception:
        return render(request, "registration.html", {
            "error": "Email фиристода нашуд.",
            "username": username,"email": email,
        })

    request.session["pending_user"] = user.username
    request.session["email_code"] = code
    request.session.set_expiry(600)
    return redirect("confirm_email")


def confirm_email(request):
    if request.method != "POST":
        return render(request, "confirm_email.html")

    code = request.POST.get("code", "").strip()
    saved_code = request.session.get("email_code")
    username = request.session.get("pending_user")

    if code != saved_code or not username:
        return render(request, "confirm_email.html", {
            "error": "Рамз нодуруст аст ё муҳлаташ гузаштааст",
        })

    user = User.objects.filter(username=username, is_active=False).first()
    if not user:
        return render(request, "confirm_email.html", {
            "error": "Корбар ёфт нашуд. Аз нав сабти ном кунед.",
        })

    user.is_active = True
    user.save(update_fields=["is_active"])
    customer_group, _ = Group.objects.get_or_create(name=CUSTOMER_GROUP)
    user.groups.add(customer_group)
    request.session.pop("email_code", None)
    request.session.pop("pending_user", None)
    login(request, user)
    return redirect("home")


def sign_in(request):
    if request.user.is_authenticated:
        return redirect("home")

    next_url = request.POST.get("next") or request.GET.get("next", "")
    if request.method == "POST":
        login_id = request.POST.get("login", "").strip()
        password = request.POST.get("password", "")
        account = User.objects.filter(email__iexact=login_id).first() if "@" in login_id else None
        username = account.get_username() if account else login_id
        user = authenticate(request, username=username, password=password)

        if user is not None and user.is_active:
            if not user.is_superuser and not user.is_staff and not user.groups.exists():
                customer_group, _ = Group.objects.get_or_create(name=CUSTOMER_GROUP)
                user.groups.add(customer_group)
            login(request, user)
            if url_has_allowed_host_and_scheme(
                next_url,
                allowed_hosts={request.get_host()},
                require_https=request.is_secure(),
            ):
                return redirect(next_url)
            return redirect("home")

        return render(request, "login.html", {
            "error": "Email/номи корбар ё рамз нодуруст аст.",
            "login": login_id,"next": next_url,
        })

    return render(request, "login.html", {"next": next_url})


@login_required(login_url="registration-entry")
def sign_out(request):
    if request.method != "POST":
        return redirect("home")
    logout(request)
    return redirect("registration-entry")


@login_required(login_url="registration-entry")
def home(request):
    products = Product.objects.filter(
        is_published=True,is_available=True,
    ).select_related("category")
    categories = Category.objects.filter(is_active=True)
    return render(request, "home.html", {
        "products": products,"categories": categories,
    })


@login_required(login_url="registration-entry")
def catalog(request):
    products = Product.objects.filter(
        is_published=True,is_available=True,
    ).select_related("category")
    categories = Category.objects.filter(is_active=True)
    query = request.GET.get("q", "").strip()
    category = request.GET.get("category", "").strip()

    if query:
        products = products.filter(
            Q(name__icontains=query) or Q(description__icontains=query)
        )
    if category:
        products = products.filter(category__slug=category)

    return render(request, "home.html", {"products": products,"categories": categories,"query": query,"selected_category": category,
    
    })


@login_required(login_url="registration-entry")
def product_detail(request, slug):
    product = get_object_or_404(Product, slug=slug, is_published=True)
    Product.objects.filter(pk=product.pk).update(
        views_count=product.views_count + 1
    )
    return render(request, "home.html", {"product": product,"products": [product],"categories": Category.objects.filter(is_active=True),
    })


@login_required(login_url="registration-entry")
def product_api(request):
    products = list(Product.objects.filter(
        is_published=True,is_available=True,
    ).values(
        "id", "name", "slug", "category__name", "category__slug",
        "price", "purity", "weight_grams", "image", "description",
        "is_discounted", "discount_percent",
    ))
    categories = list(Category.objects.filter(is_active=True,).values("name", "slug"))

    return JsonResponse({"products": products, "categories": categories})
