import io
import os
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from PIL import Image

from . import keepalive, metals, rates
from .forms import normalize_phone
from .models import Category, ContactRequest, GoldRate, Product, ShopSettings, StoredFile

User = get_user_model()


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class StorefrontTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.seller = User.objects.create_user("seller", "s@example.com", "Gold-pass-123")
        cls.category = Category.objects.get(slug="rings")  # made by a migration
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


class NoAccountsTests(TestCase):
    def test_old_account_pages_open_home(self):
        for path in ("/registration/", "/login/", "/confirm-email/"):
            self.assertRedirects(self.client.get(path), "/")
            self.client.post(path, {"username": "x", "email": "x@example.com", "password": "Tilloi-585-x"})
        self.assertFalse(User.objects.exists())

    def test_visitors_see_no_login_and_no_ring_size(self):
        response = self.client.get("/")
        for text in ("/login/", "/registration/", "Воридшавӣ", "ringSize"):
            self.assertNotContains(response, text)

    def test_staff_still_have_admin_and_logout(self):
        User.objects.create_superuser("boss", "boss@example.com", "Tilloi-585-x")
        self.assertEqual(self.client.get("/admin/login/").status_code, 200)
        self.assertTrue(self.client.login(username="boss", password="Tilloi-585-x"))
        self.assertContains(self.client.get("/"), "Идоракунӣ")
        self.assertEqual(self.client.get("/logout/").status_code, 405)
        self.assertRedirects(self.client.post("/logout/"), "/")
        self.assertNotContains(self.client.get("/"), "Идоракунӣ")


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


def photo(size=(3000, 2000), kind="JPEG", mode="RGB"):
    data = io.BytesIO()
    Image.new(mode, size, (200, 150, 50, 0)[:len(mode)]).save(data, kind)
    return SimpleUploadedFile("IMG 1.jpg", data.getvalue(), content_type="image/jpeg")


DB_STORAGE = {
    "default": {"BACKEND": "gold.storage.DatabaseStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}


@override_settings(PANEL_PASSWORD="oltin-585-dukon", STORAGES=DB_STORAGE)
class OwnerPageTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client.post("/magoza/login/", {"password": "oltin-585-dukon"})
        self.bracelets = Category.objects.get(slug="bracelets")

    def add(self, **data):
        fields = {"name": "Дастпонаи заррин", "category": self.bracelets.pk, "purity": "585",
                  "weight_grams": "5,2", "price": "4 500", "is_published": "on"}
        fields.update(data)
        return self.client.post("/magoza/product/new/", fields)

    def test_everything_needs_the_password(self):
        visitor = self.client_class()
        product = Product.objects.create(category=self.bracelets, seller=User.objects.create_user("s"),
                                         name="A", slug="a", price=1)
        for path in ("", "product/new/", f"product/{product.pk}/", "category/new/",
                     f"category/{self.bracelets.pk}/", "price/"):
            self.assertRedirects(visitor.get(f"/magoza/{path}"), "/magoza/login/")
        for path in (f"product/{product.pk}/delete/", f"category/{self.bracelets.pk}/delete/", "samples/", "price/"):
            self.assertRedirects(visitor.post(f"/magoza/{path}"), "/magoza/login/")
        self.assertTrue(Product.objects.filter(pk=product.pk).exists())
        self.assertContains(visitor.post("/magoza/login/", {"password": "wrong"}), "нодуруст")

    def test_guessing_is_paused_and_new_password_signs_out(self):
        visitor = self.client_class()
        for _ in range(15):
            visitor.post("/magoza/login/", {"password": "wrong"})
        self.assertContains(visitor.post("/magoza/login/", {"password": "oltin-585-dukon"}), "10 дақиқа")
        self.assertEqual(self.client.get("/magoza/").status_code, 200)
        with override_settings(PANEL_PASSWORD="dukoni-nav-750"):
            self.assertRedirects(self.client.get("/magoza/"), "/magoza/login/")

    def test_without_a_password_the_page_stays_closed(self):
        for value in ("", "short"):
            with override_settings(PANEL_PASSWORD=value):
                visitor = self.client_class()
                self.assertContains(visitor.post("/magoza/login/", {"password": value}), "PANEL_PASSWORD")
                self.assertRedirects(visitor.get("/magoza/"), "/magoza/login/")

    def test_add_edit_and_delete_product_with_photo(self):
        self.assertRedirects(self.add(image=photo()), "/magoza/")
        product = Product.objects.get()
        self.assertEqual((product.price, product.weight_grams, product.slug),
                         (Decimal("4500"), Decimal("5.2"), "dastponai-zarrin"))
        picture = self.client_class().get(product.image.url)
        self.assertEqual(picture["Content-Type"], "image/jpeg")
        self.assertEqual(Image.open(io.BytesIO(picture.content)).size, (1200, 800))
        self.assertContains(self.client.get("/"), product.image.url)

        edited = self.client.post(f"/magoza/product/{product.pk}/", {
            "name": "Нав", "category": self.bracelets.pk, "purity": "750", "price": "", "discount_percent": "10",
            "image": photo((50, 80), "PNG", "RGBA")})
        self.assertRedirects(edited, "/magoza/")
        product.refresh_from_db()
        self.assertEqual((product.name, product.price, product.is_published), ("Нав", 0, False))
        self.assertEqual(StoredFile.objects.count(), 1)  # the old photo is gone

        self.client.post(f"/magoza/product/{product.pk}/delete/")
        self.assertFalse(Product.objects.exists() or StoredFile.objects.exists())

    def test_editing_keeps_the_photo_and_no_price_means_ask(self):
        self.add(image=photo((60, 60)))
        product = Product.objects.get()
        page = self.client.get(f"/magoza/product/{product.pk}/")
        self.assertContains(page, 'value="4500"')
        self.client.post(f"/magoza/product/{product.pk}/", {
            "name": product.name, "category": product.category_id, "purity": "585", "price": "", "is_published": "on"})
        old_image = product.image.name
        product.refresh_from_db()
        self.assertEqual(product.image.name, old_image)
        shown = next(p for p in self.client.get("/").context["store_data"]["products"] if p["id"] == str(product.pk))
        self.assertIsNone(shown["price"])

    def test_new_product_starts_with_585_and_visible(self):
        form = self.client.get(f"/magoza/product/new/?category={self.bracelets.pk}").context["form"]
        self.assertEqual((form["purity"].value(), form["is_published"].value()), ("585", True))
        self.assertEqual(form["category"].value(), str(self.bracelets.pk))

    def test_mistakes_are_explained(self):
        response = self.add(name="", price="арзон", category="", image=SimpleUploadedFile("a.jpg", b"not a photo"))
        for text in ("Номи маҳсулотро нависед", "Танҳо рақам", "Категорияро интихоб", "Ин файл акс нест"):
            self.assertContains(response, text)
        self.assertFalse(Product.objects.exists())

    def test_categories(self):
        self.client.post("/magoza/category/new/", {"name": "Соат"})
        watches = Category.objects.get(slug="soat")
        self.assertContains(self.client.post("/magoza/category/new/", {"name": "соат"}), "аллакай ҳаст")
        self.client.post(f"/magoza/category/{watches.pk}/delete/")
        self.assertFalse(Category.objects.filter(slug="soat").exists())

        self.add()
        self.client.post(f"/magoza/category/{self.bracelets.pk}/delete/")
        self.assertTrue(Category.objects.get(pk=self.bracelets.pk).is_active)  # has a product

        rings = Category.objects.get(slug="rings")
        self.client.post(f"/magoza/category/{rings.pk}/delete/")
        self.assertNotIn("rings", [c["slug"] for c in self.client.get("/").context["store_data"]["categories"]])
        self.client.post("/magoza/category/new/", {"name": "ангуштарин"})  # brings it back
        self.assertTrue(Category.objects.get(pk=rings.pk).is_active)

    def test_samples_can_be_removed(self):
        self.client.post("/magoza/samples/")
        self.assertEqual(self.client.get("/").context["store_data"]["products"], [])

    def test_manual_and_automatic_price(self):
        self.client.post("/magoza/price/", {"rate_585": "500", "rate_750": "640,5"})
        self.assertEqual(self.client.get("/").context["rates"], {"585": 500.0, "750": 640.5})
        with mock.patch("gold.rates._try", return_value=Decimal("1000")):
            self.client.post("/magoza/price/", {"auto_rates": "on", "markup_percent": "10"})
        self.assertEqual(GoldRate.objects.get(purity="585").price_per_gram, Decimal("644"))  # 643.5
        self.assertEqual(self.client.get("/magoza/price/").status_code, 200)

    def test_customer_requests(self):
        item = ContactRequest.objects.create(name="Мадина", phone="+992918701001")
        self.assertContains(self.client.get("/magoza/"), "tel:+992918701001")
        self.client.post(f"/magoza/request/{item.pk}/done/")
        self.assertNotContains(self.client.get("/magoza/"), "Мадина")

    def test_status(self):
        self.assertTrue(self.client_class().get("/status/").json()["owner_page_ready"])


class GoldRateTests(TestCase):
    ANSWERS = {
        "gold-api": '{"price": 3110.34768}',
        "nbt.tj": "<Valute><CharCode>USD</CharCode>\n <Nominal>1</Nominal>\n <Name>US Dollar</Name>\n <Value>10.0</Value></Valute>",
        "jsdelivr": '{"xau": {"tjs": 31103.4768}}',
    }

    def answers(self, **changes):
        texts = {**self.ANSWERS, **{key.replace("_", "-"): value for key, value in changes.items()}}

        def get(url):
            text = next(value for key, value in texts.items() if key in url)
            if text is None:
                raise OSError("no connection")
            return text
        return mock.patch("gold.rates._get", side_effect=get)

    def test_price_from_the_rate(self):
        with self.answers():
            self.assertTrue(rates.refresh())
        self.assertEqual(GoldRate.objects.get(purity="585").price_per_gram, Decimal("585"))
        with mock.patch("gold.rates._get") as get:
            self.assertTrue(rates.refresh())  # fresh enough: nobody is asked
        get.assert_not_called()

    def test_backup_source_and_no_internet(self):
        with self.answers(gold_api=None):
            self.assertTrue(rates.refresh())
        with self.answers(gold_api=None, jsdelivr=None):
            self.assertFalse(rates.refresh(force=True))
        self.assertEqual(GoldRate.objects.get(purity="999").price_per_gram, Decimal("999"))

    def test_strange_jump_is_ignored_unless_confirmed(self):
        with self.answers():
            rates.refresh()
        with self.answers(gold_api='{"price": 9000}'):
            self.assertFalse(rates.refresh(force=True))
        self.assertEqual(GoldRate.objects.get(purity="585").price_per_gram, Decimal("585"))
        with self.answers(gold_api='{"price": 4665.52152}', jsdelivr='{"xau": {"tjs": 46655.2152}}'):
            self.assertTrue(rates.refresh(force=True))
        self.assertEqual(GoldRate.objects.get(purity="585").price_per_gram, Decimal("878"))  # 877.5

    def test_manual_mode_is_never_overwritten(self):
        ShopSettings.load()
        ShopSettings.objects.update(auto_rates=False)
        GoldRate.objects.create(purity="585", price_per_gram=500)
        with self.answers():
            self.assertFalse(rates.refresh(force=True))
        self.assertEqual(GoldRate.objects.get().price_per_gram, 500)


class PricesPageTests(TestCase):
    DAY = '{"usd": {"xau": 0.00025, "xag": 0.025, "xpt": 0.001, "xpd": 0.0012, "tjs": 10}}'
    BANK = "".join(f"<CharCode>{code}</CharCode> <Nominal>{size}</Nominal> <Name>x</Name> <Value>{value}</Value>"
                   for code, size, value in (("USD", 1, 10), ("RUB", 10, 1.2)))

    def setUp(self):
        metals.reset()
        self.addCleanup(metals.reset)

    def load(self, gold=4200):
        def get(url):
            if "jsdelivr" in url:
                return self.DAY
            if "nbt.tj" in url:
                return self.BANK
            return '{"price": %s}' % {"XAU": gold, "XAG": 41, "XPT": 1000, "XPD": 830}[url[-3:]]
        with mock.patch("gold.metals._get", side_effect=get):
            metals.update_history()
            metals.update_currencies()
            metals.update_live()

    def test_page_works_before_any_data(self):
        self.assertEqual(self.client.get("/narkh/").status_code, 200)
        self.assertEqual(self.client.get("/narkh/now.json").json()["metals"], {})
        self.assertEqual(self.client.get("/narkh/history.json").json(), {"days": []})

    def test_live_prices_and_history(self):
        self.load()
        now = self.client.get("/narkh/now.json").json()
        self.assertEqual(now["metals"]["XAU"], {"usd": 4200.0, "before": 4000.0})
        self.assertEqual(now["currencies"]["RUB"], [0.12, 0.12])
        days = self.client.get("/narkh/history.json").json()["days"]
        self.assertGreater(len(days), 120)
        self.assertEqual(days, sorted(days))
        self.assertEqual(days[0][1:], [4000.0, 40.0, 1000.0, 833.333, 10])

    def test_json_never_touches_the_database(self):
        with self.assertNumQueries(0):
            self.client.get("/narkh/now.json")
            self.client.get("/narkh/history.json")

    def test_forked_worker_gets_its_own_thread(self):
        self.addCleanup(setattr, metals, "_thread", None)
        with mock.patch("gold.metals._loop") as loop:
            metals._lock.acquire()  # held by the parent at the moment of the fork
            metals._after_fork()
            metals._thread.join(5)
        loop.assert_called_once()
        self.assertEqual(metals.history(), [])  # the lock is free again

    def test_strange_price_is_ignored(self):
        self.load(gold=9000)
        self.assertEqual(metals.snapshot()["metals"]["XAU"], {"usd": 4000.0, "before": None})

    def test_whole_site_shows_the_same_live_price(self):
        self.load()
        expected = rates.current_rates()["585"]
        self.assertEqual(expected, Decimal("790"))  # 4200 x 10 / 31.1035 x 0.585 = 789.9
        self.assertEqual(self.client.get("/").context["rates"]["585"], 790.0)
        self.assertEqual(self.client.get("/narkh/").context["main_rate"], 790.0)

    def test_manual_price_wins(self):
        self.load()
        ShopSettings.load()
        ShopSettings.objects.update(auto_rates=False)
        GoldRate.objects.create(purity="585", price_per_gram=500)
        self.assertEqual(rates.current_rates(), {"585": Decimal("500")})

    def test_links_to_the_page(self):
        for path in ("/", "/narkh/"):
            self.assertContains(self.client.get(path), 'href="/narkh/"')
        self.assertContains(self.client.get("/narkh/"), 'href="/#catalog"')
        self.assertContains(self.client.get("/sitemap.xml"), "/narkh/")
