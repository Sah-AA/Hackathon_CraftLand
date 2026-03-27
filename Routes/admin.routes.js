const express = require("express");
const router = express.Router();
const DashboardController = require("../Controllers/adminController/dashboard.controller");
const {
  UserManagementController,
  getAllUsers,
  clearUserCache,
  getCacheInfo,
  toggleUserStatus,
} = require("../Controllers/adminController/userManagement.controller");

const {
  AddProduct,
  createProduct,
  getProductManagement,
  getProducts,
  deleteProduct,
  getProductDetailsPage,
  getProductById,
} = require("../Controllers/adminController/productManagement.controller");

const {
  getOrderManagementPage,
  getOrderDetailsPage,
  getAllOrders,
  getAdminOrderById,
  updateOrderStatus,
} = require("../Controllers/adminController/orderManagement.controller");

const { requireAuth, Authorization } = require("../middleware/auth.middleware");
const {
  uploadToAzure,
  uploadMultipleToAzure,
} = require("../middleware/azure.middleware");
const upload = require("../middleware/upload.middleware");

const {
  AddCategory,
  getCategories,
  createCategory,
  deleteCategory,
} = require("../Controllers/adminController/category.Management.controller");

// Admin Dashboard
router.get("/dashboard", DashboardController);
router.get("/user-management", UserManagementController);
router.get("/api/users", requireAuth, getAllUsers);

// User management actions
router.patch("/api/users/:userId/toggle-status", toggleUserStatus);

// Cache management routes
router.delete("/api/cache/users", clearUserCache);
router.get("/api/cache/users/info", getCacheInfo);

// Product management routes
router.get("/add-product", AddProduct);
router.get("/add-category", AddCategory);

// Category API routes
router.get("/api/categories", getCategories);
router.post(
  "/api/categories",
  upload.single("image"),
  uploadToAzure("category-images", true),
  createCategory,
);
router.delete("/api/categories/:id", deleteCategory);

// Product API routes
router.get("/api/products", getProducts);
router.get("/api/products/:id", getProductById);
router.delete("/api/products/:id", deleteProduct);
router.post(
  "/api/products",
  upload.array("images", 10),
  uploadMultipleToAzure("product-images", true),
  createProduct,
);

// Product management pages
router.get("/product-management", getProductManagement);
router.get("/product-details/:productId", getProductDetailsPage);

// Order management pages
router.get("/order-management", getOrderManagementPage);
router.get("/order-details/:orderId", getOrderDetailsPage);

// Order API routes
router.get("/api/orders", getAllOrders);
router.get("/api/orders/:orderId", getAdminOrderById);
router.put("/api/orders/:orderId/status", updateOrderStatus);

module.exports = router;
