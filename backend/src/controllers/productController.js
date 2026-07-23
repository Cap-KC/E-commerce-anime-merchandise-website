// ============================================================================
// src/controllers/productController.js
//
// Read-only endpoints for browsing the product catalog, plus the search
// endpoint that powers the search bar in the Navbar on the frontend.
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const productRepository = require('../repositories/productRepository');
const { REGEX, isValid } = require('../utils/regexPatterns');

/**
 * GET /api/products
 * Supports optional query params: ?category=Figures&sort=price_asc
 * Returns the full catalog when no filters are given.
 */
const getProducts = asyncHandler(async (req, res) => {
  const { category, sort } = req.query;

  let products = category ? productRepository.findByCategory(category) : productRepository.findAll();

  products = sortProducts(products, sort);

  res.json({ success: true, data: { products, count: products.length } });
});

/**
 * GET /api/products/search?q=denji
 * This is the endpoint the Navbar search bar calls. We validate the query
 * text against SAFE_SEARCH_TEXT first (rejects anything containing weird
 * control characters), then delegate the actual matching to the repository.
 */
const searchProducts = asyncHandler(async (req, res) => {
  const query = (req.query.q || '').trim();

  // An empty search just returns everything, capped to a reasonable amount
  if (!query) {
    return res.json({ success: true, data: { products: [], count: 0 } });
  }

  if (!isValid(REGEX.SAFE_SEARCH_TEXT, query)) {
    throw new ApiError(400, 'Search text contains characters that are not allowed.');
  }

  const results = productRepository.search(query);
  res.json({ success: true, data: { products: results, count: results.length, query } });
});

/**
 * GET /api/products/categories
 * Returns the distinct list of categories, used to build filter menus.
 */
const getCategories = asyncHandler(async (req, res) => {
  const products = productRepository.findAll();
  const categories = [...new Set(products.map((p) => p.category))];
  res.json({ success: true, data: { categories } });
});

/**
 * GET /api/products/:id
 */
const getProductById = asyncHandler(async (req, res) => {
  const product = productRepository.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  res.json({ success: true, data: { product } });
});

/** Small helper to apply the "?sort=" query param. */
function sortProducts(products, sort) {
  const sorted = [...products];
  switch (sort) {
    case 'price_asc':
      return sorted.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return sorted.sort((a, b) => b.price - a.price);
    case 'rating':
      return sorted.sort((a, b) => b.rating - a.rating);
    case 'newest':
      return sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    default:
      return sorted;
  }
}

// ----------------------------------------------------------------------------
// ADMIN-ONLY endpoints below (see productRoutes.js - guarded by
// requireAuth + requireAdmin + validateProduct).
// ----------------------------------------------------------------------------

/**
 * Turns the raw admin-form request body into the clean shape
 * productRepository.create/update expect, trimming strings and coercing
 * numbers so the database never receives stray whitespace or NaN.
 */
function normalizeProductPayload(body) {
  const toNumberOrNull = (value) =>
    value === undefined || value === null || value === '' ? null : Number(value);

  return {
    name: body.name.trim(),
    series: body.series.trim(),
    category: body.category.trim(),
    price: Number(body.price),
    originalPrice: toNumberOrNull(body.originalPrice),
    rating: body.rating === undefined || body.rating === null || body.rating === '' ? 0 : Number(body.rating),
    reviewCount:
      body.reviewCount === undefined || body.reviewCount === null || body.reviewCount === ''
        ? 0
        : parseInt(body.reviewCount, 10),
    tag: body.tag ? String(body.tag).trim() : null,
    stock: parseInt(body.stock, 10),
    description: body.description.trim(),
    specs:
      body.specs && typeof body.specs === 'object' && !Array.isArray(body.specs) ? body.specs : {},
    images: Array.isArray(body.images) ? body.images.map((url) => String(url).trim()).filter(Boolean) : [],
    tags: Array.isArray(body.tags)
      ? [...new Set(body.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))]
      : [],
    scaleOptions: Array.isArray(body.scaleOptions)
      ? [...new Set(body.scaleOptions.map((option) => String(option).trim()).filter(Boolean))]
      : [],
  };
}

/**
 * POST /api/products (admin only)
 * Creates a new catalog product.
 */
const createProduct = asyncHandler(async (req, res) => {
  const payload = normalizeProductPayload(req.body);
  const product = await productRepository.create(payload);
  res.status(201).json({ success: true, message: 'Product created.', data: { product } });
});

/**
 * PUT /api/products/:id (admin only)
 * Replaces a product's details (including its images/tags/scaleOptions).
 */
const updateProduct = asyncHandler(async (req, res) => {
  const existing = await productRepository.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Product not found.');
  }

  const payload = normalizeProductPayload(req.body);
  const product = await productRepository.update(req.params.id, payload);
  res.json({ success: true, message: 'Product updated.', data: { product } });
});

/**
 * DELETE /api/products/:id (admin only)
 * Permanently removes a product from the catalog.
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const existing = await productRepository.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Product not found.');
  }

  await productRepository.remove(req.params.id);
  res.json({ success: true, message: 'Product deleted.' });
});

module.exports = {
  getProducts,
  searchProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
