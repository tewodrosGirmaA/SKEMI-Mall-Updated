const express = require("express");
const { body, validationResult } = require("express-validator");
const { Op } = require("sequelize");
const { auth, admin } = require("../middleware/auth");
const { productUpload, handleUploadError } = require("../middleware/upload");
const ProductController = require("../controllers/ProductController");

const router = express.Router();

/**
 * @route   GET /api/products
 * @desc    Get all products with optional filtering
 * @access  Public
 */
router.get("/", ProductController.getAllProducts);

/**
 * @route   GET /api/products/:id
 * @desc    Get product by ID
 * @access  Public
 */
router.get("/:id", ProductController.getProductById);

/**
 * @route   POST /api/products
 * @desc    Create a new product
 * @access  Private (Admin)
 */
router.post(
  "/",
  [auth, admin, productUpload.array("images", 10), handleUploadError],
  [
    body("name").notEmpty().withMessage("Product name is required"),
    body("model_number").notEmpty().withMessage("Model number is required"),
    body("category_id").notEmpty().withMessage("Category is required"),
    body("description").notEmpty().withMessage("Description is required"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await ProductController.createProduct(req, res);
    } catch (err) {
      console.error("Create product error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   PUT /api/products/:id
 * @desc    Update a product
 * @access  Private (Admin)
 */
router.put(
  "/:id",
  [auth, admin, productUpload.array("images", 10), handleUploadError],
  async (req, res) => {
    try {
      await ProductController.updateProduct(req, res);
    } catch (err) {
      console.error("Update product error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete a product
 * @access  Private (Admin)
 */
router.delete("/:id", [auth, admin], ProductController.deleteProduct);

/**
 * @route   DELETE /api/products/:productId/images/:imageId
 * @desc    Delete a product image
 * @access  Private (Admin)
 */
router.delete(
  "/:productId/images/:imageId",
  [auth, admin],
  ProductController.deleteProductImage
);

/**
 * @route   POST /api/products/verify
 * @desc    Verify product authenticity
 * @access  Public
 */
router.post("/verify", async (req, res) => {
  try {
    const { serialNumber } = req.body;

    if (!serialNumber) {
      return res.status(400).json({
        success: false,
        message: "Serial number is required",
      });
    }

    // For demonstration, we'll use a simple verification logic
    // In a real application, this would check against a database of valid serial numbers
    const validSerialNumbers = [
      "SKMEI1234567890",
      "SKMEI1894",
      "SKMEI1961",
      "SKMEI9222",
    ];

    const isValid = validSerialNumbers.includes(serialNumber);

    if (isValid) {
      res.json({
        success: true,
        message: "This product is an authentic SKMEI product.",
        data: {
          serialNumber,
          verified: true,
          verifiedAt: new Date().toISOString(),
        },
      });
    } else {
      res.status(404).json({
        success: false,
        message:
          "This serial number is not recognized. Please double-check or contact support.",
      });
    }
  } catch (error) {
    console.error("Product verification error:", error);
    res.status(500).json({
      success: false,
      message: "Error verifying product",
    });
  }
});

module.exports = router;
