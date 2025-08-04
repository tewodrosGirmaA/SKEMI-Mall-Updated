const express = require("express");
const { body, validationResult } = require("express-validator");
const { auth, admin } = require("../middleware/auth");
const CategoryController = require("../controllers/CategoryController");

const router = express.Router();

/**
 * @route   GET /api/categories
 * @desc    Get all categories
 * @access  Public
 */
router.get("/", CategoryController.getAllCategories);

/**
 * @route   GET /api/categories/:id
 * @desc    Get category by ID
 * @access  Public
 */
router.get("/:id", CategoryController.getCategoryById);

/**
 * @route   POST /api/categories
 * @desc    Create a new category
 * @access  Private (Admin)
 */
router.post(
  "/",
  [auth, admin],
  [
    body("name").notEmpty().withMessage("Category name is required"),
    body("description")
      .optional()
      .isString()
      .withMessage("Description must be a string"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await CategoryController.createCategory(req, res);
    } catch (err) {
      console.error("Create category error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   PUT /api/categories/:id
 * @desc    Update a category
 * @access  Private (Admin)
 */
router.put(
  "/:id",
  [auth, admin],
  [
    body("name")
      .optional()
      .notEmpty()
      .withMessage("Category name cannot be empty"),
    body("description")
      .optional()
      .isString()
      .withMessage("Description must be a string"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await CategoryController.updateCategory(req, res);
    } catch (err) {
      console.error("Update category error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Delete a category
 * @access  Private (Admin)
 */
router.delete("/:id", [auth, admin], async (req, res) => {
  try {
    await CategoryController.deleteCategory(req, res);
  } catch (err) {
    console.error("Delete category error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
