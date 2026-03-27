const jwt = require("jsonwebtoken");

const requireAuth = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const checkUser = (req, res, next) => {
  const token = req.cookies.token;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    } catch (err) {
      req.user = null;
    }
  } else {
    req.user = null;
  }
  next();
};

const Authorization = (req, res, next) => {
  if (!req.user || req.user.userType !== "admin") {
    console.log(req.user.userType);
    console.log(
      "Unauthorized access attempt by user:",
      req.user ? req.user.email : "Guest",
    );
    return res.status(403).json({ message: "Forbidden: Admins only" });
  }
  next();
};

module.exports = { requireAuth, checkUser, Authorization };
