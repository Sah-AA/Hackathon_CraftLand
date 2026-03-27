const bcrypt = require("bcrypt");
const { validationResult } = require("express-validator");
const User = require("../../Models/user");
const Address = require("../../Models/address");

// GET /profile - Render unified account page (profile section)
const getProfile = async (req, res, next) => {
  try {
    res.render("store/account", {
      title: "My Profile",
      currentPage: "profile",
      isLoggedIn: true,
      user: req.user,
      section: "profile",
      orderId: "",
    });
  } catch (err) {
    console.error("Error rendering profile:", err);
    res.status(500).render("error", {
      message: "An error occurred while fetching the profile",
      isLoggedIn: req.user ? true : false,
      currentPage: "error",
      product: "",
    });
  }
};

// GET /api/profile - Return profile data as JSON
const getProfileApi = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const addresses = await Address.find({ userId: req.user.id }).sort({
      isDefault: -1,
      updatedAt: -1,
    });

    res.json({
      success: true,
      user: {
        first_name: user.firstName,
        last_name: user.lastName,
        email: user.email,
        phone: user.phone || "N/A",
        profile_picture: user.profilePicture,
        created_at: user.createdAt,
        birth_year: user.birthYear || "",
        gender: user.gender || "",
        auth_provider: user.authProvider || "email",
      },
      addresses,
    });
  } catch (err) {
    console.error("Error fetching profile API:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /profile-edit - Render edit profile page
const getEditProfile = async (req, res, next) => {
  if (!req.user) {
    console.log("Please login first");
    return res.redirect("/login");
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).render("error", {
        message: "User not found",
        isLoggedIn: false,
        currentPage: "error",
        product: "",
      });
    }

    res.render("store/profile-edit", {
      user: {
        user_id: user._id,
        first_name: user.firstName,
        last_name: user.lastName,
        email: user.email,
        phone: user.phone || "",
        profile_picture: user.profilePicture,
        birth_year: user.birthYear || "",
        gender: user.gender || "",
        notification_preferences: user.notificationPreferences,
      },
      isLoggedIn: true,
      product: "",
      currentPage: "edit-Profile",
    });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res.status(500).render("error", {
      message: "An error occurred while fetching the profile",
      isLoggedIn: req.user ? true : false,
      currentPage: "error",
      product: "",
    });
  }
};

const postEditProfile = async (req, res, next) => {
  console.log("Request Body:", req.body);
  console.log("Request File:", req.file);

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const { user_id, fname, lname, email, phone, birthYear, gender } = req.body;

    // Verify the user_id matches the authenticated user
    if (!user_id || user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: User ID mismatch",
      });
    }

    const updateData = {
      firstName: fname || "",
      lastName: lname || "",
      email: email || "",
      phone: phone || null,
      birthYear: birthYear ? parseInt(birthYear) : null,
      gender: gender || null,
    };

    // Handle profile picture upload
    if (req.file) {
      updateData.profilePicture = `/Uploads/${req.file.filename}`;
    }

    const updatedUser = await User.findByIdAndUpdate(user_id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
      },
    });
  } catch (err) {
    console.error("Error updating profile:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// POST /change-password - Handle password change
const postChangePassword = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - Please login first",
    });
  }

  const { currentPassword, newPassword, confirmPassword } = req.body;

  // Validation
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "New password and confirmation do not match",
    });
  }

  // Password strength validation
  const passwordRegex = /^(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({
      success: false,
      message:
        "Password must be at least 8 characters long with a number and a special character",
    });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if user signed in with Google (no password)
    if (user.authProvider === "google" && !user.password_hash) {
      return res.status(400).json({
        success: false,
        message: "Cannot change password for Google sign-in accounts",
      });
    }

    // Verify current password
    const passwordMatch = await bcrypt.compare(
      currentPassword,
      user.password_hash,
    );
    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password_hash = hashedPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// POST /notification-preferences - Handle notification preferences
const postNotificationPreferences = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const { orderUpdates, promotions, newArrivals } = req.body;

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.notificationPreferences = {
      orderUpdates: orderUpdates === "on" || orderUpdates === true,
      promotions: promotions === "on" || promotions === true,
      newArrivals: newArrivals === "on" || newArrivals === true,
    };
    await user.save();

    res.status(200).json({
      success: true,
      message: "Notification preferences updated successfully",
    });
  } catch (err) {
    console.error("Error updating notification preferences:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GET /address/:id - Get a single address
const getAddressById = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    const address = await Address.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!address) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }

    res.status(200).json(address);
  } catch (err) {
    console.error("Error fetching address:", err);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch address" });
  }
};

// POST /address - Add new address
const addAddress = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const canAdd = await User.canAddAddress(req.user.id);
    if (!canAdd) {
      return res.status(400).json({
        success: false,
        message: "Maximum of 3 addresses allowed per user.",
      });
    }

    const {
      addressName,
      fullName,
      streetAddress,
      city,
      state,
      zip,
      phone,
      defaultAddress,
    } = req.body;

    // If this is set as default, unset other defaults
    if (defaultAddress === "on" || defaultAddress === true) {
      await Address.updateMany({ userId: req.user.id }, { isDefault: false });
    }

    const address = new Address({
      userId: req.user.id,
      addressName,
      fullName,
      streetAddress,
      city,
      state: state.toUpperCase(),
      zipCode: zip,
      phone,
      isDefault: defaultAddress === "on" || defaultAddress === true,
    });

    await address.save();
    res.status(200).json({
      success: true,
      message: "Address added successfully",
      address: address,
    });
  } catch (err) {
    console.error("Error adding address:", err);
    res.status(400).json({
      success: false,
      message: err.message || "Failed to add address",
    });
  }
};

// PUT /address/:id - Update an address
const updateAddress = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }

    const {
      addressName,
      fullName,
      streetAddress,
      city,
      state,
      zip,
      phone,
      defaultAddress,
    } = req.body;
    const addressId = req.params.id;

    // If this is set as default, unset other defaults first
    if (defaultAddress === "on" || defaultAddress === true) {
      await Address.updateMany(
        { userId: req.user.id, _id: { $ne: addressId } },
        { isDefault: false },
      );
    }

    const updateData = {
      addressName,
      fullName,
      streetAddress,
      city,
      state: state.toUpperCase(),
      zipCode: zip,
      phone,
      isDefault: defaultAddress === "on" || defaultAddress === true,
    };

    const address = await Address.findOneAndUpdate(
      { _id: addressId, userId: req.user.id },
      updateData,
      { new: true, runValidators: true },
    );

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found or not authorized",
      });
    }

    res.status(200).json({
      success: true,
      message: "Address updated successfully",
      address: address,
    });
  } catch (err) {
    console.error("Error updating address:", err);
    res.status(400).json({
      success: false,
      message: err.message || "Failed to update address",
    });
  }
};

// DELETE /address/:id - Delete an address
const deleteAddress = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  try {
    const addressId = req.params.id;
    const address = await Address.findOneAndDelete({
      _id: addressId,
      userId: req.user.id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found or not authorized",
      });
    }

    res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (err) {
    console.error("Error deleting address:", err);
    res.status(400).json({
      success: false,
      message: err.message || "Failed to delete address",
    });
  }
};

module.exports = {
  getProfile,
  getProfileApi,
  getEditProfile,
  postEditProfile,
  postChangePassword,
  postNotificationPreferences,
  getAddressById,
  addAddress,
  updateAddress,
  deleteAddress,
};
