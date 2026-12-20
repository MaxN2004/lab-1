from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from catalog.models import Category, Product, WishlistItem
from catalog.services import add_to_wishlist, remove_from_wishlist

User = get_user_model()


class WishlistTestCase(TestCase):
    """Общие фикстуры для тестов избранного."""

    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(name="Книги", slug="books")
        cls.book = Product.objects.create(
            category=cls.category,
            name="Чистый код",
            slug="clean-code",
            sku="BK-1",
            price=Decimal("1000"),
            stock=5,
        )
        cls.inactive = Product.objects.create(
            category=cls.category,
            name="Снят с продажи",
            slug="inactive",
            sku="X-1",
            price=Decimal("10"),
            stock=0,
            is_active=False,
        )
        cls.user = User.objects.create_user("buyer", password="pass12345")
        cls.other = User.objects.create_user("other", password="pass12345")


class WishlistServiceTests(WishlistTestCase):
    """Тесты сервисного слоя: правило «дубль не создаётся» и «снят с продажи»."""

    def test_duplicate_add_does_not_create_duplicate(self):
        item1, created1 = add_to_wishlist(self.user, self.book)
        item2, created2 = add_to_wishlist(self.user, self.book)
        self.assertTrue(created1)
        self.assertFalse(created2)
        self.assertEqual(item1.pk, item2.pk)
        self.assertEqual(WishlistItem.objects.filter(user=self.user, product=self.book).count(), 1)

    def test_inactive_product_is_rejected(self):
        with self.assertRaisesMessage(ValueError, "снят с продажи"):
            add_to_wishlist(self.user, self.inactive)

    def test_remove_only_own_item(self):
        add_to_wishlist(self.other, self.book)
        removed = remove_from_wishlist(self.user, self.book)
        self.assertFalse(removed)
        self.assertTrue(WishlistItem.objects.filter(user=self.other, product=self.book).exists())


class WishlistViewTests(WishlistTestCase):
    """Тесты HTML-страниц: гость → логин, список, пометка «нет в продаже»."""

    def test_guest_redirected_to_login(self):
        url = reverse("catalog:wishlist_add", args=[self.book.pk])
        response = self.client.post(url)
        self.assertRedirects(response, f"{reverse('login')}?next={url}")

    def test_add_and_list_in_html(self):
        self.client.force_login(self.user)
        self.client.post(reverse("catalog:wishlist_add", args=[self.book.pk]))
        response = self.client.get(reverse("catalog:wishlist"))
        self.assertContains(response, "Чистый код")

    def test_inactive_product_shown_with_label(self):
        WishlistItem.objects.create(user=self.user, product=self.inactive)
        self.client.force_login(self.user)
        response = self.client.get(reverse("catalog:wishlist"))
        self.assertContains(response, "нет в продаже")

    def test_remove_via_html(self):
        WishlistItem.objects.create(user=self.user, product=self.book)
        self.client.force_login(self.user)
        self.client.post(reverse("catalog:wishlist_remove", args=[self.book.pk]))
        self.assertFalse(WishlistItem.objects.filter(user=self.user, product=self.book).exists())


class WishlistApiTests(WishlistTestCase):
    """Тесты API: 401 без токена, 201/200 на дубль, 404 на чужое, 204 на удаление."""

    def setUp(self):
        self.api = APIClient()

    def test_guest_gets_401(self):
        self.assertEqual(self.api.get("/api/wishlist/").status_code, 401)

    def test_add_duplicate_returns_200_second_time(self):
        self.api.force_authenticate(self.user)
        r1 = self.api.post("/api/wishlist/", {"product": self.book.pk})
        r2 = self.api.post("/api/wishlist/", {"product": self.book.pk})
        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(WishlistItem.objects.filter(user=self.user).count(), 1)

    def test_other_user_wishlist_is_not_visible(self):
        item = WishlistItem.objects.create(user=self.other, product=self.book)
        self.api.force_authenticate(self.user)
        self.assertEqual(self.api.get(f"/api/wishlist/{item.pk}/").status_code, 404)
        self.assertEqual(self.api.delete(f"/api/wishlist/{item.pk}/").status_code, 404)

    def test_delete_own_item(self):
        self.api.force_authenticate(self.user)
        item = WishlistItem.objects.create(user=self.user, product=self.book)
        self.assertEqual(self.api.delete(f"/api/wishlist/{item.pk}/").status_code, 204)
        self.assertFalse(WishlistItem.objects.filter(pk=item.pk).exists())

    def test_inactive_product_add_rejected_via_api(self):
        self.api.force_authenticate(self.user)
        response = self.api.post("/api/wishlist/", {"product": self.inactive.pk})
        self.assertEqual(response.status_code, 400)
