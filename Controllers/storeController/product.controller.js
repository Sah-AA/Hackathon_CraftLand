const Product = require("../../Models/products.model");
const ProductCache = require("../cache/product.cache");
const { blobServiceClient } = require("../../config/azure");
const getHome = async (req, res) => {
  res.render("store/home", {
    currentPage: "home",
    product: "",
    isLoggedIn: req.user ? true : false,
    user: req.user,
  });
};

const getProducts = async (req, res) => {
  try {
    res.render("store/products", {
      title: "Shop Our Collection",
      currentPage: "products",
      user: req.user,
      isLoggedIn: req.user ? true : false,
    });
  } catch (error) {
    console.error(error);
    res.status(500).render("error", {
      message: "Server Error",
      error,
      isLoggedIn: req.user ? true : false,
    });
  }
};

const getProductList = async (req, res) => {
  try {
    const cacheProducts = ProductCache.get();
    if (cacheProducts) {
      console.log("Cache hit - returning cached products");
      return res.status(200).json({ products: cacheProducts });
    }
    const products = await Product.find();
    ProductCache.set(products);
    return res.status(200).json({ products });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server Error", error });
  }
};

const getProductDetail = async (req, res) => {
  res.render("store/productDetails", {
    title: "Product Detail",
    currentPage: "product-detail",
    user: req.user,
    isLoggedIn: req.user ? true : false,
  });
};

// Get single product by ID (API)
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id).populate("category");

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Resolve subcategory ObjectId to name if needed
    const productObj = product.toObject();
    if (
      productObj.subcategory &&
      /^[0-9a-fA-F]{24}$/.test(productObj.subcategory)
    ) {
      const Category = require("../../Models/category.model.js");
      const subcat = await Category.findById(productObj.subcategory);
      if (subcat) {
        productObj.subcategory = subcat.category;
      }
    }

    return res.status(200).json({ product: productObj });
  } catch (error) {
    console.error("Error fetching product:", error);
    return res.status(500).json({ message: "Server Error", error });
  }
};

const getFullImageView = async (req, res) => {
  try {
    const { productId, color } = req.params;
    const product = await Product.findById(productId).populate("category");
    if (!product) {
      return res.status(404).render("error", {
        message: "Product not found",
        error: {},
        isLoggedIn: false,
      });
    }

    // Filter images by color
    const productObj = product.toObject();

    // Resolve subcategory ObjectId to name
    if (
      productObj.subcategory &&
      /^[0-9a-fA-F]{24}$/.test(productObj.subcategory)
    ) {
      const Category = require("../../Models/category.model.js");
      const subcat = await Category.findById(productObj.subcategory);
      if (subcat) {
        productObj.subcategory = subcat.category;
      }
    }
    let colorImages = [];
    const decodedColor = decodeURIComponent(color);

    if (Array.isArray(productObj.images) && productObj.images.length > 0) {
      const isNewStructure =
        typeof productObj.images[0] === "object" &&
        productObj.images[0].image !== undefined;

      if (isNewStructure) {
        colorImages = productObj.images
          .filter(
            (img) => img.color?.toLowerCase() === decodedColor.toLowerCase(),
          )
          .sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0))
          .map((img) => img.image);
      } else {
        colorImages = productObj.images;
      }
    }

    // Get all available colors
    const availableColors = [
      ...new Set(
        productObj.images
          .filter((img) => typeof img === "object" && img.color)
          .map((img) => img.color),
      ),
    ];

    res.render("store/fullViewImage", {
      product: productObj,
      images: colorImages,
      selectedColor: decodedColor,
      availableColors,
    });
  } catch (error) {
    console.error("Error loading full image view:", error);
    res.status(500).render("error", {
      message: "Server Error",
      error,
      isLoggedIn: false,
    });
  }
};

module.exports = {
  getHome,
  getProducts,
  getProductList,
  getProductDetail,
  getProductById,
  getFullImageView,
};
