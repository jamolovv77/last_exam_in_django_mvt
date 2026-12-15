from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.db.models.signals import m2m_changed, post_delete, post_migrate
from django.dispatch import receiver

from .models import Category, Product
from .roles import (
    ADMIN_GROUP,
    CUSTOMER_GROUP,
    PRODUCT_MANAGER_GROUP,
    PRODUCT_PERMISSIONS,
)


@receiver(post_delete, sender=Product)
@receiver(post_delete, sender=Category)
def delete_photo(sender, instance, **kwargs):
    if instance.image:
        instance.image.storage.delete(instance.image.name)


@receiver(post_migrate)
def create_store_roles(sender, **kwargs):
    if sender.label != "gold":
        return

    admin_group = Group.objects.filter(name=ADMIN_GROUP).first()
    if admin_group is None:
        admin_group = Group.objects.create(name=ADMIN_GROUP)

    manager_group = Group.objects.filter(name=PRODUCT_MANAGER_GROUP).first()
    if manager_group is None:
        manager_group = Group.objects.create(name=PRODUCT_MANAGER_GROUP)

    if not Group.objects.filter(name=CUSTOMER_GROUP).exists():
        Group.objects.create(name=CUSTOMER_GROUP)

    # Full Django admin permissions belong only to trusted admin accounts.
    admin_group.permissions.add(*Permission.objects.all())
    product_permissions = Permission.objects.filter(
        content_type__app_label="gold",
        codename__in=PRODUCT_PERMISSIONS,
    )
    manager_group.permissions.add(*product_permissions)


@receiver(m2m_changed, sender=get_user_model().groups.through)
def sync_staff_access(sender, instance, action, pk_set, **kwargs):
    if action not in {"post_add", "post_remove"} or not pk_set:
        return

    User = get_user_model()
    if isinstance(instance, User):
        groups = instance.groups.filter(
            name__in=(ADMIN_GROUP, PRODUCT_MANAGER_GROUP)
        )
        has_staff_role = groups.exists()
        if instance.is_staff != (instance.is_superuser or has_staff_role):
            instance.is_staff = instance.is_superuser or has_staff_role
            instance.save(update_fields=["is_staff"])
        return

    # Also support adding/removing users from a Group's edit page.
    user_ids = sender.objects.filter(group_id=instance.pk).values_list(
        "user_id", flat=True
    ) if action == "post_add" else pk_set
    for user in User.objects.filter(pk__in=user_ids):
        has_staff_role = user.groups.filter(
            name__in=(ADMIN_GROUP, PRODUCT_MANAGER_GROUP)
        ).exists()
        should_be_staff = user.is_superuser or has_staff_role
        if user.is_staff != should_be_staff:
            User.objects.filter(pk=user.pk).update(is_staff=should_be_staff)
