import os
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings

from . import keepalive
from .forms import normalize_phone
from .models import Category, ContactRequest, Product

User = get_user_model()


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class StorefrontTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.seller = User.objects.create_user("seller", "s@example.com", "Gold-pass-123")
        cls.category = Category.objects.create(name="Ангуштарин", slug="rings")
        cls.product = Product.objects.create(
            category=cls.category, seller=cls.seller, name="Моҳи нав", slug="moh",
            price=Decimal("2000"), weight_grams=Decimal("2.5"),
            is_discounted=True, discount_percent=10,
        )

    def test_home_is_public_and_contains_product_data(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "store-data")
        data = response.context["store_data"]
        product = next(p for p in data["products"] if p["id"] == str(self.product.pk))
        self.assertEqual(product["price"], 1800.0)
        self.assertEqual(product["old_price"], 2000.0)
        # Real products replace the samples of their category.
        self.assertFalse(any(p["sample"] and p["category"] == "rings" for p in data["products"]))

    def test_product_page_counts_views_atomically(self):
        self.client.get(f"/product/{self.product.pk}/")
        self.client.get(f"/product/{self.product.pk}/")
        self.product.refresh_from_db()
        self.assertEqual(self.product.views_count, 2)

    def test_catalog_passes_initial_filters(self):
        response = self.client.get("/catalog/?q=моҳ&category=rings")
        self.assertEqual(response.context["store_data"]["initial"], {"query": "моҳ", "category": "rings"})

    def test_seo_files(self):
        self.assertContains(self.client.get("/robots.txt"), "Sitemap:")
        self.assertContains(self.client.get("/sitemap.xml"), f"/product/{self.product.pk}/")

    def test_contact_form_saves_and_rate_limits(self):
        payload = {"name": "Мадина", "phone": "918 70 10 01", "language": "ru"}
        response = self.client.post("/contact/", payload, HTTP_ACCEPT="application/json")
        self.assertEqual(response.json(), {"ok": True})
        saved = ContactRequest.objects.get()
        self.assertEqual(saved.phone, "+992918701001")
        again = self.client.post("/contact/", payload, HTTP_ACCEPT="application/json")
        self.assertEqual(again.status_code, 429)

    def test_contact_form_rejects_bad_phone_and_ignores_bots(self):
        bad = self.client.post("/contact/", {"name": "Али", "phone": "123"}, HTTP_ACCEPT="application/json")
        self.assertEqual(bad.status_code, 400)
        self.assertIn("phone", bad.json()["errors"])
        bot = self.client.post("/contact/", {"name": "Bot", "phone": "918701001", "website": "x"},
                               HTTP_ACCEPT="application/json")
        self.assertEqual(bot.json(), {"ok": True})
        self.assertEqual(ContactRequest.objects.count(), 0)

    def test_normalize_phone(self):
        self.assertEqual(normalize_phone("+992 93 093 10 01"), "+992930931001")
        self.assertEqual(normalize_phone("930931001"), "+992930931001")
        self.assertEqual(normalize_phone("12345"), "")


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class AccountTests(TestCase):
    def register(self, **overrides):
        data = {"username": "Мадина", "email": "madina@example.com", "password": "Tilloi-585-x"}
        data.update(overrides)
        return self.client.post("/registration/", data)

    def test_registration_and_confirmation_flow(self):
        response = self.register()
        self.assertRedirects(response, "/confirm-email/")
        self.assertEqual(len(mail.outbox), 1)
        code = self.client.session["email_code"]
        self.assertIn(code, mail.outbox[0].body)

        response = self.client.post("/confirm-email/", {"code": code})
        self.assertRedirects(response, "/")
        user = User.objects.get(email="madina@example.com")
        self.assertTrue(user.is_active)
        self.assertTrue(user.groups.filter(name="Мизоҷон").exists())

    def test_registration_validation(self):
        self.assertContains(self.register(email="not-an-email"), "Email-ро дуруст")
        self.assertEqual(self.register(password="1234567").status_code, 200)
        self.assertFalse(User.objects.exists())

    def test_cannot_register_existing_active_email(self):
        User.objects.create_user("old", "madina@example.com", "Some-pass-123")
        self.assertContains(self.register(), "аллакай сабти ном")
        self.assertEqual(User.objects.count(), 1)

    def test_wrong_code_attempts_are_limited(self):
        self.register()
        for _ in range(5):
            self.client.post("/confirm-email/", {"code": "00000" if self.client.session["email_code"] != "00000" else "11111"})
        code = self.client.session["email_code"]
        response = self.client.post("/confirm-email/", {"code": code})
        self.assertContains(response, "Кӯшишҳо зиёд")
        self.assertFalse(User.objects.get().is_active)

    def test_login_by_email_and_safe_redirect(self):
        User.objects.create_user("ali", "ali@example.com", "Tilloi-585-x")
        response = self.client.post("/login/", {"login": "ALI@example.com", "password": "Tilloi-585-x",
                                                "next": "https://evil.example.com/"})
        self.assertRedirects(response, "/")

    def test_logout_requires_post(self):
        self.assertEqual(self.client.get("/logout/").status_code, 405)


class KeepAliveTests(TestCase):
    def setUp(self):
        keepalive._started.clear()
        self.addCleanup(keepalive._started.clear)

    def start_with(self, env):
        with mock.patch.dict(os.environ, env), mock.patch("gold.keepalive.threading.Thread") as thread:
            if "RENDER_EXTERNAL_HOSTNAME" not in env:
                os.environ.pop("RENDER_EXTERNAL_HOSTNAME", None)
            return [keepalive.start(), keepalive.start()], thread

    def test_runs_once_and_only_on_render(self):
        results, thread = self.start_with({"RENDER_EXTERNAL_HOSTNAME": "x.onrender.com"})
        self.assertEqual(results, [True, False])
        self.assertEqual(thread.call_args.kwargs["args"], ("https://x.onrender.com/robots.txt",))

    def test_off_locally_and_when_disabled(self):
        self.assertEqual(self.start_with({})[0], [False, False])
        self.assertEqual(self.start_with(
            {"RENDER_EXTERNAL_HOSTNAME": "x.onrender.com", "KEEP_ALIVE": "False"})[0], [False, False])

    def test_failed_ping_never_raises(self):
        with mock.patch("gold.keepalive.urllib.request.urlopen", side_effect=OSError("down")):
            self.assertIsNone(keepalive.ping("https://x.onrender.com/"))
