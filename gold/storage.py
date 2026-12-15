"""Keeps uploaded photos in the database.

A free Render server loses its files on every restart, but the database stays.
Photos are shrunk before saving (see images.py), so they take little space.
"""
import io

from django.core.files.base import File
from django.core.files.storage import Storage
from django.urls import reverse
from django.utils.deconstruct import deconstructible


@deconstructible
class DatabaseStorage(Storage):
    @property
    def _files(self):
        from .models import StoredFile
        return StoredFile.objects

    def _open(self, name, mode="rb"):
        row = self._files.filter(name=name).first()
        if row is None:
            raise FileNotFoundError(name)
        return File(io.BytesIO(bytes(row.content)), name=name)

    def _save(self, name, content):
        content.seek(0)
        self._files.create(name=name, content=content.read())
        return name

    def exists(self, name):
        return self._files.filter(name=name).exists()

    def delete(self, name):
        self._files.filter(name=name).delete()

    def size(self, name):
        return len(self._open(name).read())

    def url(self, name):
        return reverse("media-file", args=[name])
