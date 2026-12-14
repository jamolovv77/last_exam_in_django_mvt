from django.contrib import admin

from .models import Category, ContactRequest, GoldRate, Product, SellerProfile, Testimonial
from .roles import PRODUCT_MANAGER_GROUP

admin.site.site_header = "SAIDGOLD · Идоракунӣ"
admin.site.site_title = "SAIDGOLD"
admin.site.index_title = "Панели идоракунии мағоза"


def is_product_manager(user):
    return user.groups.filter(name=PRODUCT_MANAGER_GROUP).exists()


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    list_editable = ("is_active",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name", "category", "weight_grams", "price", "purity",
        "is_published", "is_available", "views_count",
    )
    list_filter = ("category", "is_published", "is_available", "is_discounted")
    list_editable = ("is_published", "is_available")
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}
    readonly_fields = ("views_count",)

    def get_exclude(self, request, obj=None):
        excluded = list(super().get_exclude(request, obj) or ())
        if is_product_manager(request.user) and not request.user.is_superuser:
            excluded.extend(("seller", "views_count", "created_at", "updated_at"))
        return tuple(dict.fromkeys(excluded))

    def get_readonly_fields(self, request, obj=None):
        if is_product_manager(request.user) and not request.user.is_superuser:
            return ()
        return super().get_readonly_fields(request, obj)

    def save_model(self, request, obj, form, change):
        if not obj.seller_id:
            obj.seller = request.user
        super().save_model(request, obj, form, change)


@admin.register(SellerProfile)
class SellerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "phone_primary", "can_add_products")


@admin.register(GoldRate)
class GoldRateAdmin(admin.ModelAdmin):
    list_display = ("purity", "price_per_gram", "updated_at")
    list_editable = ("price_per_gram",)


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "rating", "is_published", "created_at")
    list_filter = ("is_published", "rating")
    list_editable = ("is_published",)


@admin.register(ContactRequest)
class ContactRequestAdmin(admin.ModelAdmin):
    list_display = ("name", "phone", "product", "language", "is_processed", "created_at")
    list_filter = ("is_processed", "language")
    list_editable = ("is_processed",)
    search_fields = ("name", "phone", "message", "product")
    readonly_fields = ("name", "phone", "message", "product", "language", "created_at")
