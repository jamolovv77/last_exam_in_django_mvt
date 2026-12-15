from django.db import migrations

CATEGORIES = [
    ("rings", "Ангуштарин"), ("necklaces", "Гарданбанд"), ("earrings", "Гӯшвора"),
    ("bracelets", "Дастпона"), ("chains", "Занҷир"), ("sets", "Гарнитур"),
]


def add_categories(apps, schema_editor):
    """The usual categories, so that the owner can add products at once."""
    Category = apps.get_model("gold", "Category")
    for slug, name in CATEGORIES:
        if not Category.objects.filter(slug=slug).exists() and not Category.objects.filter(name=name).exists():
            Category.objects.create(slug=slug, name=name)


class Migration(migrations.Migration):
    dependencies = [("gold", "0003_owner_page")]
    operations = [migrations.RunPython(add_categories, migrations.RunPython.noop)]
