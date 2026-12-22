from django.test import TestCase
from rest_framework.test import APIClient

from catalog.models import Category, Product


class SuggestApiTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name="Книги", slug="books")
        Product.objects.create(
            name="Книга «Канбан»",
            slug="bk-007",
            sku="BK-007",
            category=self.category,
            price="1190.00",
            stock=10,
        )

    def test_suggest_returns_similar_product_name(self):
        response = self.client.get("/api/catalog/suggest/", {"q": "канбн"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["suggestion"], "Книга «Канбан»")

    def test_suggest_empty_q_returns_null(self):
        response = self.client.get("/api/catalog/suggest/", {"q": ""})
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()["suggestion"])

    def test_suggest_no_match_returns_null(self):
        response = self.client.get("/api/catalog/suggest/", {"q": "нечтосовсемнепохожее"})
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()["suggestion"])
