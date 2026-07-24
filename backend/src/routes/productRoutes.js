// ============================================================================
// src/routes/productRoutes.js
//
// NOTE ON ROUTE ORDER: Express matches routes top-to-bottom, so specific
// paths like "/search" and "/categories" MUST be declared before the
// generic "/:id" route - otherwise Express would think "search" is a
// product id and try to look up a product literally named "search".
// ============================================================================

const express = require('express');
const router = express.Router();

const {
  getProducts,
  searchProducts,
  getCategories,
  getProductById,
<<<<<<< HEAD
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validateProduct } = require('../middleware/validators');
=======
} = require('../controllers/productController');
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50

router.get('/search', searchProducts); // GET /api/products/search?q=denji
router.get('/categories', getCategories); // GET /api/products/categories
router.get('/', getProducts); // GET /api/products?category=Figures&sort=price_asc
<<<<<<< HEAD

// --- Admin-only catalog management (methods differ from the GET routes
// above, so route order between them doesn't matter here) ---
router.post('/', requireAuth, requireAdmin, validateProduct, createProduct); // POST /api/products
router.put('/:id', requireAuth, requireAdmin, validateProduct, updateProduct); // PUT /api/products/:id
router.delete('/:id', requireAuth, requireAdmin, deleteProduct); // DELETE /api/products/:id

=======
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
router.get('/:id', getProductById); // GET /api/products/:id

module.exports = router;
