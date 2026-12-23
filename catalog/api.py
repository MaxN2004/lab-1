from django.contrib.postgres.search import TrigramSimilarity
from django.urls import path
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter

from .filters import ProductFilter
from .models import Category, Product, Review, WishlistItem
from .serializers import CategorySerializer, ProductSerializer, ReviewSerializer
from .services import add_to_wishlist, remove_from_wishlist


class SuggestSerializer(serializers.Serializer):
    suggestion = serializers.CharField(allow_null=True)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.select_related("parent")
    serializer_class = CategorySerializer
    lookup_field = "slug"
    pagination_class = None
    permission_classes = [permissions.AllowAny]


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend]
    filterset_class = ProductFilter

    def get_queryset(self):
        return (
            Product.objects.active()
            .select_related("category__parent")
            .with_rating()
            .order_by("-created_at")
        )

    @extend_schema(methods=["GET"], responses=ReviewSerializer(many=True))
    @extend_schema(methods=["POST"], request=ReviewSerializer, responses={201: ReviewSerializer})
    @action(
        detail=True,
        methods=["get", "post"],
        permission_classes=[permissions.IsAuthenticatedOrReadOnly],
        pagination_class=None,
    )
    def reviews(self, request, slug=None):
        product = self.get_object()
        if request.method == "GET":
            reviews = product.reviews.filter(is_published=True).select_related("author")
            return Response(ReviewSerializer(reviews, many=True).data)

        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if Review.objects.filter(product=product, author=request.user).exists():
            raise serializers.ValidationError("Вы уже оставили отзыв на этот товар.")
        serializer.save(product=product, author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    parameters=[OpenApiParameter("q", OpenApiTypes.STR, OpenApiParameter.QUERY)],
    responses=SuggestSerializer,
)
@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def suggest(request):
    q = (request.query_params.get("q") or "").strip()
    if not q:
        return Response({"suggestion": None})
    product = (
        Product.objects.active()
        .annotate(sim=TrigramSimilarity("name", q))
        .filter(sim__gt=0.2)
        .order_by("-sim")
        .first()
    )
    return Response({"suggestion": product.name if product else None})


class WishlistItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)
    price = serializers.DecimalField(
        source="product.price", max_digits=10, decimal_places=2, read_only=True
    )

    class Meta:
        model = WishlistItem
        fields = ["id", "product", "product_name", "product_slug", "price", "created_at"]
        read_only_fields = ["id", "product_name", "product_slug", "price", "created_at"]


class WishlistViewSet(viewsets.ModelViewSet):
    serializer_class = WishlistItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False) or not self.request.user.is_authenticated:
            return WishlistItem.objects.none()
        return (
            WishlistItem.objects.filter(user=self.request.user)
            .select_related("product")
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data["product"]
        try:
            item, created = add_to_wishlist(request.user, product)
        except ValueError as error:
            return Response({"detail": str(error)}, status=400)
        return Response(self.get_serializer(item).data, status=201 if created else 200)

    def destroy(self, request, *args, **kwargs):
        item = self.get_object()
        remove_from_wishlist(request.user, item.product)
        return Response(status=204)


router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("products", ProductViewSet, basename="product")

urlpatterns = router.urls + [
    path("suggest/", suggest, name="catalog-suggest"),
]
