from django.urls import path
from django.views.generic.base import RedirectView

from .views import (
    catalog, confirm_email, contact, home, product_detail, registration,
    robots_txt, sign_in, sign_out, sitemap_xml,
)

urlpatterns = [
    path("", home, name="home"),
    # Old address of the home page: keep links/bookmarks working.
    path("home/", RedirectView.as_view(pattern_name="home", permanent=True)),
    path("catalog/", catalog, name="catalog"),
    path("product/<int:product_id>/", product_detail, name="product-detail"),
    path("contact/", contact, name="contact"),
    path("registration/", registration, name="registration"),
    path("confirm-email/", confirm_email, name="confirm_email"),
    path("login/", sign_in, name="login"),
    path("logout/", sign_out, name="logout"),
    path("robots.txt", robots_txt, name="robots"),
    path("sitemap.xml", sitemap_xml, name="sitemap"),
]
