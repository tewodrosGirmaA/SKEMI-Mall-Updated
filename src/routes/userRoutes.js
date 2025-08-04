const express = require("express");
const { body, validationResult } = require("express-validator");
const { auth, admin } = require("../middleware/auth");
const UserController = require("../controllers/UserController");

const router = express.Router();

/**
 * @route   GET /api/users
 * @desc    Get all users (admin only)
 * @access  Private (Admin)
 */
router.get("/", [auth, admin], UserController.getAllUsers);

/**
 * @route   GET /api/users/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get("/me", auth, UserController.getCurrentUser);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID (admin only)
 * @access  Private (Admin)
 */
router.get("/:id", [auth, admin], UserController.getUserById);

/**
 * @route   POST /api/users
 * @desc    Create a new user (admin only)
 * @access  Private (Admin)
 */
router.post(
  "/",
  [auth, admin],
  [
    body("username").notEmpty().withMessage("Username is required"),
    body("email").isEmail().withMessage("Please include a valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),
    body("first_name")
      .optional()
      .isString()
      .withMessage("First name must be a string"),
    body("last_name")
      .optional()
      .isString()
      .withMessage("Last name must be a string"),
    body("phone").optional().isString().withMessage("Phone must be a string"),
    body("is_admin")
      .optional()
      .isBoolean()
      .withMessage("is_admin must be a boolean"),
    body("newsletter_subscribed")
      .optional()
      .isBoolean()
      .withMessage("newsletter_subscribed must be a boolean"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await UserController.createUser(req, res);
    } catch (err) {
      console.error("Create user error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   PUT /api/users/me
 * @desc    Update current user profile
 * @access  Private
 */
router.put(
  "/me",
  auth,
  [
    body("first_name")
      .optional()
      .isString()
      .withMessage("First name must be a string"),
    body("last_name")
      .optional()
      .isString()
      .withMessage("Last name must be a string"),
    body("phone").optional().isString().withMessage("Phone must be a string"),
    body("newsletter_subscribed")
      .optional()
      .isBoolean()
      .withMessage("newsletter_subscribed must be a boolean"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await UserController.updateCurrentUser(req, res);
    } catch (err) {
      console.error("Update profile error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user by ID (admin only)
 * @access  Private (Admin)
 */
router.put(
  "/:id",
  [auth, admin],
  [
    body("username")
      .optional()
      .notEmpty()
      .withMessage("Username cannot be empty"),
    body("email")
      .optional()
      .isEmail()
      .withMessage("Please include a valid email"),
    body("password")
      .optional()
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),
    body("first_name")
      .optional()
      .isString()
      .withMessage("First name must be a string"),
    body("last_name")
      .optional()
      .isString()
      .withMessage("Last name must be a string"),
    body("phone").optional().isString().withMessage("Phone must be a string"),
    body("is_admin")
      .optional()
      .isBoolean()
      .withMessage("is_admin must be a boolean"),
    body("newsletter_subscribed")
      .optional()
      .isBoolean()
      .withMessage("newsletter_subscribed must be a boolean"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await UserController.updateUser(req, res);
    } catch (err) {
      console.error("Update user error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   PUT /api/users/:id/toggle-status
 * @desc    Toggle user status (admin only)
 * @access  Private (Admin)
 */
router.put("/:id/toggle-status", [auth, admin], async (req, res) => {
  try {
    await UserController.toggleUserStatus(req, res);
  } catch (err) {
    console.error("Toggle user status error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user by ID (admin only)
 * @access  Private (Admin)
 */
router.delete("/:id", [auth, admin], async (req, res) => {
  try {
    await UserController.deleteUser(req, res);
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
