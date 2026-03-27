const Order = require("../../Models/order");
const User = require("../../Models/user");
const { sendOrderStatusEmail } = require("../../Service/Email.service");

// ─── RENDER ORDER MANAGEMENT PAGE ───
const getOrderManagementPage = (req, res) => {
  res.render("Admin/OrderManagement", {
    title: "Order Management",
    currentPage: "order-management",
    subtitle: "View and manage all customer orders",
  });
};

// ─── RENDER ORDER DETAILS PAGE ───
const getOrderDetailsPage = (req, res) => {
  res.render("Admin/OrderDetails", {
    title: "Order Details",
    currentPage: "order-management",
    subtitle: "View complete order information",
    orderId: req.params.orderId,
  });
};

// ─── GET ALL ORDERS (Admin API) ───
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("userId", "firstName lastName email phone")
      .sort({ createdAt: -1 });

    // Compute stats
    const stats = {
      total: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      confirmed: orders.filter((o) => o.status === "confirmed").length,
      processing: orders.filter((o) => o.status === "processing").length,
      shipped: orders.filter((o) => o.status === "shipped").length,
      delivered: orders.filter((o) => o.status === "delivered").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      returned: orders.filter((o) => o.status === "returned").length,
      totalRevenue: orders
        .filter((o) => !["cancelled", "returned"].includes(o.status))
        .reduce((sum, o) => sum + o.total, 0),
    };

    res.json({ success: true, orders, stats });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ success: false, message: "Failed to fetch orders" });
  }
};

// ─── GET SINGLE ORDER BY ID (Admin API) ───
const getAdminOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate(
        "userId",
        "firstName lastName email phone profilePicture createdAt",
      )
      .populate("items.product", "name images category brand");

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, order });
  } catch (error) {
    console.error("Error fetching order:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch order details" });
  }
};

// ─── UPDATE ORDER STATUS (Admin API) ───
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned",
    ];

    if (!validStatuses.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });
    }

    const order = await Order.findById(req.params.orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    order.status = status;

    // Set timestamps based on status
    const now = new Date();
    if (status === "confirmed" && !order.confirmedAt) order.confirmedAt = now;
    if (status === "shipped" && !order.shippedAt) order.shippedAt = now;
    if (status === "delivered" && !order.deliveredAt) order.deliveredAt = now;
    if (status === "cancelled" && !order.cancelledAt) order.cancelledAt = now;

    await order.save();

    // Send status update email to customer (non-blocking)
    const customer = await User.findById(order.userId).lean();
    if (customer && customer.email) {
      sendOrderStatusEmail(order, customer, status).catch((err) =>
        console.error("Order status email failed:", err.message),
      );
    }

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      order,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to update order status" });
  }
};

module.exports = {
  getOrderManagementPage,
  getOrderDetailsPage,
  getAllOrders,
  getAdminOrderById,
  updateOrderStatus,
};
