"""Prepares uploaded photos: turns them upright, shrinks them, saves as JPEG."""
import io
import uuid

from django.core.files.base import ContentFile
from PIL import Image, ImageOps

MAX_SIDE = 1200


def shrink(upload):
    upload.seek(0)
    image = ImageOps.exif_transpose(Image.open(upload))
    image.thumbnail((MAX_SIDE, MAX_SIDE))
    if image.mode != "RGB":  # transparent PNG: put it on white
        rgba = image.convert("RGBA")
        image = Image.new("RGB", rgba.size, "white")
        image.paste(rgba, mask=rgba.getchannel("A"))
    out = io.BytesIO()
    image.save(out, "JPEG", quality=82, optimize=True, progressive=True)
    return ContentFile(out.getvalue(), name=f"{uuid.uuid4().hex}.jpg")
