from django.urls import path
from .views import (
    registration, confirm_email, sign_in, sign_out, home, catalog,
    product_detail,
)

urlpatterns =[
    path("", registration, name="registration-entry"),
    path("registration/", registration, name="registration"),
    path("confirm-email/", confirm_email, name="confirm_email"),
    path("login/", sign_in, name="login"),
    path("logout/", sign_out, name="logout"),
    path("home/", home, name="home"),
    path("catalog/", catalog, name="catalog"),
    path("product/<int:product_id>/", product_detail, name="product-detail"),
]
