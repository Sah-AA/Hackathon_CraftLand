const Category = require("../../Models/category.model");

const AddCategory = (req, res) => {
  res.render("Admin/AddCategory", {
    title: "Add Category",
    currentPage: "add-category",
    subtitle: "Create new categories and manage product organization",
  });
};

// ─── GET ALL CATEGORIES ───
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find()
      .populate("parent")
      .sort({ order: 1 });
    res.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Failed to fetch categories" });
  }
};

// ─── CREATE CATEGORY ───
const createCategory = async (req, res) => {
  try {
    const { category, slug, description, parent, status } = req.body;

    if (!category || !slug) {
      return res
        .status(400)
        .json({ message: "Category name and slug are required" });
    }

    // Check for duplicate
    const existing = await Category.findOne({ slug });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Category with this name already exists" });
    }

    const image = req.fileUrl || null;

    const newCategory = await Category.create({
      category,
      slug,
      description: description || "",
      image,
      parent: parent || null,
      status: status || "active",
    });

    res.status(201).json(newCategory);
  } catch (error) {
    console.error("Error creating category:", error);
    res.status(500).json({ message: "Failed to create category" });
  }
};

// ─── DELETE CATEGORY ───
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await Category.deleteMany({ parent: id });
    await Category.findByIdAndDelete(id);

    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).json({ message: "Failed to delete category" });
  }
};

module.exports = {
  AddCategory,
  getCategories,
  createCategory,
  deleteCategory,
};
