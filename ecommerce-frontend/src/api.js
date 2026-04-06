import axios from "axios";

export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000/api";
const CART_TOKEN_KEY = "cartToken";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

export const getAuthHeaders = () => {
  const token = localStorage.getItem("token");

  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
};

export const getCartToken = () => localStorage.getItem(CART_TOKEN_KEY) || "";

export const setCartToken = (token) => {
  if (token) {
    localStorage.setItem(CART_TOKEN_KEY, token);
  }
};

export const getCartHeaders = () => {
  const cartToken = getCartToken();

  return {
    ...getAuthHeaders(),
    ...(cartToken ? { "X-Cart-Token": cartToken } : {}),
  };
};
