import logging

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.utils import timezone

from .models import StockNotification, WishlistItem


@transaction.atomic
def add_to_wishlist(user, product):
    if not product.is_active:
        raise ValueError("Товар снят с продажи.")
    item, created = WishlistItem.objects.get_or_create(user=user, product=product)
    return item, created


def remove_from_wishlist(user, product):
    deleted, _ = WishlistItem.objects.filter(user=user, product=product).delete()
    return deleted > 0


logger = logging.getLogger(__name__)


@transaction.atomic
def subscribe_stock_notification(product, email, user=None):
    """Подписывает на поступление товара. Возвращает (подписка, создана ли)."""
    email = (email or "").strip().lower()
    try:
        validate_email(email)
    except ValidationError as error:
        raise ValueError("Введите корректный email.") from error
    if product.in_stock:
        raise ValueError("Товар есть в наличии — подписка не нужна.")
    notification, created = StockNotification.objects.get_or_create(
        product=product, email=email, defaults={"user": user}
    )
    return notification, created


@transaction.atomic
def notify_stock_arrived(product):
    """Отправляет письма подписчикам, если товар снова в наличии. Возвращает число писем."""
    if not product.in_stock:
        return 0
    pending = list(
        StockNotification.objects.select_related("product").filter(
            product=product, is_notified=False
        )
    )
    if not pending:
        return 0
    for notification in pending:
        transaction.on_commit(lambda n=notification: _send_stock_email(n))
        notification.is_notified = True
        notification.notified_at = timezone.now()
    StockNotification.objects.bulk_update(pending, ["is_notified", "notified_at"])
    return len(pending)


def _send_stock_email(notification):
    from django.core.mail import send_mail

    product = notification.product
    subject = f"Товар «{product.name}» снова в наличии"
    body = (
        f"Здравствуйте!\n\n"
        f"Товар «{product.name}» снова в наличии: {product.price} ₽.\n"
        f"Ссылка: {product.get_absolute_url()}\n"
    )
    try:
        send_mail(subject, body, None, [notification.email])
    except OSError:
        logger.exception("Не удалось отправить письмо о поступлении товара %s", product.pk)
