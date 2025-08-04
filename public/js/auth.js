// Global authentication state management
class AuthManager {
  constructor() {
    console.log("AuthManager constructor called");
    this.init();
  }

  init() {
    console.log("AuthManager init called");
    this.checkLoginStatus();
    this.setupEventListeners();

    // Set up persistent monitoring for login state
    this.setupLoginStateMonitoring();

    // Wait for page to fully load before checking login state again
    $(window).on("load", () => {
      console.log("Page fully loaded, checking login state again");
      setTimeout(() => {
        this.checkLoginStatus();
      }, 100);
    });

    // Also check after DOM is ready
    $(document).ready(() => {
      console.log("DOM ready, checking login state");
      setTimeout(() => {
        this.checkLoginStatus();
      }, 200);
    });

    // Additional persistent checks for verify page
    if (window.location.pathname.includes("/verify")) {
      console.log("On verify page, setting up additional persistence checks");

      // Check multiple times to ensure login state persists
      const checkInterval = setInterval(() => {
        const userToken = localStorage.getItem("userToken");
        const userEmail = localStorage.getItem("userEmail");
        const loginLink = $('a[href="/login"]');
        const logoutBtn = $("#logoutBtn");

        if (
          userToken &&
          userEmail &&
          loginLink.length > 0 &&
          logoutBtn.length === 0
        ) {
          console.log("Login state missing on verify page, restoring...");
          this.showLoggedInState(userEmail);
        } else if (userToken && userEmail && logoutBtn.length > 0) {
          console.log("Login state is visible on verify page");
        } else if (!userToken || !userEmail) {
          console.log("User not logged in, clearing interval");
          clearInterval(checkInterval);
        }
      }, 500);

      // Stop checking after 10 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
        console.log("Stopped persistent login state checks");
      }, 10000);
    }
  }

  checkLoginStatus() {
    const userToken = localStorage.getItem("userToken");
    const userEmail = localStorage.getItem("userEmail");

    console.log("checkLoginStatus called");
    console.log("userToken:", userToken);
    console.log("userEmail:", userEmail);

    if (userToken && userEmail) {
      console.log("User is logged in, showing logged in state");
      this.showLoggedInState(userEmail);

      // Add persistent check to ensure login state stays
      setTimeout(() => {
        this.ensureLoginStatePersists(userEmail);
      }, 100);

      setTimeout(() => {
        this.ensureLoginStatePersists(userEmail);
      }, 500);

      setTimeout(() => {
        this.ensureLoginStatePersists(userEmail);
      }, 1000);
    } else {
      console.log("User is not logged in, showing logged out state");
      this.showLoggedOutState();
    }
  }

  ensureLoginStatePersists(email) {
    console.log("ensureLoginStatePersists called with email:", email);

    // Check if login state is still visible
    const logoutBtn = $("#logoutBtn");
    const userEmailSpan = $('span:contains("@")');

    if (logoutBtn.length === 0 || userEmailSpan.length === 0) {
      console.log("Login state disappeared, restoring...");
      this.showLoggedInState(email);
    } else {
      console.log("Login state is still visible");
    }
  }

  setupLoginStateMonitoring() {
    const userToken = localStorage.getItem("userToken");
    const userEmail = localStorage.getItem("userEmail");

    if (userToken && userEmail) {
      console.log("Setting up login state monitoring");

      // Monitor for DOM changes that might remove login state
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === "childList") {
            // Check if login state was removed
            const logoutBtn = $("#logoutBtn");
            const userEmailSpan = $('span:contains("@")');

            if (logoutBtn.length === 0 && userEmailSpan.length === 0) {
              console.log("Login state was removed, restoring...");
              this.showLoggedInState(userEmail);
            }
          }
        });
      });

      // Start observing
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });

      console.log("Login state monitoring started");

      // Additional monitoring for verify page
      if (window.location.pathname.includes("/verify")) {
        console.log("Setting up additional verify page monitoring");

        // Monitor specifically for login link reappearing
        const verifyObserver = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === "childList") {
              const loginLink = $('a[href="/login"]');
              const logoutBtn = $("#logoutBtn");

              if (loginLink.length > 0 && logoutBtn.length === 0) {
                console.log(
                  "Login link reappeared on verify page, replacing..."
                );
                this.showLoggedInState(userEmail);
              }
            }
          });
        });

        // Observe the specific area where the login link is
        const topBar = $(".top-bar, .flex.space-x-4").first();
        if (topBar.length > 0) {
          verifyObserver.observe(topBar[0], {
            childList: true,
            subtree: true,
          });
          console.log("Verify page specific monitoring started");
        }
      }
    }
  }

  setupVerifyPageMonitoring(email, userSection) {
    console.log("Setting up verify page monitoring for persistent login state");

    // Continuous monitoring to prevent login section from reverting
    const verifyInterval = setInterval(() => {
      const loginSection = $("#loginSection");
      const logoutBtn = $("#logoutBtn");
      const userEmailSpan = $('span:contains("@")');

      // Check if login section has reverted to login link
      if (loginSection.find('a[href="/login"]').length > 0) {
        console.log("Login section reverted, replacing with user section");
        loginSection.html(userSection);
      } else if (logoutBtn.length === 0 || userEmailSpan.length === 0) {
        console.log("User section missing, restoring login state");
        loginSection.html(userSection);
      }
    }, 100); // Check every 100ms

    // Store the interval ID so we can clear it later
    this.verifyInterval = verifyInterval;

    // Stop monitoring after 30 seconds
    setTimeout(() => {
      if (this.verifyInterval) {
        clearInterval(this.verifyInterval);
        console.log("Stopped verify page monitoring");
      }
    }, 30000);
  }

  showLoggedInState(email) {
    console.log("showLoggedInState called with email:", email);
    console.log("Current pathname:", window.location.pathname);

    // Remove any existing user sections first to prevent duplicates
    $("#logoutBtn").remove();
    $('.nav-item:has(.nav-link:contains("@"))').remove();
    $('span:contains("@")').remove();

    // Handle different page structures
    if (window.location.pathname.includes("/verify")) {
      console.log("On verify page, showing login state");

      // Find the login section container
      const loginSection = $("#loginSection");
      console.log("Login section found:", loginSection.length);

      if (loginSection.length > 0) {
        // Create user section with email and logout
        const userSection = `
          <span class="text-white">
            <i class="fas fa-user mr-1"></i>
            ${email}
          </span>
          <a href="#" id="logoutBtn" class="text-white hover:text-blue-400 ml-4">
            <i class="fas fa-sign-out-alt mr-1"></i>
            Logout
          </a>
        `;

        // Replace the entire login section with user info
        loginSection.html(userSection);
        console.log("Replaced login section with user section");

        // Set up continuous monitoring to prevent the login section from reverting
        this.setupVerifyPageMonitoring(email, userSection);
      } else {
        console.log("Login section not found, cannot replace");
      }
    } else {
      console.log("On other pages, showing only user email (no logout)");

      // Check if navbar elements exist
      const loginNavItem = $('.nav-item:has(.nav-link[href="/login"])');
      const registerNavItem = $('.nav-item:has(.nav-link[href="/register"])');
      const navbarNav = $(".navbar-nav");

      console.log("Login nav item found:", loginNavItem.length);
      console.log("Register nav item found:", registerNavItem.length);
      console.log("Navbar nav found:", navbarNav.length);

      // Hide login/register buttons if they exist
      loginNavItem.hide();
      registerNavItem.hide();
      $('.nav-item:has(.nav-link[href*="login"])').hide();
      $('.nav-item:has(.nav-link[href*="register"])').hide();

      // Show only user email in navbar (no logout button on other pages)
      const userSection = `
        <li class="nav-item">
          <span class="nav-link text-light">
            <i class="fas fa-user me-1"></i>
            ${email}
          </span>
        </li>
      `;

      // Find the navbar-nav and append user section
      if (navbarNav.length > 0) {
        navbarNav.append(userSection);
        console.log("Added user email to navbar (no logout button)");
      } else {
        console.log("Navbar nav not found, cannot add user section");
      }
    }
  }

  showLoggedOutState() {
    console.log("showLoggedOutState called");

    // Handle different page structures
    if (window.location.pathname.includes("/verify")) {
      // For verify page (different structure)
      // Restore login section
      const loginSection = $("#loginSection");
      if (loginSection.length > 0) {
        loginSection.html(`
          <a href="/login" class="text-white hover:text-blue-400"
            ><i class="fas fa-user mr-1"></i> Login / Register</a
          >
        `);
      }

      // Remove user section if exists
      $("#logoutBtn").remove();
      $('span:contains("@")').remove();
    } else {
      // For all other pages (standard navbar structure)
      // Show login/register buttons
      $('.nav-item:has(.nav-link[href="/login"])').show();
      $('.nav-item:has(.nav-link[href="/register"])').show();
      $('.nav-item:has(.nav-link[href*="login"])').show();
      $('.nav-item:has(.nav-link[href*="register"])').show();

      // Remove user section if exists
      $(".nav-item:has(#logoutBtn)").remove();
      $('.nav-item:has(.nav-link:contains("@"):not(:has(a)))').remove();
    }
  }

  setupEventListeners() {
    // Handle logout button click (only on verify page)
    $(document).on("click", "#logoutBtn", (e) => {
      e.preventDefault();
      // Only allow logout on verify page
      if (window.location.pathname.includes("/verify")) {
        this.logout();
      } else {
        console.log("Logout button clicked but not on verify page, ignoring");
      }
    });

    // Handle successful login (called from login pages)
    $(document).on("loginSuccess", (e, data) => {
      console.log("loginSuccess event triggered with data:", data);
      this.handleLoginSuccess(data);
    });
  }

  handleLoginSuccess(data) {
    console.log("handleLoginSuccess called with data:", data);
    localStorage.setItem("userToken", data.token);
    localStorage.setItem("userEmail", data.email);
    console.log(
      "Stored in localStorage - userToken:",
      localStorage.getItem("userToken")
    );
    console.log(
      "Stored in localStorage - userEmail:",
      localStorage.getItem("userEmail")
    );
    this.checkLoginStatus();
  }

  logout() {
    console.log("Logout called");

    // Clear any monitoring intervals
    if (this.verifyInterval) {
      clearInterval(this.verifyInterval);
      console.log("Cleared verify page monitoring interval");
    }

    // Clear all authentication data
    localStorage.removeItem("userToken");
    localStorage.removeItem("userEmail");
    sessionStorage.removeItem("userToken");
    localStorage.removeItem("user");

    // Check login status to update UI
    this.checkLoginStatus();

    // Show enhanced logout notification
    this.showLogoutNotification();

    // If on verify page, refresh to show login state
    if (window.location.pathname.includes("/verify")) {
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    }
  }

  showLogoutNotification() {
    // Create a beautiful logout notification
    const notification = $(`
      <div id="logoutNotification" style="
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        z-index: 10000;
        font-family: 'Arial', sans-serif;
        font-size: 14px;
        font-weight: 500;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideInRight 0.5s ease-out;
        max-width: 300px;
      ">
        <i class="fas fa-check-circle" style="font-size: 18px; color: #4ade80;"></i>
        <div>
          <div style="font-weight: 600; margin-bottom: 2px;">Successfully Logged Out</div>
          <div style="font-size: 12px; opacity: 0.9;">You have been logged out of your account</div>
        </div>
        <button onclick="$(this).parent().remove()" style="
          background: none;
          border: none;
          color: white;
          cursor: pointer;
          margin-left: 10px;
          opacity: 0.7;
          transition: opacity 0.3s;
        " onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.7'">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `);

    // Add CSS animation
    const style = $(`
      <style>
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOutRight {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
      </style>
    `);

    // Add to page
    $("head").append(style);
    $("body").append(notification);

    // Auto-remove after 4 seconds
    setTimeout(() => {
      notification.css("animation", "slideOutRight 0.5s ease-out");
      setTimeout(() => {
        notification.remove();
      }, 500);
    }, 4000);
  }
}

// Initialize auth manager when DOM is ready
$(document).ready(() => {
  console.log("Auth script loaded, initializing AuthManager");
  console.log("jQuery available:", typeof $ !== "undefined");
  console.log("Current page:", window.location.pathname);
  window.authManager = new AuthManager();
});
