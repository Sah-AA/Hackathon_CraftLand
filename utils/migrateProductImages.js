/**
 * Migration Script: Convert Product Images to Color-Based Structure
 *
 * Run this script ONCE to migrate existing products from old image structure
 * (array of strings) to new structure (array of objects with color and isMain)
 *
 * Usage: node utils/migrateProductImages.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../Models/products.model");

async function migrateProductImages() {
  try {
    console.log("Starting product image migration...\n");

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✓ Connected to MongoDB\n");

    // Find all products with old image structure (array of strings)
    const products = await Product.find({});
    console.log(`Found ${products.length} products to check\n`);

    let migrated = 0;
    let skipped = 0;

    for (const product of products) {
      // Check if product has images
      if (!product.images || product.images.length === 0) {
        console.log(`⊘ Skipping ${product.name} - No images`);
        skipped++;
        continue;
      }

      // Check if already using new structure
      const firstImage = product.images[0];
      if (typeof firstImage === "object" && firstImage.image !== undefined) {
        console.log(`⊘ Skipping ${product.name} - Already migrated`);
        skipped++;
        continue;
      }

      // Old structure detected - migrate
      const defaultColor = product.color || "default";

      // Convert string array to object array
      const newImages = product.images.map((imageUrl, index) => ({
        image: imageUrl,
        color: defaultColor,
        isMain: index === 0, // First image is main
      }));

      // Update product
      await Product.updateOne(
        { _id: product._id },
        { $set: { images: newImages } },
      );

      console.log(
        `✓ Migrated ${product.name} - ${newImages.length} images assigned to color: ${defaultColor}`,
      );
      migrated++;
    }

    console.log("\n" + "=".repeat(60));
    console.log("Migration Complete!");
    console.log(`✓ Migrated: ${migrated} products`);
    console.log(`⊘ Skipped: ${skipped} products`);
    console.log("=".repeat(60) + "\n");

    await mongoose.connection.close();
    console.log("✓ Database connection closed");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

// Run migration
migrateProductImages().then(() => {
  console.log("✓ Migration script completed successfully");
  process.exit(0);
});
