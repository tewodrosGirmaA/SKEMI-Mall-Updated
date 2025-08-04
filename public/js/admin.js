/**
 * SKMEI Watch Clone - Enhanced Admin Dashboard JavaScript
 */

document.addEventListener("DOMContentLoaded", function () {
  // Check if user is logged in
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token && !window.location.href.includes("/admin/login")) {
    window.location.href = "/admin/login";
    return;
  }

  // Initialize Bootstrap tooltips
  const tooltipTriggerList = [].slice.call(
    document.querySelectorAll('[data-bs-toggle="tooltip"]')
  );
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });

  // Initialize Bootstrap popovers
  const popoverTriggerList = [].slice.call(
    document.querySelectorAll('[data-bs-toggle="popover"]')
  );
  popoverTriggerList.map(function (popoverTriggerEl) {
    return new bootstrap.Popover(popoverTriggerEl);
  });

  // Load products dynamically
  function loadProducts(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const url = `/api/products${queryParams ? "?" + queryParams : ""}`;

    fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          updateProductsTable(data.products);
        } else {
          console.error("Error loading products:", data.message);
        }
      })
      .catch((error) => {
        console.error("Error loading products:", error);
      });
  }

  // Update products table
  function updateProductsTable(products) {
    const tbody = document.querySelector("table tbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    products.forEach((product) => {
      const row = document.createElement("tr");
      row.innerHTML = `
                <td>${product.id}</td>
                <td>
                    <img src="${
                      product.primary_image || "/images/placeholder.jpg"
                    }" 
                         alt="Product" class="img-thumbnail" width="50">
                </td>
                <td>${product.name}</td>
                <td>${product.Category ? product.Category.name : "N/A"}</td>
                <td>${product.model_number}</td>
                <td>${new Date(product.createdAt).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-sm btn-primary edit-product" data-id="${
                      product.id
                    }">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger delete-product" data-id="${
                      product.id
                    }">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="btn btn-sm btn-info view-product" data-id="${
                      product.id
                    }">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            `;
      tbody.appendChild(row);
    });

    // Re-attach event listeners
    attachProductEventListeners();
  }

  // Attach event listeners to product buttons
  function attachProductEventListeners() {
    // Delete product buttons
    document.querySelectorAll(".delete-product").forEach((btn) => {
      btn.addEventListener("click", function () {
        const productId = this.getAttribute("data-id");
        showDeleteConfirmation(productId);
      });
    });

    // Edit product buttons
    document.querySelectorAll(".edit-product").forEach((btn) => {
      btn.addEventListener("click", function () {
        const productId = this.getAttribute("data-id");
        editProduct(productId);
      });
    });

    // View product buttons
    document.querySelectorAll(".view-product").forEach((btn) => {
      btn.addEventListener("click", function () {
        const productId = this.getAttribute("data-id");
        viewProduct(productId);
      });
    });
  }

  // Show delete confirmation
  function showDeleteConfirmation(productId) {
    const deleteModal = new bootstrap.Modal(
      document.getElementById("deleteConfirmModal")
    );
    deleteModal.show();

    document.getElementById("confirmDeleteBtn").onclick = function () {
      deleteProduct(productId);
    };
  }

  // Delete product
  function deleteProduct(productId) {
    fetch(`/api/products/${productId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          const modal = bootstrap.Modal.getInstance(
            document.getElementById("deleteConfirmModal")
          );
          modal.hide();

          // Show success notification
          showNotification("Product deleted successfully!", "success");

          // Reload products
          loadProducts();
        } else {
          showNotification(data.message || "Error deleting product", "error");
        }
      })
      .catch((error) => {
        console.error("Error:", error);
        showNotification("Error deleting product", "error");
      });
  }

  // Edit product
  function editProduct(productId) {
    fetch(`/api/products/${productId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          populateEditForm(data.product);
          const modal = new bootstrap.Modal(
            document.getElementById("editProductModal")
          );
          modal.show();
        } else {
          showNotification("Error loading product details", "error");
        }
      })
      .catch((error) => {
        console.error("Error:", error);
        showNotification("Error loading product details", "error");
      });
  }

  // View product
  function viewProduct(productId) {
    window.open(`/products/view/${productId}`, "_blank");
  }

  // Populate edit form
  function populateEditForm(product) {
    document.getElementById("editProductId").value = product.id;
    document.getElementById("editProductName").value = product.name;
    document.getElementById("editProductModel").value = product.model_number;
    document.getElementById("editProductCategory").value = product.category_id;
    document.getElementById("editProductPrice").value = product.price || "";
    document.getElementById("editProductDescription").value =
      product.description;
    document.getElementById("editProductFeatures").value =
      product.features || "";

    // Populate specifications
    const editSpecContainer = document.getElementById(
      "editSpecificationsContainer"
    );
    editSpecContainer.innerHTML = "";

    if (product.specifications) {
      const specs =
        typeof product.specifications === "string"
          ? JSON.parse(product.specifications)
          : product.specifications;

      Object.entries(specs).forEach(([key, value]) => {
        addSpecificationRow(editSpecContainer, key, value);
      });
    }
  }

  // Add specification row
  function addSpecificationRow(container, key = "", value = "") {
    const newRow = document.createElement("div");
    newRow.className = "row mb-2 specification-row";
    newRow.innerHTML = `
            <div class="col-md-5">
                <input type="text" class="form-control" name="spec_keys[]" 
                       placeholder="Key (e.g., Water Resistance)" value="${key}">
            </div>
            <div class="col-md-5">
                <input type="text" class="form-control" name="spec_values[]" 
                       placeholder="Value (e.g., 30m)" value="${value}">
            </div>
            <div class="col-md-2">
                <button type="button" class="btn btn-outline-danger remove-spec">Remove</button>
            </div>
        `;
    container.appendChild(newRow);

    // Add event listener to remove button
    newRow.querySelector(".remove-spec").addEventListener("click", function () {
      newRow.remove();
    });
  }

  // Show notification
  function showNotification(message, type = "info") {
    // Create notification element
    const notification = document.createElement("div");
    notification.className = `alert alert-${
      type === "error" ? "danger" : type
    } alert-dismissible fade show position-fixed`;
    notification.style.cssText =
      "top: 20px; right: 20px; z-index: 9999; min-width: 300px;";
    notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 5000);
  }

  // Add Product Form Handling
  const addProductForm = document.getElementById("addProductForm");
  const saveProductBtn = document.getElementById("saveProductBtn");

  if (saveProductBtn) {
    saveProductBtn.addEventListener("click", function () {
      if (addProductForm.checkValidity()) {
        const formData = new FormData(addProductForm);

        // Convert specifications to JSON object
        const specKeys = formData.getAll("spec_keys[]");
        const specValues = formData.getAll("spec_values[]");
        const specifications = {};

        specKeys.forEach((key, index) => {
          if (key.trim() !== "" && specValues[index].trim() !== "") {
            specifications[key.trim()] = specValues[index].trim();
          }
        });

        // Add specifications as JSON string
        formData.append("specifications", JSON.stringify(specifications));

        // Show loading state
        saveProductBtn.disabled = true;
        saveProductBtn.innerHTML =
          '<i class="fas fa-spinner fa-spin"></i> Saving...';

        // Send form data to server
        fetch("/api/products", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        })
          .then((response) => response.json())
          .then((data) => {
            if (data.success) {
              // Show success message
              showNotification("Product added successfully!", "success");

              // Close modal and reset form
              const modal = bootstrap.Modal.getInstance(
                document.getElementById("addProductModal")
              );
              modal.hide();
              addProductForm.reset();

              // Reload products
              loadProducts();
            } else {
              showNotification(data.message || "Error adding product", "error");
            }
          })
          .catch((error) => {
            console.error("Error:", error);
            showNotification("Error adding product", "error");
          })
          .finally(() => {
            // Reset button state
            saveProductBtn.disabled = false;
            saveProductBtn.innerHTML = "Save Product";
          });
      } else {
        // Trigger HTML5 validation
        addProductForm.reportValidity();
      }
    });
  }

  // Add Specification Button
  const addSpecificationBtn = document.getElementById("addSpecification");
  const specificationsContainer = document.getElementById(
    "specificationsContainer"
  );

  if (addSpecificationBtn && specificationsContainer) {
    addSpecificationBtn.addEventListener("click", function () {
      addSpecificationRow(specificationsContainer);
    });
  }

  // Remove Specification Button (event delegation)
  document.addEventListener("click", function (e) {
    if (e.target && e.target.classList.contains("remove-spec")) {
      e.target.closest(".specification-row").remove();
    }
  });

  // Filter Products
  const filterButton = document.getElementById("filterButton");

  if (filterButton) {
    filterButton.addEventListener("click", function () {
      const categoryFilter = document.getElementById("categoryFilter").value;
      const sortFilter = document.getElementById("sortFilter").value;
      const searchInput = document.querySelector(
        'input[placeholder="Search products..."]'
      ).value;

      const filters = {};
      if (categoryFilter) filters.category = categoryFilter;
      if (sortFilter) filters.sort = sortFilter;
      if (searchInput) filters.search = searchInput;

      loadProducts(filters);
    });
  }

  // Real-time search
  const searchInput = document.querySelector(
    'input[placeholder="Search products..."]'
  );
  if (searchInput) {
    let searchTimeout;
    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        const filters = { search: this.value };
        loadProducts(filters);
      }, 500);
    });
  }

  // Logout functionality
  const logoutLink = document.querySelector('a[href="/admin/logout"]');

  if (logoutLink) {
    logoutLink.addEventListener("click", function (e) {
      e.preventDefault();

      // Clear tokens
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");

      // Redirect to login page
      window.location.href = "/admin/login";
    });
  }

  // Load products on page load
  if (window.location.pathname.includes("/admin/products")) {
    loadProducts();
  }
});

// Edit Add Specification Button
const editAddSpecificationBtn = document.getElementById("editAddSpecification");
const editSpecificationsContainer = document.getElementById(
  "editSpecificationsContainer"
);

if (editAddSpecificationBtn && editSpecificationsContainer) {
  editAddSpecificationBtn.addEventListener("click", function () {
    addSpecificationRow(editSpecificationsContainer);
  });
}

// Update Product Form Handling
const editProductForm = document.getElementById("editProductForm");
const updateProductBtn = document.getElementById("updateProductBtn");

if (updateProductBtn) {
  updateProductBtn.addEventListener("click", function () {
    if (editProductForm.checkValidity()) {
      const formData = new FormData(editProductForm);
      const productId = document.getElementById("editProductId").value;

      // Convert specifications to JSON object
      const specKeys = formData.getAll("spec_keys[]");
      const specValues = formData.getAll("spec_values[]");
      const specifications = {};

      specKeys.forEach((key, index) => {
        if (key.trim() !== "" && specValues[index].trim() !== "") {
          specifications[key.trim()] = specValues[index].trim();
        }
      });

      // Add specifications as JSON string
      formData.append("specifications", JSON.stringify(specifications));

      // Show loading state
      updateProductBtn.disabled = true;
      updateProductBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Updating...';

      // Send form data to server
      fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.success) {
            // Show success message
            showNotification("Product updated successfully!", "success");

            // Close modal and reset form
            const modal = bootstrap.Modal.getInstance(
              document.getElementById("editProductModal")
            );
            modal.hide();
            editProductForm.reset();

            // Reload products
            loadProducts();
          } else {
            showNotification(data.message || "Error updating product", "error");
          }
        })
        .catch((error) => {
          console.error("Error:", error);
          showNotification("Error updating product", "error");
        })
        .finally(() => {
          // Reset button state
          updateProductBtn.disabled = false;
          updateProductBtn.innerHTML = "Update Product";
        });
    } else {
      // Trigger HTML5 validation
      editProductForm.reportValidity();
    }
  });
}
