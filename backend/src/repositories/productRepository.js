// ============================================================================
// src/repositories/productRepository.js
//
// Handles all reads/writes for "products" (the anime merch catalog).
// See userRepository.js for an explanation of why we use this pattern.
// ============================================================================

const database = require('../data/database');

const COLLECTION = 'products';

const productRepository = {
  /** Every product in the catalog. */
  findAll() {
    return database.find(COLLECTION, {});
  },

  /** A single product by id, or null if it doesn't exist. */
  findById(id) {
    return database.findById(COLLECTION, id);
  },

  /** All products belonging to one category (e.g. "Figures"). */
  findByCategory(category) {
    return database.find(COLLECTION, { category });
  },

  /**
   * Text search across product name, series/anime, and tags.
   * "query" has already been validated/sanitized by the controller before
   * it reaches here (see utils/regexPatterns.js -> SAFE_SEARCH_TEXT).
   *
   * We build a case-insensitive regular expression from the search text
   * and test it against a few fields on every product. For a small catalog
   * like this, scanning every product is perfectly fine. A real database
   * would instead use a proper text/full-text index for this at scale.
   */
  search(query) {
    const products = database.find(COLLECTION, {});
    if (!query) return products;

    // Escape any regex-special characters in the user's search text so it
    // is always treated as literal text, never as a regex pattern itself.
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchPattern = new RegExp(escaped, 'i'); // 'i' = case-insensitive

    return products.filter((product) => {
      const haystack = [
        product.name,
        product.series,
        product.category,
        ...(product.tags || []),
      ]
        .filter(Boolean)
        .join(' ');
      return searchPattern.test(haystack);
    });
  },
};

module.exports = productRepository;
