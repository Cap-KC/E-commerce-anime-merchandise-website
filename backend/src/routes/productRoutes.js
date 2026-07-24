// ============================================================================
// src/routes/productRoutes.js
//
// NOTE ON ROUTE ORDER: Express matches routes top-to-bottom, so specific
// paths like "/search", "/categories", and "/trending-anime" MUST be declared
// before the generic "/:id" route - otherwise Express would think "search" or
// "trending-anime" is a product id and try to look up a product literally named that.
// ============================================================================

const express = require('express');
const router = express.Router();

const {
  getProducts,
  searchProducts,
  getCategories,
  getTrendingAnime,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validateProduct } = require('../middleware/validators');

router.get('/search', searchProducts); // GET /api/products/search?q=denji
router.get('/categories', getCategories); // GET /api/products/categories
router.get('/trending-anime', getTrendingAnime); // GET /api/products/trending-anime
router.get('/', getProducts); // GET /api/products?category=Figures&sort=price_asc

// --- Admin-only catalog management (methods differ from the GET routes
// above, so route order between them doesn't matter here) ---
router.post('/', requireAuth, requireAdmin, validateProduct, createProduct); // POST /api/products
router.put('/:id', requireAuth, requireAdmin, validateProduct, updateProduct); // PUT /api/products/:id
router.delete('/:id', requireAuth, requireAdmin, deleteProduct); // DELETE /api/products/:id

router.get('/:id', getProductById); // GET /api/products/:id

module.exports = router;