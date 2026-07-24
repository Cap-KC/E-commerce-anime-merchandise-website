// ============================================================================
// src/repositories/productRepository.js
//
// Handles all reads/writes for "products" (the anime merch catalog).
// See userRepository.js for an explanation of why we use this pattern.
// ============================================================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const database = require('../data/database');

const COLLECTION = 'products';

// Include helper for relational catalog queries
const CATALOG_INCLUDE = {
  images: { orderBy: { position: 'asc' } },
  tags: true,
  scaleOptions: { orderBy: { position: 'asc' } },
};

// Helper to format Prisma output if needed
function toProduct(product) {
  if (!product) return null;
  return product;
}

// Helper to safely format `specs` field for Prisma String type
function formatSpecs(specs) {
  if (specs === undefined) return undefined;
  if (specs === null) return null;
  if (typeof specs === 'object') {
    // If it's an empty object, save null, otherwise stringify JSON
    return Object.keys(specs).length === 0 ? null : JSON.stringify(specs);
  }
  return String(specs);
}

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
   * Creates a product along with its images/tags/scaleOptions in one transaction.
   */
  async create({ images = [], tags = [], scaleOptions = [], specs, ...data }) {
    const product = await prisma.product.create({
      data: {
        ...data,
        specs: formatSpecs(specs),
        images: { create: images.map((url, position) => ({ url, position })) },
        tags: { create: tags.map((tag) => ({ tag })) },
        scaleOptions: { create: scaleOptions.map((label, position) => ({ label, position })) },
      },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },

  /**
   * Updates a product's scalar fields and relations.
   */
  async update(id, { images, tags, scaleOptions, specs, ...data }) {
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
      data: {
        ...data,
        ...(specs !== undefined && { specs: formatSpecs(specs) }),
        ...nested,
      },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },

  /**
   * Deletes a product entirely.
   */
  async remove(id) {
    await prisma.product.delete({ where: { id } });
  },
};

module.exports = productRepository;