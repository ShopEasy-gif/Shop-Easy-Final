import uuid

from .models import Cart, CartItem


def generate_cart_token():
    return uuid.uuid4().hex


def merge_carts(target_cart, source_cart):
    if not source_cart or target_cart.pk == source_cart.pk:
        return target_cart

    for item in source_cart.items.select_related("product"):
        existing_item = target_cart.items.filter(product=item.product).first()
        if existing_item:
            existing_item.quantity += item.quantity
            existing_item.save(update_fields=["quantity", "updated_at"])
        else:
            CartItem.objects.create(
                cart=target_cart,
                product=item.product,
                quantity=item.quantity,
            )

    source_cart.delete()
    return target_cart


def resolve_cart(request, create=True):
    token = (
        request.headers.get("X-Cart-Token")
        or request.META.get("HTTP_X_CART_TOKEN")
        or ""
    ).strip()
    user = request.user if getattr(request.user, "is_authenticated", False) else None

    token_cart = Cart.objects.filter(token=token).first() if token else None

    if user:
        user_cart = Cart.objects.filter(user=user).first()

        if user_cart and token_cart and user_cart.pk != token_cart.pk:
            merge_carts(user_cart, token_cart)
            cart = user_cart
        elif user_cart:
            cart = user_cart
        elif token_cart and (token_cart.user_id in {None, user.pk}):
            cart = token_cart
            if cart.user_id != user.pk:
                cart.user = user
                cart.save(update_fields=["user", "updated_at"])
        elif create:
            next_token = token or generate_cart_token()
            if token_cart and token_cart.user_id not in {None, user.pk}:
                next_token = generate_cart_token()
            cart = Cart.objects.create(
                user=user,
                token=next_token,
            )
        else:
            cart = None

        if cart and token and cart.token != token:
            cart.token = token
            cart.save(update_fields=["token", "updated_at"])
        elif cart and not cart.token:
            cart.token = generate_cart_token()
            cart.save(update_fields=["token", "updated_at"])

        return cart

    if token_cart and token_cart.user_id is None:
        return token_cart

    if create:
        next_token = token or generate_cart_token()
        if token_cart and token_cart.user_id is not None:
            next_token = generate_cart_token()
        return Cart.objects.create(token=next_token)

    return None
