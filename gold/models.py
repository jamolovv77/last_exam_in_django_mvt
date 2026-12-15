from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.urls import reverse

from .images import shrink


class PhotoModel(models.Model):
    """Shrinks a new photo before saving and removes the one it replaces."""

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        old = type(self).objects.filter(pk=self.pk).values_list("image", flat=True).first() if self.pk else None
        if self.image and not self.image._committed:
            self.image = shrink(self.image)
        super().save(*args, **kwargs)
        if old and old != self.image.name:
            self._meta.get_field("image").storage.delete(old)


class Category(PhotoModel):
    name = models.CharField("Ном", max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    image = models.ImageField("Акси муқова", upload_to="categories/", blank=True, null=True)
    is_active = models.BooleanField("Фаъол", default=True)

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


class Product(PhotoModel):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="gold_products")
    name = models.CharField("Ном", max_length=180)
    slug = models.SlugField(max_length=200, unique=True)
    description = models.TextField("Тавсиф", blank=True)
    price = models.DecimalField(
        "Нарх (сомонӣ)", max_digits=12, decimal_places=2,
        validators=[MinValueValidator(Decimal("0"))],
    )
    weight_grams = models.DecimalField(
        "Вазн (грамм)", max_digits=8, decimal_places=2, null=True, blank=True,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    purity = models.CharField("Намуна", max_length=30, default="585")
    size = models.CharField("Андоза", max_length=80, blank=True)
    image = models.ImageField("Акс", upload_to="products/%Y/%m/", blank=True, null=True)
    is_discounted = models.BooleanField("Тахфиф", default=False)
    discount_percent = models.PositiveSmallIntegerField(
        "Тахфиф (%)", default=0, validators=[MaxValueValidator(90)],
    )
    is_published = models.BooleanField("Нашр шудааст", default=True)
    is_available = models.BooleanField("Дар мавҷудият", default=True)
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
        return reverse("product-detail", args=[self.pk])

    def final_price(self):
        if self.is_discounted and self.discount_percent:
            return self.price * (100 - self.discount_percent) / 100
        return self.price


class StoredFile(models.Model):
    """An uploaded photo kept in the database (see storage.py)."""

    name = models.CharField(max_length=200, unique=True)
    content = models.BinaryField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ShopSettings(models.Model):
    """One row with the choices made on the owner's page (/magoza/)."""

    auto_rates = models.BooleanField("Нархи тилло худкор", default=True)
    markup_percent = models.DecimalField("Иловаи мағоза (%)", max_digits=5, decimal_places=2, default=0)
    pure_gram_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True, editable=False)
    rates_checked_at = models.DateTimeField(null=True, blank=True, editable=False)
    show_samples = models.BooleanField("Маҳсулоти намунавиро нишон диҳед", default=True)

    class Meta:
        verbose_name = verbose_name_plural = "Танзимоти мағоза"

    def __str__(self):
        return "Танзимоти мағоза"

    @classmethod
    def load(cls):
        return cls.objects.get_or_create(pk=1)[0]


class GoldRate(models.Model):
    """Today's price of one gram of gold, per purity. Filled by rates.py or by the shop."""

    purity = models.CharField("Намуна", max_length=10, unique=True, help_text="Масалан: 585, 750, 999")
    price_per_gram = models.DecimalField(
        "Нархи 1 грамм (сомонӣ)", max_digits=10, decimal_places=2,
        validators=[MinValueValidator(Decimal("0"))],
    )
    updated_at = models.DateTimeField("Навсозӣ", auto_now=True)

    class Meta:
        ordering = ["purity"]
        verbose_name = "Нархи тилло"
        verbose_name_plural = "Нархи тилло (барои ҳисобкунак)"

    def __str__(self):
        return f"{self.purity} — {self.price_per_gram} сомонӣ/г"


class Testimonial(models.Model):
    """Real customer reviews. Only published ones appear on the site."""

    name = models.CharField("Номи мизоҷ", max_length=80)
    city = models.CharField("Шаҳр", max_length=80, blank=True)
    text = models.TextField("Фикр", max_length=600)
    rating = models.PositiveSmallIntegerField(
        "Баҳо", default=5, validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    is_published = models.BooleanField("Дар сайт нишон диҳед", default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Фикри мизоҷ"
        verbose_name_plural = "Фикрҳои мизоҷон"

    def __str__(self):
        return f"{self.name} ({self.rating}★)"


class ContactRequest(models.Model):
    """A message sent from the contact form on the site."""

    name = models.CharField("Ном", max_length=80)
    phone = models.CharField("Телефон", max_length=20)
    message = models.TextField("Паём", max_length=1000, blank=True)
    product = models.CharField("Маҳсулот", max_length=180, blank=True)
    language = models.CharField("Забон", max_length=5, default="tg")
    is_processed = models.BooleanField("Ҷавоб дода шуд", default=False)
    created_at = models.DateTimeField("Сана", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Дархости тамос"
        verbose_name_plural = "Дархостҳои тамос"

    def __str__(self):
        return f"{self.name} · {self.phone}"
