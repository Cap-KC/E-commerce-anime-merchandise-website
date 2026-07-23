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
   * Uses MySQL `LIKE` (via Prisma's `contains`) across the indexed
   * name/series columns, plus a join through the tags table.
   */
  async search(query) {
    if (!query) return [];

    const products = await prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { series: { contains: query } },
          { category: { contains: query } },
          { tags: { some: { tag: { contains: query } } } },
        ],
      },
      include: CATALOG_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return products.map(toProduct);
  },

  /** The distinct list of categories currently in the catalog. */
  async findCategories() {
    const rows = await prisma.product.findMany({
      distinct: ['category'],
      select: { category: true },
    });
    return rows.map((row) => row.category);
  },

  /**
   * Creates a product along with its images/tags/scaleOptions in one
   * transaction. Used by the seed script (and, later, an admin panel).
   */
  async create({ images = [], tags = [], scaleOptions = [], ...data }) {
    const product = await prisma.product.create({
      data: {
        ...data,
        images: { create: images.map((url, position) => ({ url, position })) },
        tags: { create: tags.map((tag) => ({ tag })) },
        scaleOptions: { create: scaleOptions.map((label, position) => ({ label, position })) },
      },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },

  /**
   * Updates a product's scalar fields (name, price, stock, etc.) and, when
   * provided, fully REPLACES its images/tags/scaleOptions - the admin panel
   * always sends the complete current list for those, so the simplest and
   * safest thing is to wipe the old rows and re-insert the new ones rather
   * than trying to diff them.
   */
  async update(id, { images, tags, scaleOptions, ...data }) {
    const nested = {};
    if (images !== undefined) {
      nested.images = { deleteMany: {}, create: images.map((url, position) => ({ url, position })) };
    }
    if (tags !== undefined) {
      nested.tags = { deleteMany: {}, create: tags.map((tag) => ({ tag })) };
    }
    if (scaleOptions !== undefined) {
      nested.scaleOptions = { deleteMany: {}, create: scaleOptions.map((label, position) => ({ label, position })) };
    }

    const product = await prisma.product.update({
      where: { id },
      data: { ...data, ...nested },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },

  /**
   * Deletes a product entirely. Its images/tags/scaleOptions cascade-delete
   * automatically (see schema.prisma). Past order line items are untouched
   * since OrderItem stores its own frozen snapshot and only loses the
   * `productId` link (set to NULL).
   */
  async remove(id) {
    await prisma.product.delete({ where: { id } });
  },
};

module.exports = productRepository;
