const { ContactMessage } = require("../models");
const { Op } = require("sequelize");

class ContactMessageController {
  // Get all contact messages (admin only)
  static async getAllMessages(req, res) {
    try {
      const { page = 1, limit = 10, status = "", search = "" } = req.query;
      const offset = (page - 1) * limit;

      const whereClause = {};

      // Add status filter
      if (status && status !== "all") {
        whereClause.status = status;
      }

      // Add search filter
      if (search) {
        whereClause[Op.or] = [
          { name: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
          { subject: { [Op.iLike]: `%${search}%` } },
          { message: { [Op.iLike]: `%${search}%` } },
        ];
      }

      const { count, rows: messages } = await ContactMessage.findAndCountAll({
        where: whereClause,
        order: [["id", "DESC"]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          messages,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit),
          },
        },
      });
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching messages",
        error: error.message,
      });
    }
  }

  // Get message by ID (admin only)
  static async getMessageById(req, res) {
    try {
      const { id } = req.params;

      const message = await ContactMessage.findByPk(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: "Message not found",
        });
      }

      // Mark as read if it's unread
      if (message.status === "unread") {
        await message.update({ status: "read" });
      }

      res.json({
        success: true,
        data: message,
      });
    } catch (error) {
      console.error("Error fetching message:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching message",
        error: error.message,
      });
    }
  }

  // Create new contact message (public)
  static async createMessage(req, res) {
    try {
      const { name, email, phone, subject, message } = req.body;

      console.log("Creating contact message with data:", {
        name,
        email,
        phone,
        subject,
        message,
      });

      // Get client IP and user agent
      const ip_address = req.ip || req.connection.remoteAddress;
      const user_agent = req.get("User-Agent");

      const contactMessage = await ContactMessage.create({
        name,
        email,
        phone: phone || null,
        subject,
        message,
        status: "unread",
        ip_address,
        user_agent,
      });

      console.log(
        "Contact message created successfully with ID:",
        contactMessage.id
      );

      res.status(201).json({
        success: true,
        message:
          "Your message has been sent successfully. We will get back to you soon.",
        data: {
          id: contactMessage.id,
          name: contactMessage.name,
          email: contactMessage.email,
          subject: contactMessage.subject,
        },
      });
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({
        success: false,
        message: "Error sending message",
        error: error.message,
      });
    }
  }

  // Update message status (admin only)
  static async updateMessage(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const message = await ContactMessage.findByPk(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: "Message not found",
        });
      }

      // Validate status
      const validStatuses = ["unread", "read", "replied"];
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status. Must be one of: unread, read, replied",
        });
      }

      await message.update({
        status: status || message.status,
      });

      res.json({
        success: true,
        message: "Message updated successfully",
        data: message,
      });
    } catch (error) {
      console.error("Error updating message:", error);
      res.status(500).json({
        success: false,
        message: "Error updating message",
        error: error.message,
      });
    }
  }

  // Delete message (admin only)
  static async deleteMessage(req, res) {
    try {
      const { id } = req.params;

      const message = await ContactMessage.findByPk(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: "Message not found",
        });
      }

      await message.destroy();

      res.json({
        success: true,
        message: "Message deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting message:", error);
      res.status(500).json({
        success: false,
        message: "Error deleting message",
        error: error.message,
      });
    }
  }

  // Get message statistics (admin only)
  static async getMessageStats(req, res) {
    try {
      const totalMessages = await ContactMessage.count();
      const unreadMessages = await ContactMessage.count({
        where: { status: "unread" },
      });
      const readMessages = await ContactMessage.count({
        where: { status: "read" },
      });
      const repliedMessages = await ContactMessage.count({
        where: { status: "replied" },
      });

      // Get recent messages (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const recentMessages = await ContactMessage.count({
        where: {
          created_at: {
            [Op.gte]: sevenDaysAgo,
          },
        },
      });

      res.json({
        success: true,
        data: {
          total: totalMessages,
          unread: unreadMessages,
          read: readMessages,
          replied: repliedMessages,
          recent: recentMessages,
        },
      });
    } catch (error) {
      console.error("Error fetching message stats:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching message statistics",
        error: error.message,
      });
    }
  }

  // Mark message as read (admin only)
  static async markAsRead(req, res) {
    try {
      const { id } = req.params;

      const message = await ContactMessage.findByPk(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: "Message not found",
        });
      }

      await message.update({ status: "read" });

      res.json({
        success: true,
        message: "Message marked as read",
        data: message,
      });
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({
        success: false,
        message: "Error marking message as read",
        error: error.message,
      });
    }
  }

  // Mark message as replied (admin only)
  static async markAsReplied(req, res) {
    try {
      const { id } = req.params;

      const message = await ContactMessage.findByPk(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: "Message not found",
        });
      }

      await message.update({ status: "replied" });

      res.json({
        success: true,
        message: "Message marked as replied",
        data: message,
      });
    } catch (error) {
      console.error("Error marking message as replied:", error);
      res.status(500).json({
        success: false,
        message: "Error marking message as replied",
        error: error.message,
      });
    }
  }
}

module.exports = ContactMessageController;
