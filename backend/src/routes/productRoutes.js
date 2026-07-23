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
} = require('../controllers/productController');

router.get('/search', searchProducts); // GET /api/products/search?q=denji
router.get('/categories', getCategories); // GET /api/products/categories
router.get('/', getProducts); // GET /api/products?category=Figures&sort=price_asc
router.get('/:id', getProductById); // GET /api/products/:id

module.exports = router;
