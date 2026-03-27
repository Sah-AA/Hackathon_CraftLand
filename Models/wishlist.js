const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const wishlistSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  products: [
    {
      productId: {
        type: Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      addedAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Middleware to update the updatedAt field
wishlistSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

// Static methods
wishlistSchema.statics.findByUserId = function (userId) {
  return this.findOne({ userId }).populate("products.productId");
};

wishlistSchema.statics.addProduct = async function (userId, productId) {
  let wishlist = await this.findOne({ userId });

  if (!wishlist) {
    wishlist = new this({
      userId,
      products: [{ productId }],
    });
  } else {
    if (!wishlist.products.some((item) => item.productId.toString() === productId.toString())) {
      wishlist.products.push({ productId });
    }
  }

  return wishlist.save();
};

wishlistSchema.statics.removeProduct = async function (userId, productId) {
  const wishlist = await this.findOne({ userId });

  if (wishlist) {
    wishlist.products = wishlist.products.filter(
      (item) => item.productId.toString() !== productId.toString()
    );
    return wishlist.save();
  }

  return null;
};

wishlistSchema.statics.clearWishlist = async function (userId) {
  return this.findOneAndUpdate(
    { userId },
    { $set: { products: [] } },
    { new: true }
  );
};

// Virtual to get product count
wishlistSchema.virtual("productCount").get(function () {
  return this.products.length;
});

const Wishlist = mongoose.model("Wishlist", wishlistSchema);

module.exports = Wishlist;