import { useState, useEffect, useCallback } from "react";
import Navbar from "./components/Navbar";
import AppRoutes from "./routes/AppRoutes";
import { api, getAuthHeaders, getCartHeaders, setCartToken } from "./api";

function App() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal: "0.00",
    tax: "0.00",
    deliveryFee: "0.00",
    discount: "0.00",
    total: "0.00",
  });

  const applyCartResponse = useCallback((data) => {
    if (data?.cartToken) {
      setCartToken(data.cartToken);
    }

    setCart({
      items: Array.isArray(data?.items) ? data.items : [],
      itemCount: data?.itemCount ?? 0,
      subtotal: data?.subtotal ?? "0.00",
      tax: data?.tax ?? "0.00",
      deliveryFee: data?.deliveryFee ?? "0.00",
      discount: data?.discount ?? "0.00",
      total: data?.total ?? "0.00",
    });
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const response = await api.get("/cart/", {
        headers: getCartHeaders(),
      });
      applyCartResponse(response.data);
    } catch (error) {
      console.error("Unable to load cart:", error);
    }
  }, [applyCartResponse]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        localStorage.removeItem("user");
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/profile/", {
          headers: getAuthHeaders(),
        });

        localStorage.setItem("user", JSON.stringify(response.data));
        setUser(response.data);
      } catch (error) {
        console.error("Unable to load profile:", error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  useEffect(() => {
    refreshCart();
  }, [user, refreshCart]);

  useEffect(() => {
    const handleUserProfileUpdated = (event) => {
      if (event.detail) {
        setUser(event.detail);
      }
    };

    window.addEventListener("user-profile-updated", handleUserProfileUpdated);

    return () => {
      window.removeEventListener(
        "user-profile-updated",
        handleUserProfileUpdated,
      );
    };
  }, []);

  const getApiErrorMessage = (error, fallbackMessage) => {
    const payload = error?.response?.data;
    const details = payload?.details ?? payload;

    if (typeof details?.detail === "string" && details.detail.trim()) {
      return details.detail;
    }

    if (Array.isArray(details?.items) && details.items.length > 0) {
      return String(details.items[0]);
    }

    if (details && typeof details === "object") {
      const firstValue = Object.values(details)[0];
      if (Array.isArray(firstValue) && firstValue.length > 0) {
        return String(firstValue[0]);
      }
      if (typeof firstValue === "string" && firstValue.trim()) {
        return firstValue;
      }
    }

    if (typeof payload === "string" && payload.trim()) {
      return payload;
    }

    return fallbackMessage;
  };

  // 🛒 ADD TO CART
  const addToCart = async (product) => {
    try {
      const response = await api.post(
        "/cart/items/",
        {
          product: product.id,
          quantity: 1,
        },
        {
          headers: {
            "Content-Type": "application/json",
            ...getCartHeaders(),
          },
        },
      );

      applyCartResponse(response.data);
      return {
        ok: true,
        message: `${product.name} added to cart.`,
      };
    } catch (error) {
      console.error("Unable to add to cart:", error);
      return {
        ok: false,
        message: getApiErrorMessage(
          error,
          "Unable to add this product right now. Please try again.",
        ),
      };
    }
  };

  const increaseQty = async (id, maxStock = null) => {
    const targetItem = cart.items.find((item) => item.id === id);
    const allowedStock = maxStock ?? targetItem?.stock ?? 0;

    if (!targetItem || targetItem.quantity >= allowedStock) {
      return {
        ok: false,
        message: "You cannot add more of this product.",
      };
    }

    try {
      const response = await api.patch(
        `/cart/items/${targetItem.cartItemId}/`,
        {
          quantity: targetItem.quantity + 1,
        },
        {
          headers: {
            "Content-Type": "application/json",
            ...getCartHeaders(),
          },
        },
      );

      applyCartResponse(response.data);
      return {
        ok: true,
        message: `${targetItem.name} quantity updated.`,
      };
    } catch (error) {
      console.error("Unable to increase cart quantity:", error);
      return {
        ok: false,
        message: getApiErrorMessage(
          error,
          "Unable to update cart right now. Please try again.",
        ),
      };
    }
  };

  const decreaseQty = async (id) => {
    const targetItem = cart.items.find((item) => item.id === id);

    if (!targetItem) {
      return;
    }

    try {
      const response =
        targetItem.quantity <= 1
          ? await api.delete(`/cart/items/${targetItem.cartItemId}/`, {
              headers: getCartHeaders(),
            })
          : await api.patch(
              `/cart/items/${targetItem.cartItemId}/`,
              {
                quantity: targetItem.quantity - 1,
              },
              {
                headers: {
                  "Content-Type": "application/json",
                  ...getCartHeaders(),
                },
              },
            );

      applyCartResponse(response.data);
    } catch (error) {
      console.error("Unable to decrease cart quantity:", error);
    }
  };

  const removeItem = async (id) => {
    const targetItem = cart.items.find((item) => item.id === id);

    if (!targetItem) {
      return;
    }

    try {
      const response = await api.delete(`/cart/items/${targetItem.cartItemId}/`, {
        headers: getCartHeaders(),
      });
      applyCartResponse(response.data);
    } catch (error) {
      console.error("Unable to remove cart item:", error);
    }
  };

  const clearCart = async () => {
    try {
      const response = await api.delete("/cart/", {
        headers: getCartHeaders(),
      });

      if (response.data) {
        applyCartResponse(response.data);
      } else {
        applyCartResponse({});
      }
    } catch (error) {
      console.error("Unable to clear cart:", error);
    }
  };

  return (
    <div className="App">
      <Navbar
        setSearch={setSearch}
        setCategory={setCategory}
        cart={cart.items}
        user={user}
        setUser={setUser}
        setCart={applyCartResponse}
      />

      <div className="app-container">
        <AppRoutes
          search={search}
          category={category}
          cart={cart.items}
          cartSummary={cart}
          refreshCart={refreshCart}
          addToCart={addToCart}
          setCart={applyCartResponse}
          clearCart={clearCart}
          increaseQty={increaseQty}
          decreaseQty={decreaseQty}
          removeItem={removeItem}
          user={user}
          setUser={setUser}
          loading={loading}
        />
      </div>
    </div>
  );
}

export default App;
