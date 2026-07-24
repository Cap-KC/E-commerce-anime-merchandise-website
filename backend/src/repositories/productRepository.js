// ============================================================================
// src/repositories/productRepository.js
//
// Handles all reads/writes for "products" (the anime merch catalog),
// backed by MySQL via Prisma instead of the JSON-file database.
//
// Images, tags, and scale options live in their own tables (see
// prisma/schema.prisma), so every query below `include`s them and
// `toProduct()` flattens the result back into the same shape the
// frontend has always expected (see frontend/src/lib/types.ts).
// ============================================================================

const prisma = require('../config/prismaClient');

const CATALOG_INCLUDE = {
  images: { orderBy: { position: 'asc' } },
  tags: true,
  scaleOptions: { orderBy: { position: 'asc' } },
};

/** Formats `specs` safely into a String (or null) for Prisma. */
function formatSpecs(specs) {
  if (specs === undefined) return undefined;
  if (specs === null) return null;
  if (typeof specs === 'object') {
    return Object.keys(specs).length === 0 ? null : JSON.stringify(specs);
  }
  return String(specs);
}

/** Parses stringified `specs` back into an Object if needed by the frontend. */
function parseSpecs(specs) {
  if (!specs) return {};
  if (typeof specs === 'object') return specs;
  try {
    return JSON.parse(specs);
  } catch {
    return {};
  }
}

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
    scaleOptions: (product.scaleOptions || []).map((option) => option.label),
    stock: product.stock,
    description: product.description,
    specs: parseSpecs(product.specs),
    images: (product.images || []).map((image) => image.url),
    tags: (product.tags || []).map((tag) => tag.tag),
    createdAt: product.createdAt,
  };
}

const productRepository = {
  /** 
   * Fetches products with pagination support.
   * If `page` or `limit` are not supplied, defaults to all records without pagination.
   */
  async findAll({ page, limit } = {}) {
    if (page && limit) {
      const skip = (page - 1) * limit;
      const [products, total] = await Promise.all([
        prisma.product.findMany({
          include: CATALOG_INCLUDE,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.product.count(),
      ]);
      return { products: products.map(toProduct), total };
    }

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

  /** 
   * Fetches products belonging to one category with optional pagination support.
   */
  async findByCategory(category, { page, limit } = {}) {
    if (page && limit) {
      const skip = (page - 1) * limit;
      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where: { category },
          include: CATALOG_INCLUDE,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.product.count({ where: { category } }),
      ]);
      return { products: products.map(toProduct), total };
    }

    const products = await prisma.product.findMany({
      where: { category },
      include: CATALOG_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return products.map(toProduct);
  },

  /**
   * Text search across product name, anime series, category, and tags.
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
   * Returns distinct anime series along with their latest primary product image.
   */
  async findTrendingAnimeWithImages() {
    // 1. Get distinct series names from products
    const seriesRows = await prisma.product.findMany({
      distinct: ['series'],
      select: { series: true },
      where: { series: { not: '' } },
    });

    // 2. Fetch the latest product's first image for each series
    const trendingList = await Promise.all(
      seriesRows.map(async (row, index) => {
        const latestProduct = await prisma.product.findFirst({
          where: { series: row.series },
          orderBy: { updatedAt: 'desc' },
          include: {
            images: { orderBy: { position: 'asc' }, take: 1 },
          },
        });

        const image = latestProduct?.images[0]?.url || '/placeholder.jpg';

        return {
          id: index + 1,
          name: row.series,
          image,
        };
      })
    );

    return trendingList;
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

  /** Deletes a product entirely. */
  async remove(id) {
    await prisma.product.delete({ where: { id } });
  },
};

module.exports = productRepository;