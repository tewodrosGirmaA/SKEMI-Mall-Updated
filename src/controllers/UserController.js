const { User } = require("../models");
const { Op } = require("sequelize");

class UserController {
  // Get all users (admin only)
  static async getAllUsers(req, res) {
    try {
      const { page = 1, limit = 10, search = "", role = "" } = req.query;
      const offset = (page - 1) * limit;

      const whereClause = {};

      // Add search filter
      if (search) {
        whereClause[Op.or] = [
          { username: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
          { first_name: { [Op.iLike]: `%${search}%` } },
          { last_name: { [Op.iLike]: `%${search}%` } },
        ];
      }

      // Add role filter
      if (role) {
        whereClause.is_admin = role === "admin";
      }

      const { count, rows: users } = await User.findAndCountAll({
        where: whereClause,
        attributes: { exclude: ["password"] },
        order: [["id", "ASC"]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      // Transform users to include computed fields
      const transformedUsers = users.map((user) => {
        const userData = user.toJSON();
        return {
          ...userData,
          name:
            `${userData.first_name || ""} ${userData.last_name || ""}`.trim() ||
            userData.username,
          role: userData.is_admin ? "admin" : "user",
        };
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          users: transformedUsers,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit),
          },
        },
      });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching users",
        error: error.message,
      });
    }
  }

  // Get user by ID
  static async getUserById(req, res) {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id, {
        attributes: { exclude: ["password"] },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching user",
        error: error.message,
      });
    }
  }

  // Create new user (admin only)
  static async createUser(req, res) {
    try {
      const {
        username,
        email,
        password,
        first_name,
        last_name,
        phone,
        is_admin = false,
        newsletter_subscribed = false,
      } = req.body;

      // Check if username already exists
      const existingUsername = await User.findOne({ where: { username } });
      if (existingUsername) {
        return res.status(400).json({
          success: false,
          message: "Username already exists",
        });
      }

      // Check if email already exists
      const existingEmail = await User.findOne({ where: { email } });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: "Email already exists",
        });
      }

      const user = await User.create({
        username,
        email,
        password,
        first_name,
        last_name,
        phone,
        is_admin,
        newsletter_subscribed,
      });

      // Return user without password
      const userResponse = user.toJSON();
      delete userResponse.password;

      res.status(201).json({
        success: true,
        message: "User created successfully",
        data: userResponse,
      });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({
        success: false,
        message: "Error creating user",
        error: error.message,
      });
    }
  }

  // Update user
  static async updateUser(req, res) {
    try {
      const { id } = req.params;
      const {
        username,
        email,
        password,
        first_name,
        last_name,
        phone,
        is_admin,
        newsletter_subscribed,
      } = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Check if username is being changed and if it already exists
      if (username && username !== user.username) {
        const existingUsername = await User.findOne({
          where: { username, id: { [Op.ne]: id } },
        });
        if (existingUsername) {
          return res.status(400).json({
            success: false,
            message: "Username already exists",
          });
        }
      }

      // Check if email is being changed and if it already exists
      if (email && email !== user.email) {
        const existingEmail = await User.findOne({
          where: { email, id: { [Op.ne]: id } },
        });
        if (existingEmail) {
          return res.status(400).json({
            success: false,
            message: "Email already exists",
          });
        }
      }

      // Prepare update data
      const updateData = {
        username: username || user.username,
        email: email || user.email,
        first_name: first_name !== undefined ? first_name : user.first_name,
        last_name: last_name !== undefined ? last_name : user.last_name,
        phone: phone !== undefined ? phone : user.phone,
        is_admin: is_admin !== undefined ? is_admin : user.is_admin,
        newsletter_subscribed:
          newsletter_subscribed !== undefined
            ? newsletter_subscribed
            : user.newsletter_subscribed,
      };

      // Only update password if provided
      if (password) {
        updateData.password = password;
      }

      await user.update(updateData);

      // Return user without password
      const userResponse = user.toJSON();
      delete userResponse.password;

      res.json({
        success: true,
        message: "User updated successfully",
        data: userResponse,
      });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({
        success: false,
        message: "Error updating user",
        error: error.message,
      });
    }
  }

  // Delete user
  static async deleteUser(req, res) {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Prevent deleting the current admin user
      if (req.user.id === parseInt(id)) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete your own account",
        });
      }

      await user.destroy();

      res.json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({
        success: false,
        message: "Error deleting user",
        error: error.message,
      });
    }
  }

  // Get current user profile
  static async getCurrentUser(req, res) {
    try {
      const user = await User.findByPk(req.user.id, {
        attributes: { exclude: ["password"] },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      console.error("Error fetching current user:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching user profile",
        error: error.message,
      });
    }
  }

  // Update current user profile
  static async updateCurrentUser(req, res) {
    try {
      const { first_name, last_name, phone, newsletter_subscribed } = req.body;

      const user = await User.findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      await user.update({
        first_name: first_name !== undefined ? first_name : user.first_name,
        last_name: last_name !== undefined ? last_name : user.last_name,
        phone: phone !== undefined ? phone : user.phone,
        newsletter_subscribed:
          newsletter_subscribed !== undefined
            ? newsletter_subscribed
            : user.newsletter_subscribed,
      });

      // Return user without password
      const userResponse = user.toJSON();
      delete userResponse.password;

      res.json({
        success: true,
        message: "Profile updated successfully",
        data: userResponse,
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({
        success: false,
        message: "Error updating profile",
        error: error.message,
      });
    }
  }

  // Toggle user status (admin only)
  static async toggleUserStatus(req, res) {
    try {
      const { id } = req.params;
      const { is_active } = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Prevent deactivating the current admin user
      if (req.user.id === parseInt(id) && !is_active) {
        return res.status(400).json({
          success: false,
          message: "Cannot deactivate your own account",
        });
      }

      await user.update({ is_active });

      // Return user without password
      const userResponse = user.toJSON();
      delete userResponse.password;

      res.json({
        success: true,
        message: "User status updated successfully",
        data: userResponse,
      });
    } catch (error) {
      console.error("Error toggling user status:", error);
      res.status(500).json({
        success: false,
        message: "Error updating user status",
        error: error.message,
      });
    }
  }
}

module.exports = UserController;
