// ============================================================================
// src/repositories/productRepository.js
// ============================================================================

const prisma = require('../config/prismaClient');

const CATALOG_INCLUDE = {
  images: { orderBy: { position: 'asc' } },
  tags: true,
  scaleOptions: { orderBy: { position: 'asc' } },
};

function formatSpecs(specs) {
  if (specs === undefined) return undefined;
  if (specs === null) return null;
  if (typeof specs === 'object') {
    return Object.keys(specs).length === 0 ? null : JSON.stringify(specs);
  }
  return String(specs);
}

function parseSpecs(specs) {
  if (!specs) return {};
  if (typeof specs === 'object') return specs;
  try {
    return JSON.parse(specs);
  } catch {
    return {};
  }
}

function getOrderBy(sort) {
  switch (sort) {
    case 'price_asc':
      return { price: 'asc' };
    case 'price_desc':
      return { price: 'desc' };
    case 'rating':
      return { rating: 'desc' };
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}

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
  async findAll({ page, limit, sort } = {}) {
    const orderBy = getOrderBy(sort);

    if (page && limit) {
      const skip = (page - 1) * limit;
      const [products, total] = await Promise.all([
        prisma.product.findMany({
          include: CATALOG_INCLUDE,
          orderBy,
          skip,
          take: limit,
        }),
        prisma.product.count(),
      ]);
      return { products: products.map(toProduct), total };
    }

    const products = await prisma.product.findMany({
      include: CATALOG_INCLUDE,
      orderBy,
    });
    return products.map(toProduct);
  },

  async findById(id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: CATALOG_INCLUDE,
    });
    return toProduct(product);
  },

  async findByCategory(category, { page, limit, sort } = {}) {
    const orderBy = getOrderBy(sort);

    if (page && limit) {
      const skip = (page - 1) * limit;
      const [products, total] = await Promise.all([
        prisma.product.findMany({
          where: { category },
          include: CATALOG_INCLUDE,
          orderBy,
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
      orderBy,
    });
    return products.map(toProduct);
  },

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
      take: 100,
    });
    return products.map(toProduct);
  },

  async findCategories() {
    const rows = await prisma.product.findMany({
      distinct: ['category'],
      select: { category: true },
    });
    return rows.map((row) => row.category);
  },

  async findTrendingAnimeWithImages() {
    const seriesRows = await prisma.product.findMany({
      distinct: ['series'],
      select: { series: true },
      where: { series: { not: '' } },
    });

    const trendingList = await Promise.all(
      seriesRows.map(async (row, index) => {
        const latestProduct = await prisma.product.findFirst({
          where: { series: row.series },
          orderBy: { updatedAt: 'desc' },
          include: {
            images: { orderBy: { position: 'asc' }, take: 1 },
          },
        });

        const image = latestProduct?.images[0]?.url || '';

        return {
          id: index + 1,
          name: row.series,
          image,
        };
      })
    );

    return trendingList;
  },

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

  async remove(id) {
    await prisma.product.delete({ where: { id } });
  },
};

module.exports = productRepository;
