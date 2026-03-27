const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  addressName: {
    type: String,
    required: true,
    trim: true,
    examples: ["Home", "Office"],
  },
  fullName: {
    type: String,
    required: true,
    trim: true,
  },
  streetAddress: {
    type: String,
    required: true,
    trim: true,
  },
  city: {
    type: String,
    required: true,
    trim: true,
  },
  state: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
  },
  zipCode: {
    type: Number,
    required: true,
    trim: true,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  isDefault: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

addressSchema.pre("save", async function () {
  const addressCount = await this.constructor.countDocuments({
    userId: this.userId,
  });

  if (addressCount >= 3 && this.isNew) {
    throw new Error("Maximum of 3 addresses allowed per user.");
  }

  if (this.isDefault) {
    await this.constructor.updateMany(
      { userId: this.userId, _id: { $ne: this._id }, isDefault: true },
      { isDefault: false },
    );
  }

  this.updatedAt = Date.now();
});

module.exports = mongoose.model("Address", addressSchema);
