from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase
from django.urls import reverse

from catalog.models import Category, Product, StockNotification
from catalog.services import subscribe_stock_notification

User = get_user_model()


class StockNotifyTestCase(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name="Книги", slug="books")
        cls.out_of_stock = Product.objects.create(
            category=cls.category,
            name="Редкая книга",
            slug="rare",
            sku="R-1",
            price=Decimal("1000"),
            stock=0,
        )
        cls.in_stock = Product.objects.create(
            category=cls.category,
            name="Обычная книга",
            slug="common",
            sku="C-1",
            price=Decimal("500"),
            stock=5,
        )
        cls.user = User.objects.create_user(
            "buyer", password="pass12345", email="buyer@example.com"
        )


class SubscriptionServiceTests(StockNotifyTestCase):
    def test_duplicate_subscription_is_not_created(self):
        n1, created1 = subscribe_stock_notification(self.out_of_stock, "a@example.com")
        n2, created2 = subscribe_stock_notification(self.out_of_stock, "a@example.com")
        self.assertTrue(created1)
        self.assertFalse(created2)
        self.assertEqual(n1.pk, n2.pk)
        self.assertEqual(StockNotification.objects.filter(product=self.out_of_stock).count(), 1)

    def test_subscription_to_in_stock_product_is_rejected(self):
        with self.assertRaisesMessage(ValueError, "в наличии"):
            subscribe_stock_notification(self.in_stock, "a@example.com")

    def test_invalid_email_is_rejected(self):
        with self.assertRaisesMessage(ValueError, "email"):
            subscribe_stock_notification(self.out_of_stock, "not-an-email")


class NotificationTests(StockNotifyTestCase):
    def test_email_is_sent_when_stock_appears(self):
        subscribe_stock_notification(self.out_of_stock, "a@example.com")
        subscribe_stock_notification(self.out_of_stock, "b@example.com")
        with self.captureOnCommitCallbacks(execute=True):
            self.out_of_stock.stock = 3
            self.out_of_stock.save()
        # сигнал post_save вызвал notify_stock_arrived; колбэки on_commit — выполняем
        self.assertEqual(len(mail.outbox), 2)
        self.assertEqual(StockNotification.objects.filter(is_notified=True).count(), 2)

    def test_no_email_when_stock_changes_5_to_6(self):
        # на товар в наличии подписаться нельзя, поэтому писем быть не должно
        self.in_stock.stock = 6
        self.in_stock.save()
        self.assertEqual(len(mail.outbox), 0)


class SubscriptionViewTests(StockNotifyTestCase):
    def test_guest_can_subscribe(self):
        url = reverse("catalog:stock_notify", args=[self.out_of_stock.slug])
        response = self.client.post(url, {"email": "guest@example.com"}, follow=True)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            StockNotification.objects.filter(
                product=self.out_of_stock, email="guest@example.com"
            ).exists()
        )

    def test_authenticated_uses_profile_email(self):
        self.client.force_login(self.user)
        url = reverse("catalog:stock_notify", args=[self.out_of_stock.slug])
        self.client.post(url, {"email": ""}, follow=True)
        self.assertTrue(
            StockNotification.objects.filter(
                product=self.out_of_stock, email="buyer@example.com"
            ).exists()
        )
