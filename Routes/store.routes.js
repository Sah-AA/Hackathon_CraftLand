const express = require("express");
const cartLimiter = require("../middleware/cartLimit.middleware");
const router = express.Router();
const productController = require("../Controllers/storeController/product.controller");
const { checkUser, requireAuth } = require("../middleware/auth.middleware");
const { About } = require("../Controllers/storeController/info.controller");
// Store routes
const {
  Cart,
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require("../Controllers/storeController/cart.controller");

const {
  getOrderDetailForm,
  getCheckoutData,
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getMyOrdersPage,
  getOrderConfirmation,
  getViewOrderDetails,
} = require("../Controllers/storeController/order.controller");

router.get("/", checkUser, productController.getHome);

// Product routes
router.get("/store", checkUser, productController.getProducts);
router.get("/api/products", productController.getProductList);
router.get("/api/products/:id", productController.getProductById);
router.get("/about", About);
router.get("/product-detail", productController.getProductDetail);
router.get("/full-image/:productId/:color", productController.getFullImageView);

// Cart routes
router.get("/your-cart-product", checkUser, cartLimiter, Cart);
router.get("/api/cart", requireAuth, cartLimiter, getCart);
router.post("/api/cart/add", requireAuth, cartLimiter, addToCart);
router.put("/api/cart/update", requireAuth, cartLimiter, updateCartItem);
router.delete(
  "/api/cart/remove/:itemId",
  requireAuth,
  cartLimiter,
  removeFromCart,
);
router.delete("/api/cart/clear", requireAuth, cartLimiter, clearCart);

// Order routes
router.get("/checkout", requireAuth, getOrderDetailForm);
router.get("/api/checkout", requireAuth, getCheckoutData);
router.post("/api/order/place", requireAuth, placeOrder);
router.get("/MyOrders", requireAuth, getMyOrdersPage);
router.get("/api/orders", requireAuth, getMyOrders);
router.get("/api/order/:orderId", requireAuth, getOrderById);
router.put("/api/order/:orderId/cancel", requireAuth, cancelOrder);
router.get("/order-confirmation/:orderId", requireAuth, getOrderConfirmation);
router.get("/order-details/:orderId", requireAuth, getViewOrderDetails);

module.exports = router;
