from django.urls import path
from .views import registration, confirm_email, home, catalog, product_detail, product_api

urlpatterns =[
    path("", home, name="home"),
    path("registration/", registration, name="registration"),
    path("confirm-email/", confirm_email, name="confirm_email"),
    path("home/", home, name="home-legacy"),
    path("catalog/", catalog, name="catalog"),
    path("product/<slug:slug>/", product_detail, name="product-detail"),
    path("api/products/", product_api, name="product-api"),
]
