from django.db import transaction

from .models import WishlistItem


@transaction.atomic
def add_to_wishlist(user, product):
    if not product.is_active:
        raise ValueError("Товар снят с продажи.")
    item, created = WishlistItem.objects.get_or_create(user=user, product=product)
    return item, created


def remove_from_wishlist(user, product):
    deleted, _ = WishlistItem.objects.filter(user=user, product=product).delete()
    return deleted > 0
