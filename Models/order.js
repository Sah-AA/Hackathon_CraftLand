const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  salePrice: { type: Number, default: null },
  image: { type: String, default: "" },
  color: { type: String, default: "" },
  size: { type: String, default: "" },
  count: { type: Number, required: true, min: 1 },
  // Custom dimensions (if user customized them on product page)
  customDimensions: {
    isCustomized: { type: Boolean, default: false },
    width: { type: Number, default: 0 },
    depth: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    unit: { type: String, enum: ["inches", "cm"], default: "inches" },
  },
  shippingCharge: { type: Number, default: 0 },
  lineTotal: { type: Number, required: true },
});

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderNumber: {
      type: String,
      unique: true,
    },
    items: [orderItemSchema],

    // Shipping address (snapshot at order time)
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      streetAddress: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: Number, required: true },
    },

    // Payment
    paymentMethod: {
      type: String,
      enum: ["cod", "online", "upi"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    // Pricing summary
    subtotal: { type: Number, required: true },
    shippingCharge: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },

    // Order status
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
    },

    // Notes
    orderNotes: { type: String, default: "" },

    // Timestamps
    confirmedAt: { type: Date, default: null },
    shippedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Auto-generate order number before saving (promise-based)
orderSchema.pre("save", function () {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = "CZ";
    const dateStr =
      date.getFullYear().toString().slice(-2) +
      String(date.getMonth() + 1).padStart(2, "0") +
      String(date.getDate()).padStart(2, "0");
    const random = Math.floor(1000 + Math.random() * 9000);
    this.orderNumber = `${prefix}${dateStr}${random}`;
  }
  // No next() needed - synchronous operations return implicitly
});

// Delete cached model to ensure schema changes take effect
delete mongoose.connection.models.Order;

module.exports = mongoose.model("Order", orderSchema);
