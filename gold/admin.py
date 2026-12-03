from django.contrib import admin

from .models import Category, Product, SellerProfile
from .roles import PRODUCT_MANAGER_GROUP


def is_product_manager(user):
    return user.groups.filter(name=PRODUCT_MANAGER_GROUP).exists()


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name", "category", "weight_grams", "price", "purity",
        "is_published", "is_available",
    )
    list_filter = ("category", "is_published", "is_available", "is_discounted")
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}

    def get_exclude(self, request, obj=None):
        excluded = list(super().get_exclude(request, obj) or ())
        if is_product_manager(request.user) and not request.user.is_superuser:
            excluded.extend(("seller", "views_count", "created_at", "updated_at"))
        return tuple(dict.fromkeys(excluded))

    def save_model(self, request, obj, form, change):
        if not obj.seller_id:
            obj.seller = request.user
        super().save_model(request, obj, form, change)


@admin.register(SellerProfile)
class SellerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "phone_primary", "can_add_products")
