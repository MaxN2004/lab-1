from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from .models import Product
from .services import notify_stock_arrived


@receiver(pre_save, sender=Product)
def remember_old_stock(sender, instance, **kwargs):
    if instance.pk:
        try:
            instance._old_stock = Product.objects.get(pk=instance.pk).stock
        except Product.DoesNotExist:
            instance._old_stock = None
    else:
        instance._old_stock = None


@receiver(post_save, sender=Product)
def notify_if_stock_appeared(sender, instance, created, **kwargs):
    if created:
        return
    old = getattr(instance, "_old_stock", None)
    if old == 0 and instance.stock > 0:
        notify_stock_arrived(instance)
