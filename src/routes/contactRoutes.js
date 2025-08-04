const express = require("express");
const { body, validationResult } = require("express-validator");
const { auth, admin } = require("../middleware/auth");
const ContactMessageController = require("../controllers/ContactMessageController");

const router = express.Router();

/**
 * @route   POST /api/contact
 * @desc    Submit a contact message
 * @access  Public
 */
router.post(
  "/",
  [
    body("name").notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Please include a valid email"),
    body("subject").notEmpty().withMessage("Subject is required"),
    body("message").notEmpty().withMessage("Message is required"),
  ],
  async (req, res) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      await ContactMessageController.createMessage(req, res);
    } catch (err) {
      console.error("Contact message error:", err);
      res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

/**
 * @route   GET /api/contact
 * @desc    Get all contact messages
 * @access  Private (Admin)
 */
router.get("/", [auth, admin], ContactMessageController.getAllMessages);

/**
 * @route   GET /api/contact/:id
 * @desc    Get contact message by ID
 * @access  Private (Admin)
 */
router.get("/:id", [auth, admin], ContactMessageController.getMessageById);

/**
 * @route   PUT /api/contact/:id
 * @desc    Update contact message status
 * @access  Private (Admin)
 */
router.put("/:id", [auth, admin], ContactMessageController.updateMessage);

/**
 * @route   DELETE /api/contact/:id
 * @desc    Delete a contact message
 * @access  Private (Admin)
 */
router.delete("/:id", [auth, admin], ContactMessageController.deleteMessage);

/**
 * @route   GET /api/contact/stats
 * @desc    Get contact message statistics
 * @access  Private (Admin)
 */
router.get("/stats", [auth, admin], ContactMessageController.getMessageStats);

/**
 * @route   PUT /api/contact/:id/read
 * @desc    Mark message as read
 * @access  Private (Admin)
 */
router.put("/:id/read", [auth, admin], ContactMessageController.markAsRead);

/**
 * @route   PUT /api/contact/:id/replied
 * @desc    Mark message as replied
 * @access  Private (Admin)
 */
router.put(
  "/:id/replied",
  [auth, admin],
  ContactMessageController.markAsReplied
);

module.exports = router;
