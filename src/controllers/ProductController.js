const { Product, Category, ProductImage } = require("../models");
const { Op } = require("sequelize");
const { sequelize } = require("../config/database");
const path = require("path");
const fs = require("fs").promises;

class ProductController {
  // Get all products with pagination and filtering
  static async getAllProducts(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        search = "",
        category = "",
        sortBy = "id",
        sortOrder = "ASC",
      } = req.query;

      const offset = (page - 1) * limit;
      const whereClause = {};

      // Add search filter
      if (search) {
        whereClause[Op.or] = [
          { name: { [Op.iLike]: `%${search}%` } },
          { model_number: { [Op.iLike]: `%${search}%` } },
          { description: { [Op.iLike]: `%${search}%` } },
        ];
      }

      // Add category filter
      if (category && category !== "all") {
        whereClause.category_id = category;
      }

      const { count, rows: products } = await Product.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name", "slug"],
          },
          {
            model: ProductImage,
            as: "images",
            attributes: ["id", "image_url", "alt_text", "is_primary"],
          },
        ],
        order: [[sortBy, sortOrder]],
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          products,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit),
          },
        },
      });
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching products",
        error: error.message,
      });
    }
  }

  // Get single product by ID
  static async getProductById(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findByPk(id, {
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name", "slug"],
          },
          {
            model: ProductImage,
            as: "images",
            attributes: [
              "id",
              "image_url",
              "alt_text",
              "is_primary",
              "sort_order",
            ],
            order: [["sort_order", "ASC"]],
          },
        ],
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({
        success: false,
        message: "Error fetching product",
        error: error.message,
      });
    }
  }

  // Create new product
  static async createProduct(req, res) {
    try {
      const {
        name,
        model_number,
        description,
        features,
        specifications,
        price,
        category_id,
      } = req.body;

      // Auto-fix sequence before creating product
      await ProductController.fixProductSequenceInternal();

      // Generate slug from name
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      // Create product
      const product = await Product.create({
        name,
        model_number,
        slug,
        description,
        features,
        specifications:
          typeof specifications === "string"
            ? JSON.parse(specifications)
            : specifications,
        price: parseFloat(price),
        category_id: parseInt(category_id),
      });

      // Handle uploaded images
      if (req.files && req.files.length > 0) {
        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          const imageUrl = `/uploads/products/${file.filename}`;

          await ProductImage.create({
            product_id: product.id,
            image_url: imageUrl,
            alt_text: `${product.name} - Image ${i + 1}`,
            is_primary: i === 0,
            sort_order: i,
          });

          // Set main image for the first uploaded image
          if (i === 0) {
            await product.update({ main_image: imageUrl });
          }
        }
      }

      // Fetch the created product with associations
      const createdProduct = await Product.findByPk(product.id, {
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name", "slug"],
          },
          {
            model: ProductImage,
            as: "images",
            attributes: ["id", "image_url", "alt_text", "is_primary"],
          },
        ],
      });

      res.status(201).json({
        success: true,
        message: "Product created successfully",
        data: createdProduct,
      });
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({
        success: false,
        message: "Error creating product",
        error: error.message,
      });
    }
  }

  // Update product
  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const {
        name,
        model_number,
        description,
        features,
        specifications,
        price,
        category_id,
        is_active,
      } = req.body;

      const product = await Product.findByPk(id);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      // Generate new slug if name changed
      let slug = product.slug;
      if (name && name !== product.name) {
        slug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }

      // Update product
      await product.update({
        name: name || product.name,
        model_number: model_number || product.model_number,
        slug,
        description: description || product.description,
        features: features || product.features,
        specifications: specifications
          ? typeof specifications === "string"
            ? JSON.parse(specifications)
            : specifications
          : product.specifications,
        price: price ? parseFloat(price) : product.price,
        category_id: category_id ? parseInt(category_id) : product.category_id,
        is_active: is_active !== undefined ? is_active : product.is_active,
      });

      // Handle new uploaded images
      if (req.files && req.files.length > 0) {
        // Get current image count
        const currentImageCount = await ProductImage.count({
          where: { product_id: id },
        });

        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          const imageUrl = `/uploads/products/${file.filename}`;

          await ProductImage.create({
            product_id: id,
            image_url: imageUrl,
            alt_text: `${product.name} - Image ${currentImageCount + i + 1}`,
            is_primary: currentImageCount === 0 && i === 0,
            sort_order: currentImageCount + i,
          });

          // Set main image if this is the first image
          if (currentImageCount === 0 && i === 0) {
            await product.update({ main_image: imageUrl });
          }
        }
      }

      // Fetch updated product with associations
      const updatedProduct = await Product.findByPk(id, {
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name", "slug"],
          },
          {
            model: ProductImage,
            as: "images",
            attributes: ["id", "image_url", "alt_text", "is_primary"],
            order: [["sort_order", "ASC"]],
          },
        ],
      });

      res.json({
        success: true,
        message: "Product updated successfully",
        data: updatedProduct,
      });
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({
        success: false,
        message: "Error updating product",
        error: error.message,
      });
    }
  }

  // Reassign product IDs to maintain sequential order
  static async reassignProductIds() {
    try {
      console.log("Reassigning product IDs to maintain sequential order...");

      // Get all products ordered by current ID
      const products = await Product.findAll({
        order: [["id", "ASC"]],
        include: [
          {
            model: ProductImage,
            as: "images",
          },
        ],
      });

      console.log(`Found ${products.length} products to reassign`);
      console.log(
        "Current product IDs:",
        products.map((p) => p.id)
      );

      if (products.length === 0) {
        console.log("No products to reassign");
        return;
      }

      // Use a different approach: recreate products with new IDs
      await sequelize.transaction(async (transaction) => {
        // Create new products with sequential IDs
        for (let i = 0; i < products.length; i++) {
          const product = products[i];
          const newId = i + 1;

          // Create new product with new ID
          await sequelize.query(
            `
            INSERT INTO products (id, name, slug, main_image, model_number, description, features, specifications, price, is_active, category_id, created_at, updated_at)
            VALUES (${newId}, '${product.name.replace(
              /'/g,
              "''"
            )}', '${product.slug.replace(/'/g, "''")}', ${
              product.main_image
                ? `'${product.main_image.replace(/'/g, "''")}'`
                : "NULL"
            }, '${product.model_number.replace(/'/g, "''")}', ${
              product.description
                ? `'${product.description.replace(/'/g, "''")}'`
                : "NULL"
            }, ${
              product.features
                ? `'${product.features.replace(/'/g, "''")}'`
                : "NULL"
            }, ${
              product.specifications
                ? `'${JSON.stringify(product.specifications).replace(
                    /'/g,
                    "''"
                  )}'`
                : "NULL"
            }, ${product.price || "NULL"}, ${product.is_active}, ${
              product.category_id || "NULL"
            }, '${product.created_at}', '${product.updated_at}')
          `,
            { transaction }
          );

          // Update product images to use new product ID
          if (product.images && product.images.length > 0) {
            for (const image of product.images) {
              await sequelize.query(
                `
                UPDATE product_images 
                SET product_id = ${newId}
                WHERE product_id = ${product.id}
              `,
                { transaction }
              );
            }
          }
        }

        // Delete old products
        for (const product of products) {
          await sequelize.query(
            `
            DELETE FROM products WHERE id = ${product.id}
          `,
            { transaction }
          );
        }
      });

      // Reset the sequence to the next available ID
      const nextId = products.length + 1;
      await sequelize.query(
        `SELECT setval('products_id_seq', ${nextId}, false)`
      );

      console.log(`Product IDs reassigned. Next product will get ID ${nextId}`);
    } catch (error) {
      console.error("Error reassigning product IDs:", error);
      throw error;
    }
  }

  // Delete product
  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findByPk(id, {
        include: [
          {
            model: ProductImage,
            as: "images",
          },
        ],
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      // Delete associated images from filesystem
      if (product.images && product.images.length > 0) {
        for (const image of product.images) {
          try {
            const imagePath = path.join(
              __dirname,
              "../../public",
              image.image_url
            );
            await fs.unlink(imagePath);
          } catch (fileError) {
            console.warn("Could not delete image file:", image.image_url);
          }
        }
      }

      // Delete product images from database
      await ProductImage.destroy({
        where: { product_id: id },
      });

      // Delete product
      await product.destroy();

      // Reassign IDs to maintain sequential order
      await ProductController.reassignProductIds();

      res.json({
        success: true,
        message: "Product deleted successfully and IDs reassigned",
      });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({
        success: false,
        message: "Error deleting product",
        error: error.message,
      });
    }
  }

  // Delete product image
  static async deleteProductImage(req, res) {
    try {
      const { productId, imageId } = req.params;

      const image = await ProductImage.findOne({
        where: {
          id: imageId,
          product_id: productId,
        },
      });

      if (!image) {
        return res.status(404).json({
          success: false,
          message: "Image not found",
        });
      }

      // Delete image file
      try {
        const imagePath = path.join(__dirname, "../../public", image.image_url);
        await fs.unlink(imagePath);
      } catch (fileError) {
        console.warn("Could not delete image file:", image.image_url);
      }

      // Delete image record
      await image.destroy();

      // If this was the main image, update product main_image
      if (image.is_primary) {
        const remainingImages = await ProductImage.findAll({
          where: { product_id: productId },
          order: [["sort_order", "ASC"]],
          limit: 1,
        });

        const product = await Product.findByPk(productId);
        if (remainingImages.length > 0) {
          await product.update({ main_image: remainingImages[0].image_url });
          await remainingImages[0].update({ is_primary: true });
        } else {
          await product.update({ main_image: null });
        }
      }

      res.json({
        success: true,
        message: "Image deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting image:", error);
      res.status(500).json({
        success: false,
        message: "Error deleting image",
        error: error.message,
      });
    }
  }

  // Internal method to fix product sequence (no req/res)
  static async fixProductSequenceInternal() {
    try {
      // Get the current maximum ID from the products table
      const [maxIdResult] = await sequelize.query(
        "SELECT COALESCE(MAX(id), 0) as max_id FROM products"
      );
      const maxId = maxIdResult[0].max_id;

      // Reset the sequence to the next value after the maximum ID
      const nextId = maxId + 1;
      await sequelize.query(
        `SELECT setval('products_id_seq', ${nextId}, false)`
      );

      console.log(
        `Product sequence auto-fixed: max ID ${maxId}, next ID ${nextId}`
      );
    } catch (error) {
      console.error("Error auto-fixing product sequence:", error);
      throw error;
    }
  }

  // Fix product sequence (API endpoint)
  static async fixProductSequence(req, res) {
    try {
      console.log("Fixing product sequence...");

      await ProductController.fixProductSequenceInternal();

      res.json({
        success: true,
        message: "Product sequence fixed successfully",
      });
    } catch (error) {
      console.error("Error fixing product sequence:", error);
      res.status(500).json({
        success: false,
        message: "Error fixing product sequence",
        error: error.message,
      });
    }
  }
}

module.exports = ProductController;
