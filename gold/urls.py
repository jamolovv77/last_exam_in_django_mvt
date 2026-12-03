from django.urls import path
from .views import (
    registration, confirm_email, sign_in, sign_out, home, catalog,
    product_detail, product_api,
)

urlpatterns =[
    path("", registration, name="registration-entry"),
    path("registration/", registration, name="registration"),
    path("confirm-email/", confirm_email, name="confirm_email"),
    path("login/", sign_in, name="login"),
    path("logout/", sign_out, name="logout"),
    path("home/", home, name="home"),
    path("catalog/", catalog, name="catalog"),
    path("product/<slug:slug>/", product_detail, name="product-detail"),
    path("api/products/", product_api, name="product-api"),
]
