const Order = require("../../Models/order");
const Cart = require("../../Models/cart");
const Product = require("../../Models/products.model");
const Address = require("../../Models/address");
const User = require("../../Models/user");
const {
  sendOrderConfirmationEmail,
  sendOrderCancellationEmail,
} = require("../../Service/Email.service");

// ─── RENDER ORDER DETAIL FORM (checkout page) ───
const getOrderDetailForm = async (req, res) => {
  try {
    const addresses = await Address.find({ userId: req.user.id }).sort({
      isDefault: -1,
      updatedAt: -1,
    });

    res.render("store/orderDetailForm", {
      title: "Checkout",
      currentPage: "checkout",
      isLoggedIn: true,
      user: req.user,
      addresses,
    });
  } catch (error) {
    console.error("Error rendering order form:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET CHECKOUT DATA (API: cart + addresses) ───
const getCheckoutData = async (req, res) => {
  try {
    let cart = await Cart.findOne({ userId: req.user.id });
    if (!cart || !cart.items.length) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    await cart.populate(
      "items.product",
      "name price salePrice inStock images color shippingCharge dimensionsInInches size",
    );

    // Build cart summary
    let subtotal = 0;
    let totalItems = 0;
    let totalShipping = 0;

    const items = cart.items
      .filter((item) => item.product)
      .map((item) => {
        const p = item.product;
        const price = p.salePrice || p.price;
        const lineTotal = price * item.count;
        subtotal += lineTotal;
        totalItems += item.count;
        totalShipping += p.shippingCharge || 0;

        const imgObj =
          p.images.find(
            (i) =>
              i.color.toLowerCase() === item.color.toLowerCase() && i.isMain,
          ) ||
          p.images.find(
            (i) => i.color.toLowerCase() === item.color.toLowerCase(),
          ) ||
          p.images[0];

        return {
          _id: item._id,
          product: p._id,
          name: p.name,
          price: p.price,
          salePrice: p.salePrice,
          image: imgObj ? imgObj.image : "",
          color: item.color,
          size: item.size,
          dimension: item.dimension,
          count: item.count,
          lineTotal,
          inStock: p.inStock,
          shippingCharge: p.shippingCharge || 0,
        };
      });

    const shipping = subtotal >= 10000 ? 0 : totalShipping;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + shipping + tax;

    const addresses = await Address.find({ userId: req.user.id }).sort({
      isDefault: -1,
      updatedAt: -1,
    });

    res.json({
      success: true,
      cart: {
        items,
        totalItems,
        subtotal,
        shippingCharge: shipping,
        tax,
        total,
      },
      addresses,
    });
  } catch (error) {
    console.error("Error getting checkout data:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── PLACE ORDER (API) ───
const placeOrder = async (req, res) => {
  try {
    const { shippingAddress, paymentMethod, orderNotes, customDimensions } =
      req.body;

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.streetAddress ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.zipCode
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address required",
      });
    }

    // Fetch cart
    let cart = await Cart.findOne({ userId: req.user.id });
    if (!cart || !cart.items.length) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    await cart.populate(
      "items.product",
      "name price salePrice inStock images color shippingCharge dimensionsInInches size",
    );

    // Build order items
    let subtotal = 0;
    let totalShipping = 0;
    const orderItems = [];

    for (const item of cart.items) {
      const p = item.product;
      if (!p) continue;

      if (p.inStock < item.count) {
        return res.status(400).json({
          success: false,
          message: `${p.name} has only ${p.inStock} items in stock`,
        });
      }

      const price = p.salePrice || p.price;
      const lineTotal = price * item.count;
      subtotal += lineTotal;
      totalShipping += p.shippingCharge || 0;

      const imgObj =
        p.images.find(
          (i) => i.color.toLowerCase() === item.color.toLowerCase() && i.isMain,
        ) ||
        p.images.find(
          (i) => i.color.toLowerCase() === item.color.toLowerCase(),
        ) ||
        p.images[0];

      // Check if user provided custom dimensions for this item
      // First check cart's stored dimension, then fallback to request body customDimensions
      const cartDim =
        item.dimension &&
        typeof item.dimension === "object" &&
        item.dimension.isCustomized
          ? item.dimension
          : null;
      const customDim =
        cartDim ||
        (customDimensions
          ? customDimensions[item.product._id.toString()] ||
            customDimensions[item._id.toString()]
          : null);

      orderItems.push({
        product: p._id,
        name: p.name,
        price: p.price,
        salePrice: p.salePrice,
        image: imgObj ? imgObj.image : "",
        color: item.color,
        size: item.size,
        count: item.count,
        customDimensions: customDim
          ? {
              isCustomized: true,
              width: customDim.width || 0,
              depth: customDim.depth || 0,
              height: customDim.height || 0,
              unit: customDim.unit || "inches",
            }
          : {
              isCustomized: false,
              width: p.dimensionsInInches?.width || 0,
              depth: p.dimensionsInInches?.depth || 0,
              height: p.dimensionsInInches?.height || 0,
              unit: "inches",
            },
        shippingCharge: p.shippingCharge || 0,
        lineTotal,
      });
    }

    const shipping = subtotal >= 10000 ? 0 : totalShipping;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + shipping + tax;

    // Create order
    const order = new Order({
      userId: req.user.id,
      items: orderItems,
      shippingAddress,
      paymentMethod: paymentMethod || "cod",
      paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
      subtotal,
      shippingCharge: shipping,
      tax,
      total,
      orderNotes: orderNotes || "",
      status: "confirmed",
      confirmedAt: new Date(),
    });

    await order.save();

    // Reduce stock
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { inStock: -item.count },
      });
    }

    // Clear cart
    cart.items = [];
    await cart.save();

    // Send order confirmation email (non-blocking)
    const user = await User.findById(req.user.id).lean();
    if (user && user.email) {
      sendOrderConfirmationEmail(order, user).catch((err) =>
        console.error("Order confirmation email failed:", err.message),
      );
    }

    res.json({
      success: true,
      message: "Order placed successfully",
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
      },
    });
  } catch (error) {
    console.error("Error placing order:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ─── GET USER ORDERS ───
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, orders });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET ORDER BY ID ───
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.orderId,
      userId: req.user.id,
    }).lean();

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, order });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── CANCEL ORDER ───
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.orderId,
      userId: req.user.id,
    });

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (["shipped", "delivered", "cancelled"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.status}`,
      });
    }

    order.status = "cancelled";
    order.cancelledAt = new Date();
    await order.save();

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { inStock: item.count },
      });
    }

    // Send cancellation email (non-blocking)
    const user = await User.findById(req.user.id).lean();
    if (user && user.email) {
      sendOrderCancellationEmail(order, user).catch((err) =>
        console.error("Order cancellation email failed:", err.message),
      );
    }

    res.json({ success: true, message: "Order cancelled", order });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── RENDER MY ORDERS PAGE ───
const getMyOrdersPage = async (req, res) => {
  try {
    res.render("store/account", {
      title: "My Orders",
      currentPage: "orders",
      isLoggedIn: true,
      user: req.user,
      section: "orders",
      orderId: "",
    });
  } catch (error) {
    console.error("Error rendering orders page:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── RENDER ORDER CONFIRMATION PAGE ───
const getOrderConfirmation = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.orderId,
      userId: req.user.id,
    }).lean();

    if (!order) {
      return res.redirect("/MyOrders");
    }

    // Transform order data to match template expectations
    const [firstName, ...lastNameParts] = (
      order.shippingAddress?.fullName || ""
    ).split(" ");
    const lastName = lastNameParts.join(" ") || "";

    // Calculate estimated delivery date (7-10 business days from order)
    const orderDate = new Date(order.createdAt);
    const deliveryDate = new Date(orderDate);
    deliveryDate.setDate(deliveryDate.getDate() + 10);

    // Transform items to include quantity field for template
    const transformedItems = (order.items || []).map((item) => ({
      ...item,
      quantity: item.count || 1,
      total:
        item.lineTotal || (item.salePrice || item.price) * (item.count || 1),
    }));

    const transformedOrder = {
      ...order,
      items: transformedItems,
      totalItems: transformedItems.reduce(
        (sum, item) => sum + (item.count || 1),
        0,
      ),
      orderDate: orderDate.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      customer: {
        firstName: firstName || "",
        lastName: lastName,
        phone: order.shippingAddress?.phone || "",
      },
      shipping: {
        address: order.shippingAddress?.streetAddress || "",
        address2: null,
        city: order.shippingAddress?.city || "",
        state: order.shippingAddress?.state || "",
        zip: order.shippingAddress?.zipCode || "",
        method: "standard",
      },
      billing: {
        sameAsShipping: true,
      },
      payment: {
        method: order.paymentMethod || "cod",
      },
    };

    res.render("store/orderConfirmation", {
      title: "Order Confirmed",
      currentPage: "order-confirmation",
      isLoggedIn: true,
      user: req.user,
      order: transformedOrder,
      deliveryDate: deliveryDate.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    });
  } catch (error) {
    console.error("Error rendering confirmation:", error);
    res.redirect("/MyOrders");
  }
};

// ─── RENDER VIEW ORDER DETAILS PAGE ───
const getViewOrderDetails = async (req, res) => {
  try {
    res.render("store/account", {
      title: "Order Details",
      currentPage: "order-details",
      isLoggedIn: true,
      user: req.user,
      section: "order-details",
      orderId: req.params.orderId,
    });
  } catch (error) {
    console.error("Error rendering order details:", error);
    res.redirect("/MyOrders");
  }
};

module.exports = {
  getOrderDetailForm,
  getCheckoutData,
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getMyOrdersPage,
  getOrderConfirmation,
  getViewOrderDetails,
};
