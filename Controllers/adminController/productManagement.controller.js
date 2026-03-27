const Category = require("../../Models/category.model");
const Product = require("../../Models/products.model");

const AddProduct = (req, res) => {
  res.render("Admin/AddProduct", {
    title: "Add Product",
    currentPage: "add-product",
    subtitle: "Create new products and manage inventory",
  });
};

const getProductManagement = (req, res) => {
  res.render("Admin/ProductManagement", {
    title: "Product Management",
    currentPage: "product-management",
    subtitle: "Manage your products and categories",
  });
};
// ─── GET ALL PRODUCTS (Admin API) ───
const getProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate("category")
      .sort({ createdAt: -1 });
    res.status(200).json({ products });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

// ─── DELETE PRODUCT ───
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Failed to delete product" });
  }
};

// ─── CREATE PRODUCT ───
const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      detailedDescription,
      price,
      salePrice,
      category,
      subcategory,
      brand,
      color,
      material,
      primaryMaterial,
      inStock,
      warranty,
      careInstructions,
      isNewArrival,
      isPopular,
      isSale,
      keyFeatures,
      perfectFor,
      dimensionsInInches,
      weight,
      roomType,
      seatingHeight,
      mattressThickness,
      size,
      imageMetadata,
      shippingCharge,
      returnPolicy,
    } = req.body;

    if (!name || !price || !category || !subcategory) {
      return res.status(400).json({
        message: "Name, price, category, and subcategory are required",
      });
    }

    // Image URLs from azure middleware (public container)
    const imageUrls = req.fileUrls || [];

    // Get primary color (default color for the product)
    const primaryColor = color || "default";

    // Parse image metadata and map to uploaded URLs
    const metadata = imageMetadata ? JSON.parse(imageMetadata) : [];

    // Convert image URLs to new structure using metadata
    const images = imageUrls.map((url, index) => {
      const meta = metadata[index] || {};
      return {
        image: url,
        color: meta.color || primaryColor,
        isMain: meta.isMain || false,
      };
    });

    // Validate: Ensure at least one main image per color group
    const colorGroups = {};
    images.forEach((img) => {
      if (!colorGroups[img.color]) colorGroups[img.color] = [];
      colorGroups[img.color].push(img);
    });

    // Auto-fix: If a color has no main image, mark the first one as main
    Object.keys(colorGroups).forEach((color) => {
      const hasMain = colorGroups[color].some((img) => img.isMain);
      if (!hasMain && colorGroups[color].length > 0) {
        const firstImgIndex = images.findIndex((img) => img.color === color);
        if (firstImgIndex !== -1) {
          images[firstImgIndex].isMain = true;
        }
      }
    });

    // Parse JSON fields

    const parsedKeyFeatures = keyFeatures ? JSON.parse(keyFeatures) : [];
    const parsedPerfectFor = perfectFor ? JSON.parse(perfectFor) : [];
    const parsedDimensionsInInches = dimensionsInInches
      ? JSON.parse(dimensionsInInches)
      : {};
    const parsedReturnPolicy = returnPolicy
      ? JSON.parse(returnPolicy)
      : { returnable: true, returnDays: 30 };

    const newProduct = await Product.create({
      name,
      description,
      detailedDescription: detailedDescription || "",
      price: parseFloat(price),
      salePrice: salePrice ? parseFloat(salePrice) : null,
      category,
      subcategory,
      brand: brand || "",
      color: primaryColor,
      material: material || "",
      primaryMaterial: primaryMaterial || material || "",
      inStock: parseInt(inStock) || 0,
      warranty: warranty || "2-year manufacturer warranty",
      careInstructions: careInstructions || "",
      isNewArrival: isNewArrival === "true" || isNewArrival === true,
      isPopular: isPopular === "true" || isPopular === true,
      isSale: isSale === "true" || isSale === true,
      images,
      keyFeatures: parsedKeyFeatures,
      perfectFor: parsedPerfectFor,
      dimensionsInInches: parsedDimensionsInInches,
      weight: weight ? parseFloat(weight) : 0,
      roomType: roomType || "",
      seatingHeight: seatingHeight ? parseFloat(seatingHeight) : 0,
      mattressThickness: mattressThickness ? parseFloat(mattressThickness) : 0,
      size: size || "",
      shippingCharge: shippingCharge ? parseFloat(shippingCharge) : 0,
      returnPolicy: parsedReturnPolicy,
    });

    res.status(201).json(newProduct);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ message: "Failed to create product" });
  }
};

// ─── RENDER PRODUCT DETAILS PAGE ───
const getProductDetailsPage = (req, res) => {
  res.render("Admin/ProductDetails", {
    title: "Product Details",
    currentPage: "product-management",
    subtitle: "View complete product information",
    productId: req.params.productId,
  });
};

// ─── GET SINGLE PRODUCT BY ID (Admin API) ───
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate("category");
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ product });
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ message: "Failed to fetch product" });
  }
};

module.exports = {
  AddProduct,
  getProductManagement,
  getProducts,
  deleteProduct,
  createProduct,
  getProductDetailsPage,
  getProductById,
};
