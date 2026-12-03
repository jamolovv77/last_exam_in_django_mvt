from django.db import models

from django.conf import settings
from django.urls import reverse


class Category(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Категория"
        verbose_name_plural = "Категорияҳо"

    def __str__(self):
        return self.name


class SellerProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    phone_primary = models.CharField(max_length=30, default="+992918701001")
    phone_secondary = models.CharField(max_length=30, default="+992930931001")
    whatsapp_number = models.CharField(max_length=30, default="992918701001")
    can_add_products = models.BooleanField(default=True)

    def __str__(self):
        return self.user.get_username()


class Product(models.Model):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="gold_products")
    name = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    weight_grams = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    purity = models.CharField(max_length=30, default="585")
    size = models.CharField(max_length=80, blank=True)
    image = models.ImageField(upload_to="products/%Y/%m/", blank=True, null=True)
    is_discounted = models.BooleanField(default=False)
    discount_percent = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=True)
    is_available = models.BooleanField(default=True)
    views_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Мол"
        verbose_name_plural = "Молҳо"

    def __str__(self):
        return self.name

    def get_absolute_url(self):
        return reverse("product-detail", kwargs={"slug": self.slug})

    @property
    def final_price(self):
        if self.is_discounted and self.discount_percent:
            return self.price * (100 - self.discount_percent) / 100
        return self.price

    @property
    def whatsapp_url(self):
        return f"https://wa.me/992918701001?text=Салом, ман ба {self.name} таваҷҷӯҳ дорам."
