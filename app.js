const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

//Routing
const HealthRouter = require("./Routes/health.routes");
const storeRouter = require("./Routes/store.routes");
const errorsController = require("./Controllers/error");
const rootDir = require("./utils/pathUtil");
const authRouter = require("./Routes/auth.routes");
const userRouter = require("./Routes/user.routes");
const adminRouter = require("./Routes/admin.routes");
const { blobServiceClient } = require("./config/azure");
const apiRoutes = require("./Routes/api.routes");
const app = express();

// CORS configuration for Google OAuth
const corsOptions = {
  origin: ["http://localhost:5001", "http://127.0.0.1:5500"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
};

// Middleware
app.use(cookieParser());
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(rootDir, "public")));
app.use("/Uploads", express.static("Uploads"));
app.use("/invoices", express.static(path.join(__dirname, "invoices")));

// ─── Image Proxy: stream Azure Blob images through the server ───
app.get("/image-proxy/:container/:blob", async (req, res) => {
  try {
    const blobPath = `${req.params.container}/${req.params.blob}`;
    if (!blobPath) {
      return res.status(400).send("Missing blob path");
    }

    const slashIndex = blobPath.indexOf("/");
    if (slashIndex === -1) {
      return res.status(400).send("Invalid blob path");
    }

    const containerName = blobPath.substring(0, slashIndex);
    const blobName = blobPath.substring(slashIndex + 1);

    const containerClient = blobServiceClient.getContainerClient(containerName);
    const blobClient = containerClient.getBlobClient(blobName);

    const downloadResponse = await blobClient.download(0);

    // Set appropriate headers
    res.set("Content-Type", downloadResponse.contentType || "image/jpeg");
    res.set("Cache-Control", "public, max-age=86400"); // Cache for 24 hours
    res.set("Access-Control-Allow-Origin", "*");

    // Stream the blob to the response
    downloadResponse.readableStreamBody.pipe(res);
  } catch (error) {
    console.error("Image proxy error:", error.message);
    res.status(404).send("Image not found");
  }
});

// Set view engine
app.set("view engine", "ejs");
app.set("views", "views");

// Routes
app.use(storeRouter);
app.use(authRouter);
app.use(userRouter);
app.use("/admin", adminRouter);
app.use(HealthRouter);
app.use("/api", apiRoutes);

app.use(errorsController.pageNotFound);

module.exports = app;
