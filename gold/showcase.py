"""Showcase collection shown while the shop has not yet added its own products
to a category. Items are clearly marked as samples and have no invented price.
Turn off with SITE_SHOW_SAMPLES=False in .env.

When the shop creates a category in admin with the same slug (e.g. "rings")
and publishes products in it, the samples for that category disappear.
"""

UNSPLASH = "https://images.unsplash.com/{photo}?auto=format&fit=crop&w={width}&q=80"


def photo_url(photo, width=720):
    return UNSPLASH.format(photo=photo, width=width)


SHOWCASE = [
    {
        "slug": "rings", "name": "Ангуштарин", "name_ru": "Кольца",
        "photos": ["photo-1605100804763-247f67b3557e", "photo-1603561596112-0a132b757442"],
        "items": ["Моҳи нав", "Ситораи заррин", "Ҳалқаи муҳаббат"],
    },
    {
        "slug": "necklaces", "name": "Гарданбанд", "name_ru": "Колье",
        "photos": ["photo-1611085583191-a3b181a88401", "photo-1599643478518-a784e5dc4c8f"],
        "items": ["Нури саҳар", "Қатраи нур", "Дурахши Душанбе"],
    },
    {
        "slug": "earrings", "name": "Гӯшвора", "name_ru": "Серьги",
        "photos": ["photo-1617038220319-276d3cfab638", "photo-1535632066927-ab7c9ab60908"],
        "items": ["Қатраи тилло", "Гули баҳор", "Дурахши шаб"],
    },
    {
        "slug": "bracelets", "name": "Дастпона", "name_ru": "Браслеты",
        "photos": ["photo-1611591437281-460bfbe1220a", "photo-1573408301185-9146fe634ad0"],
        "items": ["Мавҷи заррин", "Банди нозук", "Нури даст"],
    },
    {
        "slug": "chains", "name": "Занҷир", "name_ru": "Цепочки",
        "photos": ["photo-1611652022419-a9419f74343d", "photo-1599643478518-a784e5dc4c8f"],
        "items": ["Риштаи заррин", "Бофтаи классикӣ", "Занҷири нозук"],
    },
    {
        "slug": "sets", "name": "Гарнитур", "name_ru": "Гарнитуры",
        "photos": ["photo-1617038260897-41a1f14a8ca0", "photo-1515562141207-7a88fb7ce338"],
        "items": ["Маҷмӯи Нур", "Шукӯҳи тилло", "Маҷмӯи Моҳ"],
    },
]

DEFAULT_CATEGORY_PHOTO = "photo-1617038260897-41a1f14a8ca0"
