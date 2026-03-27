const Users = require("../../Models/user");
const UserCache = require("../cache/users.cache");
const UserManagementController = (req, res) => {
  res.render("admin/UserManagement", {
    title: "User Management",
    subtitle: "Manage all registered users",
    currentPage: "user-management",
  });
};

const getAllUsers = async (req, res) => {
  try {
    // Try to get data from cache first
    const cachedUsers = UserCache.get();
    if (cachedUsers) {
      console.log("Serving users from cache");
      console.log(`Found ${cachedUsers.length} users in cache`);
      return res.status(200).json(cachedUsers);
    }

    // Fetch from database if not in cache
    console.log("Fetching users from database");
    const users = await Users.find({})
      .select("firstName lastName email phone authProvider status createdAt")
      .lean();

    // Store in cache for next request
    UserCache.set(users);
    console.log(`Fetched and cached ${users.length} users from database`);

    res.status(200).json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

// Cache management functions
const clearUserCache = (req, res) => {
  try {
    UserCache.clear();
    res.status(200).json({ message: "User cache cleared successfully" });
  } catch (error) {
    console.error("Error clearing cache:", error);
    res.status(500).json({ error: "Failed to clear cache" });
  }
};

const getCacheInfo = (req, res) => {
  try {
    const cacheInfo = UserCache.getInfo();
    res.status(200).json(cacheInfo);
  } catch (error) {
    console.error("Error getting cache info:", error);
    res.status(500).json({ error: "Failed to get cache info" });
  }
};

// Toggle user status between active and suspended
const toggleUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const user = await Users.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Toggle status
    const newStatus = user.status === "active" ? "suspended" : "active";

    const updatedUser = await Users.findByIdAndUpdate(
      userId,
      { status: newStatus },
      { new: true, runValidators: true },
    );

    // Clear cache to ensure fresh data on next request
    UserCache.invalidate();

    console.log(
      `User ${userId} status changed from ${user.status} to ${newStatus}`,
    );

    res.status(200).json({
      message: `User ${newStatus === "active" ? "activated" : "suspended"} successfully`,
      user: {
        _id: updatedUser._id,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        status: updatedUser.status,
      },
    });
  } catch (error) {
    console.error("Error toggling user status:", error);
    res.status(500).json({ error: "Failed to update user status" });
  }
};

module.exports = {
  UserManagementController,
  getAllUsers,
  clearUserCache,
  getCacheInfo,
  toggleUserStatus,
};
