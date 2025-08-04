const express = require("express");
const { body, validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { User } = require("../models");

const router = express.Router();

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & get token
 * @access  Public
 */
router.post(
  "/login",
  [
    body("username").notEmpty().withMessage("Username is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, password } = req.body;

    try {
      // Check if user exists
      const user = await User.findOne({ where: { username } });
      if (!user) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });
      }

      // Check password
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });
      }

      // Check if user is active
      if (!user.is_active) {
        return res.status(401).json({
          success: false,
          message: "Account is deactivated. Please contact administrator.",
        });
      }

      // Create JWT payload
      const payload = {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          is_admin: user.is_admin,
        },
      };

      // Sign token
      jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
        (err, token) => {
          if (err) throw err;
          res.json({
            success: true,
            token,
            user: {
              id: user.id,
              username: user.username,
              email: user.email,
              is_admin: user.is_admin,
            },
          });
        }
      );
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   POST /api/auth/register
 * @desc    Register a new admin user
 * @access  Admin
 */
router.post(
  "/register",
  [
    body("username").notEmpty().withMessage("Username is required"),
    body("email").isEmail().withMessage("Please include a valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),
    body("is_admin").isBoolean().withMessage("is_admin must be a boolean"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, email, password, is_admin } = req.body;

    try {
      // Check if user already exists
      let user = await User.findOne({ where: { username } });
      if (user) {
        return res
          .status(400)
          .json({ success: false, message: "Username already exists" });
      }

      user = await User.findOne({ where: { email } });
      if (user) {
        return res
          .status(400)
          .json({ success: false, message: "Email already exists" });
      }

      // Create new user
      user = await User.create({
        username,
        email,
        password, // Will be hashed by the model hook
        is_admin,
      });

      // Create JWT payload
      const payload = {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          is_admin: user.is_admin,
        },
      };

      // Sign token
      jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
        (err, token) => {
          if (err) throw err;
          res.json({
            success: true,
            token,
            user: {
              id: user.id,
              username: user.username,
              email: user.email,
              is_admin: user.is_admin,
            },
          });
        }
      );
    } catch (err) {
      console.error("Registration error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user
 * @access  Private
 */
router.get("/me", async (req, res) => {
  try {
    // Get user from token (middleware will add user to req)
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.json({ success: true, user });
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * @route   POST /api/auth/admin-reset-password
 * @desc    Reset admin password
 * @access  Public
 */
router.post("/admin-reset-password", async (req, res) => {
  try {
    const { username, email, newPassword } = req.body;

    // Validate input
    if (!username || !email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    // Find admin user by username and email
    const admin = await User.findOne({
      where: {
        username: username,
        email: email,
        is_admin: true,
      },
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin user not found with provided credentials",
      });
    }

    // Hash the new password
    const bcrypt = require("bcrypt");
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update the admin's password
    await admin.update({
      password: hashedPassword,
    });

    res.json({
      success: true,
      message: "Admin password reset successfully",
    });
  } catch (error) {
    console.error("Admin password reset error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

module.exports = router;

/**
 * @route   POST /api/auth/user-login
 * @desc    Authenticate regular user & get token
 * @access  Public
 */
router.post(
  "/user-login",
  [
    body("email").isEmail().withMessage("Please include a valid email"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      // Check if user exists
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });
      }

      // Check password
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });
      }

      // Check if user is active
      if (!user.is_active) {
        return res.status(401).json({
          success: false,
          message: "Account is deactivated. Please contact administrator.",
        });
      }

      // Create JWT payload
      const payload = {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          is_admin: user.is_admin,
        },
      };

      // Sign token
      jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
        (err, token) => {
          if (err) throw err;
          res.json({
            success: true,
            token,
            user: {
              id: user.id,
              username: user.username,
              email: user.email,
              first_name: user.first_name,
              last_name: user.last_name,
              is_admin: user.is_admin,
            },
          });
        }
      );
    } catch (err) {
      console.error("User login error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   POST /api/auth/user-register
 * @desc    Register a new regular user
 * @access  Public
 */
router.post(
  "/user-register",
  [
    body("firstName").notEmpty().withMessage("First name is required"),
    body("lastName").notEmpty().withMessage("Last name is required"),
    body("email").isEmail().withMessage("Please include a valid email"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters long"),
    body("agreeTerms")
      .equals("true")
      .withMessage("You must agree to the terms of service"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { firstName, lastName, email, phone, password, newsletter } =
      req.body;

    try {
      // Check if user already exists
      let user = await User.findOne({ where: { email } });
      if (user) {
        return res
          .status(400)
          .json({ success: false, message: "Email already exists" });
      }

      // Generate username from email
      const username = email.split("@")[0] + "_" + Date.now();

      // Create new user
      user = await User.create({
        username,
        email,
        password, // Will be hashed by the model hook
        first_name: firstName,
        last_name: lastName,
        phone,
        is_admin: false,
        is_active: true,
        newsletter_subscribed: newsletter || false,
      });

      res.json({
        success: true,
        message: "User registered successfully",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
        },
      });
    } catch (err) {
      console.error("User registration error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);
