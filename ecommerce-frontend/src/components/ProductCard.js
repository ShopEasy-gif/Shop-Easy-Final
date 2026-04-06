import { Link } from "react-router-dom";
import Swal from "sweetalert2";

function ProductCard({
  product,
  cartItem,
  addToCart,
  increaseQty,
  decreaseQty,
}) {
  const isOutOfStock = product.stock <= 0;

  const handleAdd = async () => {
    const result = await addToCart(product);

    Swal.fire({
      icon: result.ok ? "success" : "warning",
      title: result.ok ? "Added to Cart" : "Unable to Add",
      text: result.ok ? product.name : result.message,
      showConfirmButton: false,
      timer: 1500,
      toast: true,
      position: "top-end",
    });
  };

  const handleIncrease = async () => {
    const result = await increaseQty(product.id, product.stock);

    Swal.fire({
      icon: result.ok ? "success" : "warning",
      title: result.ok ? "Added to Cart" : "Unable to Add",
      text: result.ok ? product.name : result.message,
      showConfirmButton: false,
      timer: 1500,
      toast: true,
      position: "top-end",
    });
  };

  return (
    <div className="product-card-shell">
      <div className="product-card-image-wrap">
        <img
          src={product.image}
          alt={product.name}
          className="product-card-image"
        />
      </div>

      <div className="product-card-body">
        <div className="product-card-copy">
          <h6 className="product-card-title">{product.name}</h6>
          <p className="product-card-price">${product.price}</p>
          <p className="product-card-status text-danger small mb-0">
            {isOutOfStock ? "Out of stock" : "\u00A0"}
          </p>
        </div>

        <div className="product-card-actions">
          {cartItem ? (
            <div className="product-qty-row">
              <button
                className="product-qty-btn product-qty-side"
                onClick={() => decreaseQty(product.id)}
              >
                -
              </button>
              <div className="product-qty-count">
                {cartItem.quantity}
              </div>
              <button
                className="product-qty-btn product-qty-side"
                onClick={handleIncrease}
              >
                +
              </button>
            </div>
          ) : (
            <button
              className="btn btn-dark product-card-primary-action"
              disabled={isOutOfStock}
              onClick={handleAdd}
            >
              {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
          )}

          <Link
            to={`/product/${product.id}`}
            className="btn btn-outline-dark product-card-secondary-action"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
