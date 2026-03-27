const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema(
  {
    firstName: {
      type: String,
      trim: true,
    },

    lastName: {
      type: String,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      default: null,
      trim: true,
    },

    profilePicture: {
      type: String,
    },

    gender: {
      type: String,
      enum: ["male", "female", "other", null],
      default: null,
    },

    birthYear: {
      type: Number,
      default: null,
      min: 1900,
      max: new Date().getFullYear(),
    },

    password_hash: {
      type: String,
      default: null,
    },

    googleId: {
      type: String,
      default: null,
    },

    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    userType: {
      type: String,
      enum: ["user", "admin", "moderator"],
      default: "user",
    },

    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },

    notificationPreferences: {
      orderUpdates: { type: Boolean, default: true },
      promotions: { type: Boolean, default: true },
      newArrivals: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);

// Static method to check if user can add more addresses
userSchema.statics.canAddAddress = async function (userId) {
  const Address = require("./address");
  const count = await Address.countDocuments({ userId });
  return count < 3;
};

module.exports = mongoose.model("User", userSchema);
