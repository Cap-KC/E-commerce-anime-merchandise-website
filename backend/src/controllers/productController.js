// ============================================================================
// src/controllers/productController.js
// ============================================================================

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const productRepository = require('../repositories/productRepository');
const { REGEX, isValid } = require('../utils/regexPatterns');

/**
 * GET /api/products
 * Supports optional query params: ?category=Figures&sort=price_asc&page=1&limit=12
 * Sorting runs at the database level BEFORE pagination so multi-page sorts are accurate.
 */
const getProducts = asyncHandler(async (req, res) => {
  const { category, sort, page, limit } = req.query;

  const pageNum = page ? Math.max(1, parseInt(page, 10) || 1) : undefined;
  const limitNum = limit ? Math.min(100, Math.max(1, parseInt(limit, 10) || 12)) : undefined;

  let products = [];
  let total = 0;

  if (pageNum && limitNum) {
    const result = category
      ? await productRepository.findByCategory(category, { page: pageNum, limit: limitNum, sort })
      : await productRepository.findAll({ page: pageNum, limit: limitNum, sort });

    products = result.products;
    total = result.total;
  } else {
    products = category
      ? await productRepository.findByCategory(category, { sort })
      : await productRepository.findAll({ sort });
    total = products.length;
  }

  const totalPages = limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1;

  res.json({
    success: true,
    data: {
      products,
      count: products.length,
      total,
      page: pageNum || 1,
      totalPages,
    },
  });
});

/** GET /api/products/search?q=denji */
const searchProducts = asyncHandler(async (req, res) => {
  const query = (req.query.q || '').trim();

  if (!query) {
    return res.json({ success: true, data: { products: [], count: 0 } });
  }

  if (!isValid(REGEX.SAFE_SEARCH_TEXT, query)) {
    throw new ApiError(400, 'Search text contains characters that are not allowed.');
  }

  const results = await productRepository.search(query);
  res.json({ success: true, data: { products: results, count: results.length, query } });
});

/** GET /api/products/categories */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await productRepository.findCategories();
  res.json({ success: true, data: { categories } });
});

/** GET /api/products/trending-anime */
const getTrendingAnime = asyncHandler(async (req, res) => {
  const animeCategories = await productRepository.findTrendingAnimeWithImages();
  res.json({ success: true, data: { animeCategories } });
});

/** GET /api/products/:id */
const getProductById = asyncHandler(async (req, res) => {
  const product = await productRepository.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  res.json({ success: true, data: { product } });
});

function normalizeProductPayload(body = {}) {
  const toNumberOrNull = (value) =>
    value === undefined || value === null || value === '' ? null : Number(value);

  return {
    name: body.name ? String(body.name).trim() : '',
    series: body.series ? String(body.series).trim() : '',
    category: body.category ? String(body.category).trim() : '',
    price: Number(body.price) || 0,
    originalPrice: toNumberOrNull(body.originalPrice),
    rating: body.rating === undefined || body.rating === null || body.rating === '' ? 0 : Math.min(5, Math.max(0, Number(body.rating))),
    reviewCount:
      body.reviewCount === undefined || body.reviewCount === null || body.reviewCount === ''
        ? 0
        : Math.max(0, parseInt(body.reviewCount, 10) || 0),
    tag: body.tag ? String(body.tag).trim() : null,
    stock: Math.max(0, parseInt(body.stock, 10) || 0),
    description: body.description ? String(body.description).trim() : '',
    specs: body.specs && typeof body.specs === 'object' && !Array.isArray(body.specs) ? body.specs : {},
    images: Array.isArray(body.images) ? body.images.map((url) => String(url).trim()).filter(Boolean) : [],
    tags: Array.isArray(body.tags)
      ? [...new Set(body.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))]
      : [],
    scaleOptions: Array.isArray(body.scaleOptions)
      ? [...new Set(body.scaleOptions.map((option) => String(option).trim()).filter(Boolean))]
      : [],
  };
}

/** POST /api/products (admin only) */
const createProduct = asyncHandler(async (req, res) => {
  const payload = normalizeProductPayload(req.body);
  const product = await productRepository.create(payload);
  res.status(201).json({ success: true, message: 'Product created.', data: { product } });
});

/** PUT /api/products/:id (admin only) */
const updateProduct = asyncHandler(async (req, res) => {
  const existing = await productRepository.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Product not found.');
  }

  const payload = normalizeProductPayload(req.body);
  const product = await productRepository.update(req.params.id, payload);
  res.json({ success: true, message: 'Product updated.', data: { product } });
});

/** DELETE /api/products/:id (admin only) */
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
  getTrendingAnime,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
