from django.urls import path
from django.views.generic.base import RedirectView

from .views import (
    catalog, contact, home, product_detail, robots_txt, sign_out, sitemap_xml,
)

urlpatterns = [
    path("", home, name="home"),
    # Old address of the home page: keep links/bookmarks working.
    path("home/", RedirectView.as_view(pattern_name="home", permanent=True)),
    path("catalog/", catalog, name="catalog"),
    path("product/<int:product_id>/", product_detail, name="product-detail"),
    path("contact/", contact, name="contact"),
    # The shop has no customer accounts; old links to these pages open the home page.
    path("registration/", RedirectView.as_view(pattern_name="home")),
    path("confirm-email/", RedirectView.as_view(pattern_name="home")),
    path("login/", RedirectView.as_view(pattern_name="home")),
    path("logout/", sign_out, name="logout"),
    path("robots.txt", robots_txt, name="robots"),
    path("sitemap.xml", sitemap_xml, name="sitemap"),
]
