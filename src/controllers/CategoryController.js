const { Category, Product } = require("../models");
const { Op } = require("sequelize");
const { sequelize } = require("../config/database");

class CategoryController {
  // Get all categories
  static async getAllCategories(req, res) {
    try {
      const { active } = req.query;

      const whereClause = {};
      if (active !== undefined) {
        whereClause.is_active = active === "true";
      }

      const categories = await Category.findAll({
        where: whereClause,
        order: [["id", "ASC"]],
        include: [
          {
            model: Product,
            as: "products",
            attributes: ["id"],
            where: { is_active: true },
            required: false,
          },
        ],
      });

      // Add product count to each category
      const categoriesWithCount = categories.map((category) => {
        const categoryData = category.toJSON();
        categoryData.product_count = category.products
          ? category.products.length
          : 0;
        delete categoryData.products;
        return categoryData;
      });

      res.json({
        success: true,
        data: categoriesWithCount,
      });
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching categories",
        error: error.message,
      });
    }
  }

  // Get single category by ID
  static async getCategoryById(req, res) {
    try {
      const { id } = req.params;

      const category = await Category.findByPk(id, {
        include: [
          {
            model: Product,
            as: "products",
            attributes: ["id", "name", "slug", "model_number", "main_image"],
          },
        ],
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      res.json({
        success: true,
        data: category,
      });
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching category",
        error: error.message,
      });
    }
  }

  // Create new category
  static async createCategory(req, res) {
    try {
      const { name, description, image_url, sort_order } = req.body;

      // Generate slug from name
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      // Check if slug already exists
      const existingCategory = await Category.findOne({ where: { slug } });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "A category with this name already exists",
        });
      }

      const category = await Category.create({
        name,
        slug,
        description,
        image_url,
        sort_order: sort_order || 0,
        is_active: true,
      });

      res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category,
      });
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({
        success: false,
        message: "Error creating category",
        error: error.message,
      });
    }
  }

  // Update category
  static async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { name, description, image_url, sort_order, is_active } = req.body;

      const category = await Category.findByPk(id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      // Generate new slug if name changed
      let slug = category.slug;
      if (name && name !== category.name) {
        slug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

        // Check if new slug already exists
        const existingCategory = await Category.findOne({
          where: { slug, id: { [Op.ne]: id } },
        });
        if (existingCategory) {
          return res.status(400).json({
            success: false,
            message: "A category with this name already exists",
          });
        }
      }

      await category.update({
        name: name || category.name,
        slug,
        description:
          description !== undefined ? description : category.description,
        image_url: image_url !== undefined ? image_url : category.image_url,
        sort_order: sort_order !== undefined ? sort_order : category.sort_order,
        is_active: is_active !== undefined ? is_active : category.is_active,
      });

      res.json({
        success: true,
        message: "Category updated successfully",
        data: category,
      });
    } catch (error) {
      console.error("Error updating category:", error);
      res.status(500).json({
        success: false,
        message: "Error updating category",
        error: error.message,
      });
    }
  }

  // Reassign category IDs to maintain sequential order
  static async reassignCategoryIds() {
    try {
      console.log("Reassigning category IDs to maintain sequential order...");

      // Get all categories ordered by current ID
      const categories = await Category.findAll({
        order: [["id", "ASC"]],
      });

      console.log(`Found ${categories.length} categories to reassign`);
      console.log(
        "Current category IDs:",
        categories.map((c) => c.id)
      );

      if (categories.length === 0) {
        console.log("No categories to reassign");
        return;
      }

      // Use a different approach: recreate categories with new IDs
      await sequelize.transaction(async (transaction) => {
        // Create new categories with sequential IDs
        for (let i = 0; i < categories.length; i++) {
          const category = categories[i];
          const newId = i + 1;

          // Create new category with new ID
          await sequelize.query(
            `
            INSERT INTO categories (id, name, slug, description, image_url, sort_order, is_active, created_at, updated_at)
            VALUES (${newId}, '${category.name.replace(
              /'/g,
              "''"
            )}', '${category.slug.replace(/'/g, "''")}', ${
              category.description
                ? `'${category.description.replace(/'/g, "''")}'`
                : "NULL"
            }, ${
              category.image_url
                ? `'${category.image_url.replace(/'/g, "''")}'`
                : "NULL"
            }, ${category.sort_order || 0}, ${category.is_active}, '${
              category.created_at
            }', '${category.updated_at}')
          `,
            { transaction }
          );

          // Update products to use new category ID
          await sequelize.query(
            `
            UPDATE products 
            SET category_id = ${newId}
            WHERE category_id = ${category.id}
          `,
            { transaction }
          );
        }

        // Delete old categories
        for (const category of categories) {
          await sequelize.query(
            `
            DELETE FROM categories WHERE id = ${category.id}
          `,
            { transaction }
          );
        }
      });

      // Reset the sequence to the next available ID
      const nextId = categories.length + 1;
      await sequelize.query(
        `SELECT setval('categories_id_seq', ${nextId}, false)`
      );

      console.log(
        `Category IDs reassigned. Next category will get ID ${nextId}`
      );
    } catch (error) {
      console.error("Error reassigning category IDs:", error);
      throw error;
    }
  }

  // Delete category
  static async deleteCategory(req, res) {
    try {
      const { id } = req.params;

      const category = await Category.findByPk(id, {
        include: [
          {
            model: Product,
            as: "products",
            attributes: ["id"],
          },
        ],
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      // Check if category has products
      if (category.products && category.products.length > 0) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot delete category that has products. Please remove or reassign products first.",
        });
      }

      await category.destroy();

      res.json({
        success: true,
        message: "Category deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({
        success: false,
        message: "Error deleting category",
        error: error.message,
      });
    }
  }
}

module.exports = CategoryController;
