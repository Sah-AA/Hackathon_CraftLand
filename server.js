const app = require("./app");
const mongoose = require("mongoose");
require("dotenv").config();


const DB_PATH = process.env.MONGO_URI;
const PORT = process.env.PORT;


mongoose
  .connect(DB_PATH)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on port http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });
