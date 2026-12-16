from django.urls import path
from django.views.generic.base import RedirectView

from . import panel
from .views import (
    catalog, contact, home, media_file, prices, prices_history, prices_now,
    product_detail, robots_txt, sign_out, sitemap_xml, status,
)

urlpatterns = [
    path("", home, name="home"),
    # Old address of the home page: keep links/bookmarks working.
    path("home/", RedirectView.as_view(pattern_name="home", permanent=True)),
    path("catalog/", catalog, name="catalog"),
    path("product/<int:product_id>/", product_detail, name="product-detail"),
    path("narkh/", prices, name="prices"),
    path("narkh/now.json", prices_now, name="prices-now"),
    path("narkh/history.json", prices_history, name="prices-history"),
    path("contact/", contact, name="contact"),
    # The shop has no customer accounts; old links to these pages open the home page.
    path("registration/", RedirectView.as_view(pattern_name="home")),
    path("confirm-email/", RedirectView.as_view(pattern_name="home")),
    path("login/", RedirectView.as_view(pattern_name="home")),
    path("logout/", sign_out, name="logout"),
    # Owner's page: products, categories, gold price. Opened with PANEL_PASSWORD.
    path("magoza/", panel.home, name="panel"),
    path("magoza/login/", panel.sign_in, name="panel-login"),
    path("magoza/logout/", panel.sign_out, name="panel-logout"),
    path("magoza/product/new/", panel.product_edit, name="panel-product-new"),
    path("magoza/product/<int:pk>/", panel.product_edit, name="panel-product"),
    path("magoza/product/<int:pk>/delete/", panel.product_delete, name="panel-product-delete"),
    path("magoza/category/new/", panel.category_edit, name="panel-category-new"),
    path("magoza/category/<int:pk>/", panel.category_edit, name="panel-category"),
    path("magoza/category/<int:pk>/delete/", panel.category_delete, name="panel-category-delete"),
    path("magoza/price/", panel.rates_edit, name="panel-rates"),
    path("magoza/samples/", panel.samples_toggle, name="panel-samples"),
    path("magoza/request/<int:pk>/done/", panel.request_done, name="panel-request-done"),
    path("media/<path:name>", media_file, name="media-file"),
    path("status/", status, name="status"),
    path("robots.txt", robots_txt, name="robots"),
    path("sitemap.xml", sitemap_xml, name="sitemap"),
]
