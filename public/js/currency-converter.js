// Global Currency Converter for all frontend pages
class GlobalCurrencyConverter {
  constructor() {
    this.currentCurrency = "usd";
    this.exchangeRate = 0.85; // USD to EUR rate (approximate)
    this.originalPrices = new Map();
    this.init();
  }

  async init() {
    // Fetch current exchange rate
    await this.fetchExchangeRate();

    // Set up currency selector event listener (if exists on current page)
    this.setupCurrencySelector();

    // Load saved currency preference
    this.loadCurrencyPreference();

    // Initial conversion
    this.convertAllPrices();

    // Set up global event listener for currency changes
    this.setupGlobalListener();
  }

  setupCurrencySelector() {
    // Listen for currency selector changes on any page
    $(document).on("change", "#currencySelector, .currency-selector", (e) => {
      this.currentCurrency = e.target.value;
      this.convertAllPrices();
      this.saveCurrencyPreference();
      console.log("Currency changed to:", this.currentCurrency);
    });
  }

  setupGlobalListener() {
    // Listen for currency changes from other pages
    $(document).on("currencyChanged", (e, currency) => {
      this.currentCurrency = currency;
      this.convertAllPrices();
      this.saveCurrencyPreference();
    });
  }

  saveCurrencyPreference() {
    localStorage.setItem("selectedCurrency", this.currentCurrency);
  }

  loadCurrencyPreference() {
    const savedCurrency = localStorage.getItem("selectedCurrency");
    if (savedCurrency) {
      this.currentCurrency = savedCurrency;
      // Update any currency selector on the page
      $("#currencySelector, .currency-selector").val(savedCurrency);
    }
  }

  async fetchExchangeRate() {
    try {
      // Try to fetch real-time exchange rate
      const response = await fetch(
        "https://api.exchangerate-api.com/v4/latest/USD"
      );
      const data = await response.json();
      this.exchangeRate = data.rates.EUR;
      console.log("Updated exchange rate:", this.exchangeRate);
    } catch (error) {
      console.log("Using fallback exchange rate:", this.exchangeRate);
    }
  }

  convertPrice(price, fromCurrency = "usd") {
    if (fromCurrency === "usd" && this.currentCurrency === "eur") {
      return (price * this.exchangeRate).toFixed(2);
    } else if (fromCurrency === "eur" && this.currentCurrency === "usd") {
      return (price / this.exchangeRate).toFixed(2);
    }
    return price.toFixed(2);
  }

  getCurrencySymbol() {
    return this.currentCurrency === "eur" ? "€" : "$";
  }

  convertAllPrices() {
    console.log("Converting prices to:", this.currentCurrency);

    // Convert all price elements with data attributes
    $("[data-price]").each((index, element) => {
      const $element = $(element);
      const originalPrice = parseFloat($element.attr("data-price"));
      const originalCurrency = $element.attr("data-currency") || "usd";

      if (!isNaN(originalPrice)) {
        const convertedPrice = this.convertPrice(
          originalPrice,
          originalCurrency
        );
        const currencySymbol = this.getCurrencySymbol();

        // Update the price display
        $element.text(`${currencySymbol}${convertedPrice}`);

        // Store original price if not already stored
        if (!this.originalPrices.has(element)) {
          this.originalPrices.set(element, {
            price: originalPrice,
            currency: originalCurrency,
          });
        }
      }
    });

    // Convert price elements with specific classes
    $(".price, .product-price, .price-display, .card-text.fw-bold").each(
      (index, element) => {
        const $element = $(element);
        const text = $element.text();
        const priceMatch = text.match(/[\$€](\d+\.?\d*)/);

        if (priceMatch) {
          const originalPrice = parseFloat(priceMatch[1]);
          const originalCurrency = text.includes("€") ? "eur" : "usd";

          if (!isNaN(originalPrice)) {
            const convertedPrice = this.convertPrice(
              originalPrice,
              originalCurrency
            );
            const currencySymbol = this.getCurrencySymbol();

            // Update the price display
            $element.text(
              text.replace(
                /[\$€]\d+\.?\d*/,
                `${currencySymbol}${convertedPrice}`
              )
            );
          }
        }
      }
    );

    // Convert prices in product cards
    $(".product-card .card-text.fw-bold, .product-card .price").each(
      (index, element) => {
        const $element = $(element);
        const text = $element.text();
        const priceMatch = text.match(/[\$€](\d+\.?\d*)/);

        if (priceMatch) {
          const originalPrice = parseFloat(priceMatch[1]);
          const originalCurrency = text.includes("€") ? "eur" : "usd";

          if (!isNaN(originalPrice)) {
            const convertedPrice = this.convertPrice(
              originalPrice,
              originalCurrency
            );
            const currencySymbol = this.getCurrencySymbol();

            // Update the price display
            $element.text(
              text.replace(
                /[\$€]\d+\.?\d*/,
                `${currencySymbol}${convertedPrice}`
              )
            );
          }
        }
      }
    );

    // Convert prices in related products
    $(".related-product-card .price, .related-product-card .card-text").each(
      (index, element) => {
        const $element = $(element);
        const text = $element.text();
        const priceMatch = text.match(/[\$€](\d+\.?\d*)/);

        if (priceMatch) {
          const originalPrice = parseFloat(priceMatch[1]);
          const originalCurrency = text.includes("€") ? "eur" : "usd";

          if (!isNaN(originalPrice)) {
            const convertedPrice = this.convertPrice(
              originalPrice,
              originalCurrency
            );
            const currencySymbol = this.getCurrencySymbol();

            // Update the price display
            $element.text(
              text.replace(
                /[\$€]\d+\.?\d*/,
                `${currencySymbol}${convertedPrice}`
              )
            );
          }
        }
      }
    );
  }

  // Method to add price conversion to new elements
  addPriceElement(element, price, currency = "usd") {
    const $element = $(element);
    $element.attr("data-price", price);
    $element.attr("data-currency", currency);
    this.convertAllPrices();
  }

  // Method to trigger conversion from other scripts
  updateCurrency(currency) {
    this.currentCurrency = currency;
    this.convertAllPrices();
    this.saveCurrencyPreference();
  }
}

// Initialize global currency converter when DOM is ready
$(document).ready(() => {
  console.log("Initializing Global Currency Converter");
  window.globalCurrencyConverter = new GlobalCurrencyConverter();
});
