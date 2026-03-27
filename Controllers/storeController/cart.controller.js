const Cart = require("../../Models/cart");
const Product = require("../../Models/products.model");

// ─── HELPERS ───

// Populate cart items with full product details
async function populateCart(cart) {
  if (!cart) return null;
  return cart.populate(
    "items.product",
    "name price salePrice inStock images color shippingCharge dimensionsInInches size",
  );
}

// Build a summary object from a populated cart
function buildCartResponse(cart) {
  if (!cart || !cart.items.length) {
    return {
      items: [],
      totalItems: 0,
      subtotal: 0,
      shippingCharge: 0,
      tax: 0,
      total: 0,
    };
  }

  let subtotal = 0;
  let totalItems = 0;
  let totalShipping = 0;

  const items = cart.items
    .filter((item) => item.product) // skip items whose product was deleted
    .map((item) => {
      const p = item.product;
      const price = p.salePrice || p.price;
      const lineTotal = price * item.count;
      subtotal += lineTotal;
      totalItems += item.count;
      totalShipping += p.shippingCharge || 0;

      // pick image for the chosen color
      const imgObj =
        p.images.find(
          (i) => i.color.toLowerCase() === item.color.toLowerCase() && i.isMain,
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

  return {
    items,
    totalItems,
    subtotal,
    shippingCharge: shipping,
    tax,
    total,
  };
}

// ─── CONTROLLERS ───

// Render cart page
const getCartPage = async (req, res) => {
  try {
    res.render("store/AddToCart", {
      title: "Your Cart",
      currentPage: "cart",
      isLoggedIn: !!req.user,
      user: req.user || null,
    });
  } catch (error) {
    console.error("Error rendering cart page:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/cart — return cart with computed totals
const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) {
      cart = await Cart.create({ userId: req.user.id, items: [] });
    }
    await populateCart(cart);
    const data = buildCartResponse(cart);
    res.json({ success: true, cart: data });
  } catch (error) {
    console.error("Error fetching cart:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// POST /api/cart/add
const addToCart = async (req, res) => {
  try {
    const { productId, color, size, dimension, count } = req.body;
    const qty = parseInt(count) || 1;

    if (!productId) {
      return res.status(400).json({ message: "productId is required" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    if (product.inStock < qty) {
      return res.status(400).json({ message: "Insufficient stock" });
    }

    let cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) {
      cart = new Cart({ userId: req.user.id, items: [] });
    }

    // check for duplicate (same product + color + size)
    const idx = cart.items.findIndex(
      (i) =>
        i.product.toString() === productId &&
        i.color.toLowerCase() ===
          (color || product.color || "").toLowerCase() &&
        i.size === (size || "Standard"),
    );

    if (idx > -1) {
      const newQty = cart.items[idx].count + qty;
      if (product.inStock < newQty) {
        return res
          .status(400)
          .json({ message: `Only ${product.inStock} units available` });
      }
      cart.items[idx].count = newQty;
    } else {
      cart.items.push({
        product: productId,
        count: qty,
        color: color || product.color || "",
        size: size || "Standard",
        dimension: dimension || "",
      });
    }

    await cart.save();
    await populateCart(cart);
    const data = buildCartResponse(cart);
    res.json({ success: true, message: "Item added to cart", cart: data });
  } catch (error) {
    console.error("Error adding to cart:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// PUT /api/cart/update   body: { itemId, count }
const updateCartItem = async (req, res) => {
  try {
    const { itemId, count } = req.body;
    const qty = parseInt(count);
    if (!itemId || !qty || qty < 1) {
      return res.status(400).json({ message: "Invalid input" });
    }

    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });

    const product = await Product.findById(item.product);
    if (!product) return res.status(404).json({ message: "Product removed" });

    if (product.inStock < qty) {
      return res
        .status(400)
        .json({ message: `Only ${product.inStock} units available` });
    }

    item.count = qty;
    await cart.save();
    await populateCart(cart);
    const data = buildCartResponse(cart);
    res.json({ success: true, message: "Cart updated", cart: data });
  } catch (error) {
    console.error("Error updating cart:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/cart/remove/:itemId
const removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.items = cart.items.filter((i) => i._id.toString() !== itemId);
    await cart.save();
    await populateCart(cart);
    const data = buildCartResponse(cart);
    res.json({ success: true, message: "Item removed", cart: data });
  } catch (error) {
    console.error("Error removing from cart:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// DELETE /api/cart/clear
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.items = [];
    await cart.save();

    res.json({
      success: true,
      message: "Cart cleared",
      cart: buildCartResponse(cart),
    });
  } catch (error) {
    console.error("Error clearing cart:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  Cart: getCartPage,
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};
