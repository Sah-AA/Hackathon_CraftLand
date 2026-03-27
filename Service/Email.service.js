const nodemailer = require("nodemailer");
require("dotenv").config();

// ─── SMTP TRANSPORTER (Gmail) ───
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER, 
    pass: process.env.EMAIL_PASS, 
  },
});

// Verify SMTP connection on startup
transporter.verify((error) => {
  if (error) {
    console.error("❌ SMTP connection failed:", error.message);
  } else {
    console.log("✅ SMTP email service ready");
  }
});

// ─── BASE SEND FUNCTION ───
const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"CraftZone" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`❌ Email send failed to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
};

// ──────────────────────────────────────────────
// EMAIL TEMPLATES
// ──────────────────────────────────────────────

const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { margin: 0; padding: 0; font-family: 'Poppins', Arial, sans-serif; background: #f5f5f5; }
    .email-wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .email-header { background: linear-gradient(135deg, #92400e, #b45309); padding: 30px 24px; text-align: center; }
    .email-header h1 { color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 1px; }
    .email-header p { color: #fef3c7; margin: 6px 0 0; font-size: 13px; }
    .email-body { padding: 32px 24px; color: #374151; line-height: 1.6; }
    .email-body h2 { color: #92400e; font-size: 20px; margin: 0 0 16px; }
    .email-body p { margin: 0 0 14px; font-size: 14px; }
    .highlight-box { background: #fffbeb; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px 20px; margin: 20px 0; }
    .otp-code { font-size: 32px; font-weight: 700; color: #b45309; letter-spacing: 8px; text-align: center; margin: 20px 0; }
    .btn { display: inline-block; background: #b45309; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 600; margin: 16px 0; }
    .btn:hover { background: #92400e; }
    .order-table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    .order-table th { background: #fef3c7; color: #92400e; padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; }
    .order-table td { padding: 10px 12px; border-bottom: 1px solid #f3f4f6; font-size: 13px; }
    .order-total { background: #fffbeb; font-weight: 600; }
    .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: capitalize; }
    .status-confirmed { background: #dbeafe; color: #1e40af; }
    .status-processing { background: #e0e7ff; color: #3730a3; }
    .status-shipped { background: #ede9fe; color: #5b21b6; }
    .status-delivered { background: #d1fae5; color: #065f46; }
    .status-cancelled { background: #fee2e2; color: #991b1b; }
    .email-footer { background: #f9fafb; padding: 24px; text-align: center; border-top: 1px solid #e5e7eb; }
    .email-footer p { margin: 4px 0; font-size: 12px; color: #9ca3af; }
    .email-footer a { color: #b45309; text-decoration: none; }
    .divider { height: 1px; background: #e5e7eb; margin: 20px 0; }
    .info-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
    .info-label { color: #6b7280; }
    .info-value { color: #111827; font-weight: 500; }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-header">
      <h1>CraftZone</h1>
      <p>Premium Furniture & Home Decor</p>
    </div>
    <div class="email-body">
      ${content}
    </div>
    <div class="email-footer">
      <p><a href="https://wa.me/9448902474">WhatsApp: +91 9448902474</a></p>
      <p>© ${new Date().getFullYear()} CraftZone. All rights reserved.</p>
      <p>You're receiving this because you have an account with CraftZone.</p>
    </div>
  </div>
</body>
</html>
`;

// ──────────────────────────────────────────────
// 1. WELCOME EMAIL (on registration)
// ──────────────────────────────────────────────
const sendWelcomeEmail = async (user) => {
  const html = baseTemplate(`
    <h2>Welcome to CraftZone! 🎉</h2>
    <p>Hi <strong>${user.firstName}</strong>,</p>
    <p>Thank you for creating your account. We're thrilled to have you join our community of furniture and home decor enthusiasts.</p>
    
    <div class="highlight-box">
      <p style="margin:0; font-size:14px; font-weight:600; color:#92400e;">Your Account Details</p>
      <p style="margin:8px 0 0; font-size:13px;"><strong>Name:</strong> ${user.firstName} ${user.lastName || ""}</p>
      <p style="margin:4px 0 0; font-size:13px;"><strong>Email:</strong> ${user.email}</p>
    </div>

    <p>Start exploring our curated collection of premium furniture, sofas, mattresses, and flooring options.</p>
    
    <div style="text-align:center;">
      <a href="${process.env.BASE_URL || "http://localhost:5001"}/store" class="btn">Browse Collection</a>
    </div>
    
    <p style="color:#6b7280; font-size:12px; margin-top:24px;">If you didn't create this account, please ignore this email.</p>
  `);

  return sendEmail({
    to: user.email,
    subject: "Welcome to CraftZone! 🏠",
    html,
  });
};

// ──────────────────────────────────────────────
// 2. FORGOT PASSWORD OTP EMAIL
// ──────────────────────────────────────────────
const sendOTPEmail = async (email, otp) => {
  const html = baseTemplate(`
    <h2>Password Reset OTP</h2>
    <p>Hi,</p>
    <p>You requested a password reset for your CraftZone account. Use the OTP below to verify your identity:</p>
    
    <div class="otp-code">${otp}</div>
    
    <div class="highlight-box">
      <p style="margin:0; font-size:13px; color:#92400e;">⏱ This OTP expires in <strong>10 minutes</strong>.</p>
      <p style="margin:6px 0 0; font-size:13px; color:#92400e;">🔒 Never share your OTP with anyone.</p>
    </div>

    <p>If you didn't request this, please ignore this email. Your account is safe.</p>
  `);

  return sendEmail({
    to: email,
    subject: "CraftZone - Password Reset OTP",
    html,
  });
};

// ──────────────────────────────────────────────
// 3. PASSWORD RESET SUCCESS EMAIL
// ──────────────────────────────────────────────
const sendPasswordResetSuccessEmail = async (email) => {
  const html = baseTemplate(`
    <h2>Password Reset Successful ✅</h2>
    <p>Hi,</p>
    <p>Your CraftZone password has been successfully reset.</p>
    
    <div class="highlight-box">
      <p style="margin:0; font-size:13px; color:#92400e;">🔐 If you did not make this change, please <a href="mailto:${process.env.EMAIL_USER}" style="color:#b45309;font-weight:600;">contact us immediately</a>.</p>
    </div>

    <div style="text-align:center;">
      <a href="${process.env.BASE_URL || "http://localhost:5001"}/login" class="btn">Login Now</a>
    </div>
  `);

  return sendEmail({
    to: email,
    subject: "CraftZone - Password Reset Successful",
    html,
  });
};

// ──────────────────────────────────────────────
// 4. ORDER CONFIRMATION EMAIL
// ──────────────────────────────────────────────
const sendOrderConfirmationEmail = async (order, user) => {
  const itemsHtml = order.items
    .map(
      (item) => `
    <tr>
      <td>
        <div style="display:flex; align-items:center; gap:10px;">
          ${item.image ? `<img src="${item.image}" alt="${item.name}" style="width:50px;height:50px;object-fit:cover;border-radius:6px;" />` : ""}
          <div>
            <p style="margin:0;font-weight:500;">${item.name}</p>
            <p style="margin:2px 0 0;font-size:11px;color:#6b7280;">${item.color ? `Color: ${item.color}` : ""} ${item.size ? `| Size: ${item.size}` : ""}</p>
          </div>
        </div>
      </td>
      <td style="text-align:center;">${item.count}</td>
      <td style="text-align:right;">₹${(item.lineTotal || 0).toLocaleString("en-IN")}</td>
    </tr>
  `,
    )
    .join("");

  const addr = order.shippingAddress;

  const html = baseTemplate(`
    <h2>Order Confirmed! 🎉</h2>
    <p>Hi <strong>${user.firstName || addr.fullName}</strong>,</p>
    <p>Thank you for your order! We're getting it ready for you.</p>

    <div class="highlight-box">
      <table style="width:100%; border:none;">
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Order Number:</span></td>
          <td style="padding:4px 0; text-align:right;"><strong style="color:#b45309; font-size:16px;">#${order.orderNumber}</strong></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Order Date:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="info-value">${new Date(order.createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</span></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Payment:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="info-value">${order.paymentMethod === "cod" ? "Cash on Delivery" : order.paymentMethod.toUpperCase()}</span></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Status:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="status-badge status-confirmed">Confirmed</span></td>
        </tr>
      </table>
    </div>

    <h3 style="color:#374151; font-size:16px; margin:24px 0 8px;">Order Items</h3>
    <table class="order-table">
      <thead>
        <tr>
          <th>Product</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <div class="divider"></div>

    <table style="width:100%;">
      <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Subtotal</td><td style="padding:4px 0;text-align:right;font-size:13px;">₹${order.subtotal.toLocaleString("en-IN")}</td></tr>
      <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Shipping</td><td style="padding:4px 0;text-align:right;font-size:13px;">${order.shippingCharge ? "₹" + order.shippingCharge.toLocaleString("en-IN") : "Free"}</td></tr>
      <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Tax (GST 18%)</td><td style="padding:4px 0;text-align:right;font-size:13px;">₹${order.tax.toLocaleString("en-IN")}</td></tr>
      <tr class="order-total"><td style="padding:10px 0;font-size:16px;color:#92400e;"><strong>Total</strong></td><td style="padding:10px 0;text-align:right;font-size:16px;color:#92400e;"><strong>₹${order.total.toLocaleString("en-IN")}</strong></td></tr>
    </table>

    <div class="divider"></div>

    <h3 style="color:#374151; font-size:16px; margin:16px 0 8px;">📦 Shipping Address</h3>
    <p style="font-size:13px; margin:0;">
      <strong>${addr.fullName}</strong><br/>
      ${addr.streetAddress}<br/>
      ${addr.city}, ${addr.state} - ${addr.zipCode}<br/>
      Phone: ${addr.phone}
    </p>

    <div style="text-align:center; margin-top:24px;">
      <a href="${process.env.BASE_URL || "http://localhost:5001"}/MyOrders" class="btn">Track Your Order</a>
    </div>
  `);

  return sendEmail({
    to: user.email,
    subject: `CraftZone - Order Confirmed #${order.orderNumber}`,
    html,
  });
};

// ──────────────────────────────────────────────
// 5. ORDER STATUS UPDATE EMAIL
// ──────────────────────────────────────────────
const sendOrderStatusEmail = async (order, user, newStatus) => {
  const statusMessages = {
    processing: {
      emoji: "⚙️",
      title: "Your order is being processed",
      message:
        "We're preparing your order with care. It will be ready for shipping soon.",
    },
    shipped: {
      emoji: "🚚",
      title: "Your order has been shipped!",
      message:
        "Great news! Your order is on its way. You will receive it within 7-10 business days.",
    },
    delivered: {
      emoji: "✅",
      title: "Your order has been delivered!",
      message:
        "Your order has been successfully delivered. We hope you love your new furniture!",
    },
    cancelled: {
      emoji: "❌",
      title: "Your order has been cancelled",
      message:
        "Your order has been cancelled as requested. If you paid online, a refund will be processed within 5-7 business days.",
    },
    returned: {
      emoji: "🔄",
      title: "Your order return is being processed",
      message:
        "We've received your return request. Our team will process it shortly.",
    },
  };

  const info = statusMessages[newStatus] || {
    emoji: "📦",
    title: `Order status updated to ${newStatus}`,
    message: `Your order #${order.orderNumber} status has been updated to ${newStatus}.`,
  };

  const html = baseTemplate(`
    <h2>${info.emoji} ${info.title}</h2>
    <p>Hi <strong>${user.firstName || "Customer"}</strong>,</p>
    <p>${info.message}</p>

    <div class="highlight-box">
      <table style="width:100%; border:none;">
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Order Number:</span></td>
          <td style="padding:4px 0; text-align:right;"><strong style="color:#b45309;">#${order.orderNumber}</strong></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">New Status:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="status-badge status-${newStatus}">${newStatus}</span></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Total:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="info-value">₹${order.total.toLocaleString("en-IN")}</span></td>
        </tr>
      </table>
    </div>

    <div style="text-align:center;">
      <a href="${process.env.BASE_URL || "http://localhost:5001"}/MyOrders" class="btn">View Order Details</a>
    </div>

    <p style="color:#6b7280; font-size:12px; margin-top:20px;">
      Have questions? Contact us on <a href="https://wa.me/9448902474" style="color:#b45309;">WhatsApp</a> or reply to this email.
    </p>
  `);

  return sendEmail({
    to: user.email,
    subject: `CraftZone - Order #${order.orderNumber} ${info.title}`,
    html,
  });
};

// ──────────────────────────────────────────────
// 6. ORDER CANCELLATION EMAIL (user-initiated)
// ──────────────────────────────────────────────
const sendOrderCancellationEmail = async (order, user) => {
  const html = baseTemplate(`
    <h2>Order Cancelled</h2>
    <p>Hi <strong>${user.firstName || "Customer"}</strong>,</p>
    <p>Your order <strong>#${order.orderNumber}</strong> has been cancelled as requested.</p>

    <div class="highlight-box">
      <table style="width:100%; border:none;">
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Order Number:</span></td>
          <td style="padding:4px 0; text-align:right;"><strong style="color:#b45309;">#${order.orderNumber}</strong></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Amount:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="info-value">₹${order.total.toLocaleString("en-IN")}</span></td>
        </tr>
        <tr>
          <td style="padding:4px 0;"><span class="info-label">Cancelled On:</span></td>
          <td style="padding:4px 0; text-align:right;"><span class="info-value">${new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</span></td>
        </tr>
      </table>
    </div>

    ${order.paymentMethod !== "cod" ? '<p style="font-size:13px;">💰 If you made an online payment, a refund will be processed within <strong>5-7 business days</strong>.</p>' : ""}

    <p>We'd love to have you back. Browse our latest collection anytime!</p>

    <div style="text-align:center;">
      <a href="${process.env.BASE_URL || "http://localhost:5001"}/store" class="btn">Continue Shopping</a>
    </div>
  `);

  return sendEmail({
    to: user.email,
    subject: `CraftZone - Order #${order.orderNumber} Cancelled`,
    html,
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendOTPEmail,
  sendPasswordResetSuccessEmail,
  sendOrderConfirmationEmail,
  sendOrderStatusEmail,
  sendOrderCancellationEmail,
};
