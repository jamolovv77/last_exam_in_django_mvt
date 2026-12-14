import re

from django import forms

from .models import ContactRequest

PHONE_RE = re.compile(r"^(?:992)?\d{9}$")


def normalize_phone(raw):
    """'+992 918-70-10-01' -> '+992918701001'. Returns '' when invalid."""
    digits = re.sub(r"\D", "", raw or "")
    if not PHONE_RE.match(digits):
        return ""
    if len(digits) == 9:
        digits = "992" + digits
    return "+" + digits


class ContactForm(forms.ModelForm):
    # Honeypot: real visitors never see or fill this field; bots usually do.
    website = forms.CharField(required=False)

    class Meta:
        model = ContactRequest
        fields = ("name", "phone", "message", "product", "language")

    def clean_name(self):
        name = self.cleaned_data["name"].strip()
        if len(name) < 2:
            raise forms.ValidationError("Номи худро нависед.")
        return name

    def clean_phone(self):
        phone = normalize_phone(self.cleaned_data["phone"])
        if not phone:
            raise forms.ValidationError("Рақами телефонро дуруст нависед, масалан 918 70 10 01.")
        return phone

    def clean_language(self):
        language = self.cleaned_data.get("language") or "tg"
        return language if language in ("tg", "ru") else "tg"

    def clean_website(self):
        if self.cleaned_data.get("website"):
            raise forms.ValidationError("spam")
        return ""
