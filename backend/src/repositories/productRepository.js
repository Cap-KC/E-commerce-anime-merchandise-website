// ============================================================================
// src/repositories/productRepository.js
//
<<<<<<< HEAD
// Handles all reads/writes for "products" (the anime merch catalog).
// See userRepository.js for an explanation of why we use this pattern.
// ============================================================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const database = require('../data/database');

const COLLECTION = 'products';

// Include helper for relational catalog queries
=======
// Handles all reads/writes for "products" (the anime merch catalog),
// now backed by MySQL via Prisma instead of the JSON-file database.
//
// Images, tags, and scale options live in their own tables (see
// prisma/schema.prisma), so every query below `include`s them and
// `toProduct()` flattens the result back into the same shape the
// frontend has always expected (see frontend/src/lib/types.ts).
// ============================================================================

const prisma = require('../config/prismaClient');

>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
const CATALOG_INCLUDE = {
  images: { orderBy: { position: 'asc' } },
  tags: true,
  scaleOptions: { orderBy: { position: 'asc' } },
};

<<<<<<< HEAD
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
=======
/** Converts a Prisma `Product` (with relations included) into the flat shape the frontend expects. */
function toProduct(product) {
  if (!product) return null;
  return {
    id: product.id,
    name: product.name,
    series: product.series,
    category: product.category,
    price: Number(product.price),
    originalPrice: product.originalPrice != null ? Number(product.originalPrice) : undefined,
    rating: Number(product.rating),
    reviewCount: product.reviewCount,
    tag: product.tag || undefined,
    scaleOptions: product.scaleOptions.map((option) => option.label),
    stock: product.stock,
    description: product.description,
    specs: product.specs || {},
    images: product.images.map((image) => image.url),
    tags: product.tags.map((tag) => tag.tag),
    createdAt: product.createdAt,
  };
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
}

const productRepository = {
  /** Every product in the catalog. */
<<<<<<< HEAD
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
=======
  async findAll() {
    const products = await prisma.product.findMany({
      include: CATALOG_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return products.map(toProduct);
  },

  /** A single product by id, or null if it doesn't exist. */
  async findById(id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },

  /** All products belonging to one category (e.g. "Figures"). */
  async findByCategory(category) {
    const products = await prisma.product.findMany({
      where: { category },
      include: CATALOG_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return products.map(toProduct);
  },

  /**
   * Text search across product name, anime series, category, and tags.
   * "query" has already been validated/sanitized by the controller before
   * it reaches here (see utils/regexPatterns.js -> SAFE_SEARCH_TEXT).
   *
   * Uses MySQL `LIKE` (via Prisma's `contains`) across the indexed
   * name/series columns, plus a join through the tags table.
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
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
<<<<<<< HEAD
   * Creates a product along with its images/tags/scaleOptions in one transaction.
   */
  async create({ images = [], tags = [], scaleOptions = [], specs, ...data }) {
    const product = await prisma.product.create({
      data: {
        ...data,
        specs: formatSpecs(specs),
=======
   * Creates a product along with its images/tags/scaleOptions in one
   * transaction. Used by the seed script (and, later, an admin panel).
   */
  async create({ images = [], tags = [], scaleOptions = [], ...data }) {
    const product = await prisma.product.create({
      data: {
        ...data,
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
        images: { create: images.map((url, position) => ({ url, position })) },
        tags: { create: tags.map((tag) => ({ tag })) },
        scaleOptions: { create: scaleOptions.map((label, position) => ({ label, position })) },
      },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },
<<<<<<< HEAD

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
=======
};

module.exports = productRepository;
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
