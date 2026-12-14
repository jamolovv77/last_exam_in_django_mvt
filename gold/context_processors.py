from django.conf import settings


def _pretty_phone(phone):
    """'+992918701001' -> '918 70 10 01'."""
    digits = "".join(ch for ch in phone if ch.isdigit())[-9:]
    if len(digits) != 9:
        return phone
    return f"{digits[:3]} {digits[3:5]} {digits[5:7]} {digits[7:]}"


def site(request):
    info = dict(settings.SITE)
    whatsapp = "".join(ch for ch in info["whatsapp"] if ch.isdigit())
    telegram = info["telegram"].lstrip("@")
    instagram = info["instagram"].lstrip("@")
    info.update({
        "phone_primary_display": _pretty_phone(info["phone_primary"]),
        "phone_secondary_display": _pretty_phone(info["phone_secondary"]),
        "whatsapp_url": f"https://wa.me/{whatsapp}" if whatsapp else "",
        # Without a username, Telegram can still open a chat by phone number.
        "telegram_url": f"https://t.me/{telegram}" if telegram else f"https://t.me/+{whatsapp}",
        "instagram_url": f"https://instagram.com/{instagram}" if instagram else "",
        "map_url": "https://www.google.com/maps/search/?api=1&query=Садбарг+Тиҷоратӣ+Сентер+Душанбе",
    })
    return {"site": info}
