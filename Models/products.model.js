const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  detailedDescription: {
    type: String,
    trim: true,
    default: "",
  },
  keyFeatures: {
    type: [String],
    default: [],
  },
  perfectFor: {
    type: [String],
    default: [],
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  salePrice: {
    type: Number,
    min: 0,
    default: null,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
  },
  subcategory: {
    type: String,
    trim: true,
  },
  brand: {
    type: String,
    trim: true,
    default: "",
  },
  color: {
    type: String,
    required: true,
  },
  material: {
    type: String,
    required: true,
  },
  primaryMaterial: {
    type: String,
    trim: true,
    default: "",
  },
  dimensionsInInches: {
    width: { type: Number, min: 0, default: 0 },
    depth: { type: Number, min: 0, default: 0 },
    height: { type: Number, min: 0, default: 0 },
  },
  weight: {
    type: Number,
    min: 0,
    default: 0,
  },
  roomType: {
    type: String,
    trim: true,
    default: "",
  },
  seatingHeight: {
    type: Number,
    min: 0,
    default: 0,
  },
  mattressThickness: {
    type: Number,
    min: 0,
    default: 0,
  },
  size: {
    type: String,
    trim: true,
    default: "",
  },
  images: {
    type: [
      {
        image: { type: String, required: true },
        color: { type: String, required: true },
        isMain: { type: Boolean, default: false },
      },
    ],
    default: [],
  },
  rating: {
    type: Number,
    default: 4.5,
    min: 0,
    max: 5,
  },
  inStock: {
    type: Number,
    required: true,
    min: 0,
  },
  isNewArrival: {
    type: Boolean,
    default: false,
  },
  isPopular: {
    type: Boolean,
    default: false,
  },
  isSale: {
    type: Boolean,
    default: false,
  },
  warranty: {
    type: String,
    default: "2-year manufacturer warranty",
  },
  shippingCharge: {
    type: Number,
    min: 0,
    default: 0,
  },
  returnPolicy: {
    returnable: { type: Boolean, default: true },
    returnDays: { type: Number, default: 30 },
  },
  careInstructions: {
    type: String,
    default: "",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});
module.exports =
  mongoose.models.Product || mongoose.model("Product", productSchema);
