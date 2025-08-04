/**
 * SKMEI Watch Clone - Enhanced Main JavaScript File
 */

document.addEventListener("DOMContentLoaded", function () {
  // Initialize user authentication state
  initializeUserAuth();

  // Initialize smooth navigation
  initializeSmoothNavigation();

  // Initialize Bootstrap components
  initializeBootstrapComponents();

  // Initialize page-specific functionality
  initializePageFunctionality();
});

// User Authentication Functions
function initializeUserAuth() {
  const userToken =
    localStorage.getItem("userToken") || sessionStorage.getItem("userToken");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  updateUserInterface(userToken, user);
}

function updateUserInterface(token, user) {
  const loginLink = document.querySelector('a[href*="login"]');
  const userInfo = document.querySelector(".user-info");

  if (token && user.id) {
    // User is logged in
    if (loginLink) {
      loginLink.innerHTML = `<i class="fas fa-user me-1"></i> ${
        user.first_name || user.username
      }`;
      loginLink.href = "#";
      loginLink.addEventListener("click", showUserMenu);
    }

    // Show user-specific content
    showUserContent(user);
  } else {
    // User is not logged in
    if (loginLink) {
      loginLink.innerHTML = '<i class="fas fa-user me-1"></i> Login / Register';
      loginLink.href = "/login";
    }
  }
}

function showUserMenu(e) {
  e.preventDefault();

  // Create user dropdown menu
  const dropdown = document.createElement("div");
  dropdown.className = "dropdown-menu show position-absolute";
  dropdown.style.cssText = "top: 100%; right: 0; z-index: 1000;";
  dropdown.innerHTML = `
        <a class="dropdown-item" href="/profile"><i class="fas fa-user me-2"></i>My Profile</a>
        <a class="dropdown-item" href="/orders"><i class="fas fa-shopping-bag me-2"></i>My Orders</a>
        <a class="dropdown-item" href="/wishlist"><i class="fas fa-heart me-2"></i>Wishlist</a>
        <div class="dropdown-divider"></div>
        <a class="dropdown-item" href="#" onclick="logout()"><i class="fas fa-sign-out-alt me-2"></i>Logout</a>
    `;

  // Remove existing dropdown
  const existingDropdown = document.querySelector(".user-dropdown");
  if (existingDropdown) {
    existingDropdown.remove();
  }

  // Add dropdown to page
  dropdown.className += " user-dropdown";
  e.target.parentNode.style.position = "relative";
  e.target.parentNode.appendChild(dropdown);

  // Close dropdown when clicking outside
  setTimeout(() => {
    document.addEventListener("click", function closeDropdown(event) {
      if (!dropdown.contains(event.target)) {
        dropdown.remove();
        document.removeEventListener("click", closeDropdown);
      }
    });
  }, 100);
}

function logout() {
  localStorage.removeItem("userToken");
  sessionStorage.removeItem("userToken");
  localStorage.removeItem("user");

  // Show logout notification
  showNotification("You have been logged out successfully", "info");

  // Redirect to home page
  setTimeout(() => {
    window.location.href = "/";
  }, 1000);
}

function showUserContent(user) {
  // Show personalized content based on user
  const welcomeMessage = document.querySelector(".welcome-message");
  if (welcomeMessage) {
    welcomeMessage.textContent = `Welcome back, ${
      user.first_name || user.username
    }!`;
  }
}

// Smooth Navigation Functions
function initializeSmoothNavigation() {
  // Intercept product links for smooth navigation
  document.addEventListener("click", function (e) {
    const link = e.target.closest('a[href*="/products/"]');
    if (link && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      navigateToProduct(link.href);
    }
  });

  // Handle browser back/forward buttons
  window.addEventListener("popstate", function (e) {
    if (e.state && e.state.page === "product") {
      loadProductContent(e.state.url, false);
    }
  });
}

function navigateToProduct(url) {
  // Add loading state
  showLoadingState();

  // Update browser history
  history.pushState({ page: "product", url: url }, "", url);

  // Load product content
  loadProductContent(url, true);
}

function loadProductContent(url, addToHistory = true) {
  fetch(url, {
    headers: {
      "X-Requested-With": "XMLHttpRequest",
    },
  })
    .then((response) => response.text())
    .then((html) => {
      // Parse the response to get the main content
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");
      const newContent =
        doc.querySelector("main") || doc.querySelector(".main-content");

      if (newContent) {
        // Update the main content area
        const currentMain =
          document.querySelector("main") ||
          document.querySelector(".main-content");
        if (currentMain) {
          // Smooth transition
          currentMain.style.opacity = "0";
          setTimeout(() => {
            currentMain.innerHTML = newContent.innerHTML;
            currentMain.style.opacity = "1";

            // Reinitialize page functionality
            initializePageFunctionality();

            // Update page title
            document.title = doc.title;

            // Scroll to top
            window.scrollTo({ top: 0, behavior: "smooth" });
          }, 300);
        }
      }

      hideLoadingState();
    })
    .catch((error) => {
      console.error("Navigation error:", error);
      hideLoadingState();

      // Fallback to normal navigation
      window.location.href = url;
    });
}

function showLoadingState() {
  // Create loading overlay
  const loading = document.createElement("div");
  loading.id = "loading-overlay";
  loading.className =
    "position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center";
  loading.style.cssText = "background: rgba(255,255,255,0.8); z-index: 9999;";
  loading.innerHTML = `
        <div class="text-center">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <div class="mt-2">Loading...</div>
        </div>
    `;

  document.body.appendChild(loading);
}

function hideLoadingState() {
  const loading = document.getElementById("loading-overlay");
  if (loading) {
    loading.remove();
  }
}

// Bootstrap Components Initialization
function initializeBootstrapComponents() {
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
}

// Page-specific Functionality
function initializePageFunctionality() {
  // Contact form submission
  initializeContactForm();

  // Product functionality
  initializeProductFunctionality();

  // Search functionality
  initializeSearchFunctionality();

  // Newsletter subscription
  initializeNewsletterSubscription();
}

function initializeContactForm() {
  // Contact form is handled by page-specific JavaScript
  // This prevents duplicate event listeners
}

function initializeProductFunctionality() {
  // Product image gallery
  const productThumbnails = document.querySelectorAll(
    ".product-thumbnails img"
  );
  if (productThumbnails.length > 0) {
    productThumbnails.forEach((thumbnail) => {
      thumbnail.addEventListener("click", function () {
        productThumbnails.forEach((thumb) => thumb.classList.remove("active"));
        this.classList.add("active");

        const mainImage = document.querySelector(".product-detail-img");
        if (mainImage) {
          mainImage.style.opacity = "0";
          setTimeout(() => {
            mainImage.src = this.src;
            mainImage.style.opacity = "1";
          }, 200);
        }
      });
    });
  }

  // Category filters
  const categoryFilters = document.querySelectorAll(".category-filter");
  if (categoryFilters.length > 0) {
    categoryFilters.forEach((filter) => {
      filter.addEventListener("click", function (e) {
        e.preventDefault();

        categoryFilters.forEach((f) => f.classList.remove("active"));
        this.classList.add("active");

        const categorySlug = this.getAttribute("data-category");
        filterProducts(categorySlug);
      });
    });
  }

  // Product quick view
  const quickViewBtns = document.querySelectorAll(".quick-view-btn");
  quickViewBtns.forEach((btn) => {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      const productId = this.getAttribute("data-product-id");
      showQuickView(productId);
    });
  });

  // Add to wishlist
  const wishlistBtns = document.querySelectorAll(".wishlist-btn");
  wishlistBtns.forEach((btn) => {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      const productId = this.getAttribute("data-product-id");
      toggleWishlist(productId);
    });
  });
}

function filterProducts(categorySlug) {
  showLoadingState();

  fetch(`/api/products?category=${categorySlug}`)
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        updateProductGrid(data.products);
      } else {
        showNotification("Error loading products", "error");
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      showNotification("Error loading products", "error");
    })
    .finally(() => {
      hideLoadingState();
    });
}

function updateProductGrid(products) {
  const productGrid = document.querySelector(".product-grid");
  if (!productGrid) return;

  // Fade out current products
  productGrid.style.opacity = "0";

  setTimeout(() => {
    productGrid.innerHTML = "";

    products.forEach((product) => {
      const productCard = createProductCard(product);
      productGrid.appendChild(productCard);
    });

    // Fade in new products
    productGrid.style.opacity = "1";
  }, 300);
}

function createProductCard(product) {
  const card = document.createElement("div");
  card.className = "col-md-4 mb-4";
  card.innerHTML = `
        <div class="card h-100 product-card">
            <div class="position-relative">
                <img src="${
                  product.primary_image || "/images/placeholder.jpg"
                }" class="card-img-top" alt="${product.name}">
                <div class="product-overlay">
                    <button class="btn btn-sm btn-outline-light quick-view-btn" data-product-id="${
                      product.id
                    }">
                        <i class="fas fa-eye"></i> Quick View
                    </button>
                    <button class="btn btn-sm btn-outline-light wishlist-btn" data-product-id="${
                      product.id
                    }">
                        <i class="fas fa-heart"></i>
                    </button>
                </div>
            </div>
            <div class="card-body text-center">
                <h5 class="card-title">${product.name}</h5>
                <p class="card-text text-muted">${product.model_number}</p>
                ${
                  product.price
                    ? `<p class="card-text fw-bold">$${product.price}</p>`
                    : ""
                }
                <a href="/products/${product.Category?.slug || "category"}/${
    product.slug
  }" class="btn btn-outline-primary">
                    View Details
                </a>
            </div>
        </div>
    `;
  return card;
}

function showQuickView(productId) {
  fetch(`/api/products/${productId}`)
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        displayQuickViewModal(data.product);
      } else {
        showNotification("Error loading product details", "error");
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      showNotification("Error loading product details", "error");
    });
}

function displayQuickViewModal(product) {
  // Create and show quick view modal
  const modal = document.createElement("div");
  modal.className = "modal fade";
  modal.innerHTML = `
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">${product.name}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="row">
                        <div class="col-md-6">
                            <img src="${
                              product.primary_image || "/images/placeholder.jpg"
                            }" class="img-fluid" alt="${product.name}">
                        </div>
                        <div class="col-md-6">
                            <h6>Model: ${product.model_number}</h6>
                            <p>${product.description}</p>
                            ${
                              product.price
                                ? `<p class="fw-bold fs-5">$${product.price}</p>`
                                : ""
                            }
                            <a href="/products/${
                              product.Category?.slug || "category"
                            }/${product.slug}" class="btn btn-primary">
                                View Full Details
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

  document.body.appendChild(modal);
  const bsModal = new bootstrap.Modal(modal);
  bsModal.show();

  // Remove modal from DOM when hidden
  modal.addEventListener("hidden.bs.modal", () => {
    modal.remove();
  });
}

function toggleWishlist(productId) {
  const token =
    localStorage.getItem("userToken") || sessionStorage.getItem("userToken");

  if (!token) {
    showNotification("Please log in to add items to your wishlist", "info");
    return;
  }

  // Implementation for wishlist toggle
  showNotification("Wishlist feature coming soon!", "info");
}

function initializeSearchFunctionality() {
  const searchInput = document.querySelector('input[placeholder*="Search"]');
  const searchBtn = document.querySelector(".search-btn");

  if (searchInput) {
    let searchTimeout;

    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        if (this.value.length >= 3) {
          performSearch(this.value);
        }
      }, 500);
    });

    searchInput.addEventListener("keypress", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        performSearch(this.value);
      }
    });
  }

  if (searchBtn) {
    searchBtn.addEventListener("click", function () {
      const query = searchInput ? searchInput.value : "";
      performSearch(query);
    });
  }
}

function performSearch(query) {
  if (!query.trim()) return;

  // Redirect to search results page or update current page
  window.location.href = `/search?q=${encodeURIComponent(query)}`;
}

function initializeNewsletterSubscription() {
  const newsletterForms = document.querySelectorAll(".newsletter-form");

  newsletterForms.forEach((form) => {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const email = this.querySelector('input[type="email"]').value;

      fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.success) {
            showNotification(
              "Thank you for subscribing to our newsletter!",
              "success"
            );
            this.reset();
          } else {
            showNotification(data.message || "Subscription failed", "error");
          }
        })
        .catch((error) => {
          console.error("Error:", error);
          showNotification("Subscription failed", "error");
        });
    });
  });
}

// Utility Functions
function showNotification(message, type = "info") {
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

  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 5000);
}

// Global functions for external use
window.logout = logout;
window.showNotification = showNotification;
