const bcrypt = require("bcrypt");
const User = require("../../Models/user");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
require("dotenv").config();
const UserCache = require("../cache/users.cache");
const {
  sendWelcomeEmail,
  sendOTPEmail,
  sendPasswordResetSuccessEmail,
} = require("../../Service/Email.service");

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// In-memory OTP store (for production use Redis/DB)
const otpStore = new Map();
// Render the login page
const getLoggedIn = (req, res) => {
  if (req.user) {
    return res.redirect("/");
  }
  let message = "";
  if (req.query.isAuth) {
    message = "logout successfull";
  }
  res.render("auth/login", {
    currentPage: "login",
    isLoggedIn: req.user ? true : false,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    product: "",
    error: req.query.error || null,
    success: message,
    registrationSuccess: req.query.registrationSuccess === "true",
  });
};

const postLogIn = async (req, res) => {
  const { email, password } = req.body;
  console.log("Login attempt for email:", email);

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password",
      });
    }

    if (user.authProvider === "google") {
      return res.status(400).json({
        success: false,
        error: "Please login using Google",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        userType: user.userType,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: false,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: "Login error",
    });
  }
};

// Render the register page
const getRegistered = (req, res) => {
  res.render("auth/register", {
    currentPage: "Sign Up",
    product: "",
    isLoggedIn: req.user ? true : false,
    error: null,
    success: null,
  });
};

// Handle registration form submission
const postRegister = async (req, res) => {
  const { fname, lname, email, phone, password } = req.body;

  if (!fname || !lname || !email || !password) {
    return res.status(400).json({
      success: false,
      error: "All required fields must be filled",
    });
  }

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: "Email already in use",
      });
    }

    const passwordRegex = /^(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        error:
          "Password must be at least 8 characters long with a number and a special character",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      firstName: fname,
      lastName: lname,
      email,
      phone: phone || null,
      password_hash: hashedPassword,
    });

    await newUser.save();

    // Send welcome email (non-blocking)
    sendWelcomeEmail(newUser).catch((err) =>
      console.error("Welcome email failed:", err.message),
    );

    return res.status(201).json({
      success: true,
      message: "Registration successful! Please log in.",
    });
  } catch (err) {
    console.error("Registration error:", err);
    return res.status(500).json({
      success: false,
      error: "An error occurred during registration",
    });
  }
};

// Handle logout
const getlogout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "strict",
    secure: false,
  });

  return res.redirect("/login?isAuth=false");
};

const googleLogin = async (req, res) => {
  const { token } = req.body;

  if (!token) {
    console.error("No token provided in request");
    return res.status(400).json({
      success: false,
      message: "No authentication token provided",
    });
  }

  try {
    console.log("Verifying Google token...");
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, given_name, family_name, picture, sub } = payload;

    let user = await User.findOne({ email });

    if (!user) {
      console.log("Creating new user for:", email);
      user = new User({
        firstName: given_name,
        lastName: family_name,
        email,
        profilePicture: picture,
        googleId: sub,
        authProvider: "google",
      });
      await user.save();
      UserCache.invalidate();
      console.log("New Google user created with ID:", user._id);

      // Send welcome email to new Google user
      sendWelcomeEmail(user).catch((err) =>
        console.error("Welcome email failed:", err.message),
      );
    } else {
      console.log("Existing user found:", email);
    }

    if (user.authProvider === "local" && !user.googleId) {
      console.log("Linking Google account to existing user");
      user.googleId = sub;
      user.authProvider = "google";
      await user.save();
    }

    const appToken = jwt.sign(
      {
        id: user._id,
        email: user.email,
        userType: user.userType,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.cookie("token", appToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: false,
    });

    return res.status(200).json({
      success: true,
      message: "Google login successful",
    });
  } catch (error) {
    console.error("Google authentication error:", error.message);
    return res.status(400).json({
      success: false,
      message: "Google authentication failed: " + error.message,
    });
  }
};

module.exports = {
  getLoggedIn,
  getRegistered,
  postLogIn,
  postRegister,
  getlogout,
  googleLogin,
  getForgetPassword,
  postForgetPassword,
  verifyOTP,
  resetPassword,
};

// ─── FORGOT PASSWORD: Render page ───
function getForgetPassword(req, res) {
  res.render("auth/forgot-password", {
    currentPage: "forgot-password",
    isLoggedIn: false,
    product: "",
  });
}

// ─── FORGOT PASSWORD: Send OTP ───
async function postForgetPassword(req, res) {
  const { email } = req.body;

  if (!email) {
    return res
      .status(400)
      .json({ success: false, message: "Email is required" });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "No account found with this email" });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP with 10-minute expiry
    otpStore.set(email, {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    // Send OTP email
    const result = await sendOTPEmail(email, otp);
    if (!result.success) {
      return res
        .status(500)
        .json({ success: false, message: "Failed to send OTP email" });
    }

    return res.json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Something went wrong" });
  }
}

// ─── VERIFY OTP ───
async function verifyOTP(req, res) {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res
      .status(400)
      .json({ success: false, message: "Email and OTP are required" });
  }

  const stored = otpStore.get(email);

  if (!stored) {
    return res.status(400).json({
      success: false,
      message: "No OTP found. Please request a new one.",
    });
  }

  if (Date.now() > stored.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({
      success: false,
      message: "OTP has expired. Please request a new one.",
    });
  }

  if (stored.otp !== otp) {
    return res.status(400).json({ success: false, message: "Invalid OTP" });
  }

  // OTP verified — mark as verified (keep in store for reset step)
  otpStore.set(email, { ...stored, verified: true });

  return res.json({ success: true, message: "OTP verified successfully" });
}

// ─── RESET PASSWORD ───
async function resetPassword(req, res) {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res
      .status(400)
      .json({ success: false, message: "Email and new password are required" });
  }

  const stored = otpStore.get(email);

  if (!stored || !stored.verified) {
    return res
      .status(400)
      .json({ success: false, message: "Please verify OTP first" });
  }

  try {
    const passwordRegex = /^(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 8 characters with a number and a special character",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await User.findOneAndUpdate({ email }, { password_hash: hashedPassword });

    // Remove OTP from store
    otpStore.delete(email);

    // Send password reset success email (non-blocking)
    sendPasswordResetSuccessEmail(email).catch((err) =>
      console.error("Password reset email failed:", err.message),
    );

    return res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Something went wrong" });
  }
}
