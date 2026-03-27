const express = require("express");
const authRouter = express.Router();
const authController = require("../Controllers/authController/auth.controller");
const Limiter = require("../middleware/rateLimit.middleware");

authRouter.get("/login", authController.getLoggedIn);
authRouter.post("/login", Limiter, authController.postLogIn);
authRouter.get("/register", authController.getRegistered);
authRouter.post("/register", Limiter, authController.postRegister);
authRouter.get("/logout", authController.getlogout);

// Changed from GET to POST for Google OAuth
authRouter.post("/auth/google-login", authController.googleLogin);

// Add forgot password routes
authRouter.get("/forget-password", authController.getForgetPassword);
authRouter.post("/forget-password", Limiter, authController.postForgetPassword);
authRouter.post("/verify-otp", Limiter, authController.verifyOTP);
authRouter.post("/reset-password", Limiter, authController.resetPassword);

module.exports = authRouter;
