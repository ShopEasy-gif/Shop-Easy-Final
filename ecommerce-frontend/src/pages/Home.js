import { useState, useEffect } from "react";
import ProductCard from "../components/ProductCard";
import { api } from "../api";

function Home({ search, category, cart, addToCart, increaseQty, decreaseQty }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);

      try {
        const params = {};

        if (search.trim()) {
          params.search = search.trim();
        }

        if (category.trim()) {
          params.category = category.trim().toLowerCase();
        }

        const { data } = await api.get("/products/", { params });
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching products:", err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [search, category]);

  return (
    <div className="home-container">
      <div className="hero-section text-center">
        <h1 className="hero-title">Discover Products</h1>
        <p className="hero-subtitle">
          Find the best deals on your favorite items
        </p>
      </div>

      <div className="custom-container">
        <div className="product-grid">
          {loading ? (
            <div className="w-100 text-center mt-5">
              <h4 className="text-muted">Loading products...</h4>
            </div>
          ) : products.length > 0 ? (
            products.map((product) => (
              <div className="product-grid-item" key={product.id}>
                <ProductCard
                  product={product}
                  cartItem={cart.find((item) => item.id === product.id)}
                  addToCart={addToCart}
                  increaseQty={increaseQty}
                  decreaseQty={decreaseQty}
                />
              </div>
            ))
          ) : (
            <div className="w-100 text-center mt-5">
              <h4 className="text-muted">No products found</h4>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Home;
