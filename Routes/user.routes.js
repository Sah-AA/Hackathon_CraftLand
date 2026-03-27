const express = require("express");
const router = express.Router();
const userController = require("../Controllers/userController/user.controller");
const { requireAuth } = require("../middleware/auth.middleware");

// Profile routes
router.get("/profile", requireAuth, userController.getProfile);
router.get("/api/profile", requireAuth, userController.getProfileApi);
router.get("/profile-edit", requireAuth, userController.getEditProfile);
router.post("/profile-edit", requireAuth, userController.postEditProfile);
router.post("/change-password", requireAuth, userController.postChangePassword);
// Address routes
router.post("/address", requireAuth, userController.addAddress);
router.get("/address/:id", requireAuth, userController.getAddressById);
router.put("/address/:id", requireAuth, userController.updateAddress);
router.delete("/address/:id", requireAuth, userController.deleteAddress);

module.exports = router;
