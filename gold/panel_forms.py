"""Forms of the owner's page, with error texts in plain Tajik."""
from django import forms

from .models import Category, Product, ShopSettings
from .rates import PURITIES
from .slugs import unique_slug

MAX_PHOTO = 15 * 1024 * 1024
PHOTO_ACCEPT = "image/jpeg,image/png,image/webp"  # iPhones then send JPEG instead of HEIC


def plain_number(value):
    """Decimal('2000.00') -> '2000'; nothing or zero -> ''."""
    if not value:
        return ""
    text = f"{value:f}"
    return text.rstrip("0").rstrip(".") if "." in text else text


class NumberField(forms.DecimalField):
    """Accepts '1 250,50' as well as '1250.50'."""

    def __init__(self, **kwargs):
        too_big = "Рақам хеле калон аст."
        super().__init__(
            widget=forms.TextInput(attrs={"inputmode": "decimal", "autocomplete": "off"}),
            error_messages={
                "invalid": "Танҳо рақам нависед, масалан 5 ё 5,2.",
                "min_value": "Рақам хеле хурд аст.",
                "max_value": too_big, "max_digits": too_big, "max_whole_digits": too_big,
                "max_decimal_places": "Баъди вергул ин қадар рақам лозим нест.",
            }, **kwargs)

    def to_python(self, value):
        if isinstance(value, str):
            value = "".join(value.split()).replace(",", ".")
        return super().to_python(value)


class PhotoForm(forms.ModelForm):
    image = forms.ImageField(
        required=False, widget=forms.FileInput(attrs={"accept": PHOTO_ACCEPT}),
        error_messages={
            "invalid_image": "Ин файл акс нест. Акси дигарро интихоб кунед.",
            "invalid": "Акс бор нашуд. Боз як бор кӯшиш кунед.",
            "empty": "Акс холӣ аст. Акси дигарро интихоб кунед.",
        })

    def clean_image(self):
        image = self.cleaned_data.get("image")
        is_new = hasattr(image, "content_type")
        if is_new and image.size > MAX_PHOTO:
            raise forms.ValidationError("Акс хеле калон аст. Акси дигарро интихоб кунед.")
        return image


class ProductForm(PhotoForm):
    category = forms.ModelChoiceField(
        Category.objects.none(), widget=forms.RadioSelect, empty_label=None,
        error_messages={"required": "Категорияро интихоб кунед."})
    purity = forms.ChoiceField(
        widget=forms.RadioSelect, error_messages={"required": "Намунаро интихоб кунед."})
    weight_grams = NumberField(required=False, min_value=0.01, max_digits=8, decimal_places=2)
    price = NumberField(required=False, min_value=0, max_digits=12, decimal_places=2)
    discount_percent = NumberField(required=False, min_value=0, max_value=90, decimal_places=0)

    class Meta:
        model = Product
        fields = ("image", "name", "category", "purity", "weight_grams", "price",
                  "discount_percent", "size", "description", "is_published")
        widgets = {"description": forms.Textarea(attrs={"rows": 3})}
        error_messages = {"name": {"required": "Номи маҳсулотро нависед."}}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        categories = Category.objects.filter(is_active=True)
        if self.instance.category_id:
            categories = categories | Category.objects.filter(pk=self.instance.category_id)
        self.fields["category"].queryset = categories
        purities = list(PURITIES)
        if self.instance.purity not in purities:
            purities.append(self.instance.purity)
        self.fields["purity"].choices = [(p, p) for p in purities]
        self.initial.setdefault("purity", self.instance.purity)  # a new product starts with 585
        for name in ("price", "weight_grams", "discount_percent"):
            self.initial[name] = plain_number(self.initial.get(name))

    def clean_price(self):
        return self.cleaned_data["price"] or 0

    def clean_discount_percent(self):
        return int(self.cleaned_data["discount_percent"] or 0)

    def save(self, commit=True):
        product = super().save(commit=False)
        product.is_discounted = product.discount_percent > 0
        product.slug = product.slug or unique_slug(Product, product.name)
        if commit:
            product.save()
        return product


class CategoryForm(PhotoForm):
    class Meta:
        model = Category
        fields = ("name", "image")
        error_messages = {"name": {"required": "Номи категорияро нависед."}}

    hidden_twin = None  # a removed category with the same name: it is shown again

    def clean_name(self):
        name = " ".join(self.cleaned_data["name"].split())
        # Compared in Python: SQLite ignores letter case only for Latin letters.
        for other in Category.objects.exclude(pk=self.instance.pk):
            if other.name.casefold() != name.casefold():
                continue
            if other.is_active or self.instance.pk:
                raise forms.ValidationError("Чунин категория аллакай ҳаст.")
            self.hidden_twin = other
        return name

    def _get_validation_exclusions(self):
        excluded = super()._get_validation_exclusions()
        return excluded | {"name"} if self.hidden_twin else excluded

    def save(self, commit=True):
        if self.hidden_twin:
            category = self.hidden_twin
            category.is_active = True
            category.image = self.cleaned_data.get("image") or category.image
        else:
            category = super().save(commit=False)
            category.slug = category.slug or unique_slug(Category, category.name)
        if commit:
            category.save()
        return category


class RatesForm(forms.ModelForm):
    markup_percent = NumberField(
        required=False, min_value=-50, max_value=300, max_digits=5, decimal_places=2)

    class Meta:
        model = ShopSettings
        fields = ("auto_rates", "markup_percent")

    def __init__(self, *args, current=None, **kwargs):
        super().__init__(*args, **kwargs)
        self.initial["markup_percent"] = plain_number(self.instance.markup_percent)
        for purity in PURITIES:
            self.fields[f"rate_{purity}"] = NumberField(
                required=False, min_value=0, max_digits=10, decimal_places=2, label=purity,
                initial=plain_number((current or {}).get(purity)))

    def rate_fields(self):
        return [self[f"rate_{purity}"] for purity in PURITIES]

    def clean_markup_percent(self):
        return self.cleaned_data["markup_percent"] or 0
