from django.contrib.auth.models import User
from django.db.models import Q
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .cart import resolve_cart
from .models import Category, Order, Product, UserProfile
from .serializers import (
    CartItemCreateSerializer,
    CartItemUpdateSerializer,
    CartSerializer,
    CategorySerializer,
    EmailTokenObtainPairSerializer,
    GoogleAuthSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    ProductSerializer,
    RegisterSerializer,
    SavedAddressSerializer,
    UserProfileSerializer,
    UserSummarySerializer,
)
from .throttles import (
    LoginEmailThrottle,
    LoginIPThrottle,
    OrderWriteThrottle,
    ProfileWriteThrottle,
)


class ProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]
    throttle_classes = []

    def get_queryset(self):
        queryset = Product.objects.all().select_related("category").prefetch_related(
            "images",
            "meta",
        )

        search = (self.request.query_params.get("search") or "").strip()
        category = (self.request.query_params.get("category") or "").strip().lower()
        raw_ids = (self.request.query_params.get("ids") or "").strip()

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(category__name__icontains=search)
            )

        if category:
            queryset = queryset.filter(category__name__iexact=category)

        if raw_ids:
            try:
                ids = [int(value.strip()) for value in raw_ids.split(",") if value.strip()]
            except ValueError:
                ids = []
            if ids:
                queryset = queryset.filter(id__in=ids)
            else:
                queryset = queryset.none()

        return queryset.order_by("id")


class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.all().select_related("category").prefetch_related("images", "meta")
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]
    throttle_classes = []


class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.order_by("name")
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    throttle_classes = []


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        profile, _ = UserProfile.objects.get_or_create(user=user)

        return Response(
            {
                "message": "User registered successfully.",
                "user": UserSummarySerializer(user).data,
                "profile": UserProfileSerializer(profile).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginIPThrottle, LoginEmailThrottle]

    def post(self, request):
        serializer = EmailTokenObtainPairSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginIPThrottle]

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, _ = UserProfile.objects.get_or_create(
            user=request.user,
            defaults={"full_name": request.user.username},
        )
        return Response(UserProfileSerializer(profile).data)

    def patch(self, request):
        self.throttle_classes = [ProfileWriteThrottle]
        self.check_throttles(request)
        profile, _ = UserProfile.objects.get_or_create(
            user=request.user,
            defaults={"full_name": request.user.username},
        )
        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class OrderCreateView(generics.CreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderCreateSerializer
    throttle_classes = [OrderWriteThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()

        cart = resolve_cart(request, create=False)
        if cart:
            cart.items.all().delete()

        headers = self.get_success_headers(serializer.data)
        return Response(
            serializer.to_representation(order),
            status=status.HTTP_201_CREATED,
            headers=headers,
        )


class OrderListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return (
            Order.objects.filter(user=self.request.user)
            .prefetch_related("items__product")
            .order_by("-created_at")
        )


class SavedAddressListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = SavedAddressSerializer

    def get_queryset(self):
        return self.request.user.saved_addresses.all()

    def get_throttles(self):
        if self.request.method in {"POST"}:
            return [ProfileWriteThrottle()]
        return []


class SavedAddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = SavedAddressSerializer

    def get_queryset(self):
        return self.request.user.saved_addresses.all()

    def get_throttles(self):
        if self.request.method in {"PATCH", "PUT", "DELETE"}:
            return [ProfileWriteThrottle()]
        return []


class CartView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = []

    def get(self, request):
        cart = resolve_cart(request)
        return Response(CartSerializer(cart).data)

    def delete(self, request):
        cart = resolve_cart(request, create=False)
        if cart:
            cart.items.all().delete()
            return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)

        return Response(status=status.HTTP_204_NO_CONTENT)


class CartItemCreateView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = []

    def post(self, request):
        serializer = CartItemCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = resolve_cart(request)
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data["quantity"]

        cart_item = cart.items.filter(product=product).first()
        next_quantity = quantity if not cart_item else cart_item.quantity + quantity

        if next_quantity > product.stock:
            return Response(
                {
                    "detail": f"{product.name} only has {product.stock} item(s) in stock.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if cart_item:
            cart_item.quantity = next_quantity
            cart_item.save(update_fields=["quantity", "updated_at"])
        else:
            cart.items.create(product=product, quantity=quantity)

        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class CartItemDetailView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = []

    def patch(self, request, pk):
        cart = resolve_cart(request, create=False)
        if not cart:
            return Response(status=status.HTTP_404_NOT_FOUND)

        cart_item = cart.items.select_related("product").filter(pk=pk).first()
        if not cart_item:
            return Response(status=status.HTTP_404_NOT_FOUND)

        serializer = CartItemUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        quantity = serializer.validated_data["quantity"]
        if quantity > cart_item.product.stock:
            return Response(
                {
                    "detail": f"{cart_item.product.name} only has {cart_item.product.stock} item(s) in stock.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart_item.quantity = quantity
        cart_item.save(update_fields=["quantity", "updated_at"])
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        cart = resolve_cart(request, create=False)
        if not cart:
            return Response(status=status.HTTP_404_NOT_FOUND)

        cart_item = cart.items.filter(pk=pk).first()
        if not cart_item:
            return Response(status=status.HTTP_404_NOT_FOUND)

        cart_item.delete()
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)
