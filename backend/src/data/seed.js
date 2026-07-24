// ============================================================================
// src/data/seed.js
//
// Run this once with "npm run seed" (from inside the backend/ folder) to
<<<<<<< HEAD
// fill the JSON "database" with sample anime merchandise products and a
// ready-to-use admin account, so the site isn't empty when you first run it.
//
// Safe to re-run any time - it always REPLACES the products collection
// with this exact list (so don't run it if you've added your own products
// through an admin panel and want to keep them).
// ============================================================================

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const database = require('./database');

const products = [
  {
    id: uuidv4(),
=======
// fill the MySQL database with sample anime merchandise products and a
// ready-to-use admin account, so the site isn't empty when you first run it.
//
// Safe to re-run any time - it DELETES and re-inserts the products listed
// below (and their images/tags/scaleOptions), so don't run it if you've
// added your own products through an admin panel and want to keep them.
// ============================================================================

const bcrypt = require('bcryptjs');
const prisma = require('../config/prismaClient');

const products = [
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Chainsaw Man Denji Premium Scale Figure',
    series: 'Chainsaw Man',
    category: 'Figures',
    price: 189.99,
    originalPrice: 249.99,
    rating: 4.8,
    reviewCount: 127,
    tag: 'Pre-Order',
    scaleOptions: ['1/7', '1/8', 'Nendoroid'],
    stock: 5,
    description:
      "This premium scale figure captures Denji in his iconic Chainsaw Man form with incredible detail. Officially licensed and manufactured with dynamic posing, removable chainsaws, and a detailed base inspired by the anime's intense battle scenes.",
    specs: { height: '28.5 cm / 11.2 inches', material: 'PVC & ABS', scale: '1/8', manufacturer: 'Good Smile Company' },
    images: [
      'https://images.unsplash.com/photo-1601814933824-fd0b574dd592?w=800&h=1000&fit=crop',
      'https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=800&h=1000&fit=crop',
    ],
    tags: ['chainsaw man', 'denji', 'scale figure', 'pre-order'],
<<<<<<< HEAD
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Gojo Satoru Limited Edition Hoodie',
    series: 'Jujutsu Kaisen',
    category: 'Apparel',
    price: 79.99,
    originalPrice: 99.99,
    rating: 4.9,
    reviewCount: 84,
    tag: 'Exclusive',
    scaleOptions: ['S', 'M', 'L', 'XL'],
    stock: 40,
    description: 'A limited edition hoodie featuring embroidered artwork of Gojo Satoru. Soft heavyweight cotton blend.',
    specs: { material: 'Cotton / Polyester blend', fit: 'Unisex', care: 'Machine wash cold' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&h=1000&fit=crop',
    ],
    tags: ['jujutsu kaisen', 'gojo', 'hoodie', 'apparel'],
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
    images: ['https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&h=1000&fit=crop'],
    tags: ['jujutsu kaisen', 'gojo', 'hoodie', 'apparel'],
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Nezuko Kamado Scale Figure 1/7',
    series: 'Demon Slayer',
    category: 'Figures',
    price: 159.99,
    originalPrice: 199.99,
    rating: 5.0,
    reviewCount: 203,
    tag: 'Pre-Order',
    scaleOptions: ['1/7', '1/8'],
    stock: 12,
    description: 'Officially licensed Nezuko Kamado figure with intricate hand-painted detail and dynamic base.',
    specs: { height: '22 cm', material: 'PVC & ABS', scale: '1/7', manufacturer: 'Good Smile Company' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=800&h=1000&fit=crop',
    ],
    tags: ['demon slayer', 'nezuko', 'scale figure'],
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
    images: ['https://images.unsplash.com/photo-1608889335941-32ac5f2041b9?w=800&h=1000&fit=crop'],
    tags: ['demon slayer', 'nezuko', 'scale figure'],
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Attack on Titan Scout Regiment Jacket',
    series: 'Attack on Titan',
    category: 'Apparel',
    price: 129.99,
    originalPrice: 159.99,
    rating: 4.7,
    reviewCount: 56,
    tag: 'Exclusive',
    scaleOptions: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 25,
    description: 'Premium replica jacket with the Scout Regiment emblem, lined interior, and adjustable straps.',
    specs: { material: 'Faux leather / polyester lining', fit: 'True to size' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&h=1000&fit=crop',
    ],
    tags: ['attack on titan', 'scout regiment', 'jacket'],
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
    images: ['https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&h=1000&fit=crop'],
    tags: ['attack on titan', 'scout regiment', 'jacket'],
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Eren Yeager Premium Figure',
    series: 'Attack on Titan',
    category: 'Figures',
    price: 199.99,
    originalPrice: 229.99,
    rating: 4.6,
    reviewCount: 41,
    tag: 'New',
    scaleOptions: ['1/7', '1/8'],
    stock: 8,
    description: 'A dynamic premium figure of Eren Yeager captured mid-transformation, with LED-lit base (batteries included).',
    specs: { height: '30 cm', material: 'PVC & ABS', scale: '1/7' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=800&h=1000&fit=crop',
    ],
    tags: ['attack on titan', 'eren', 'scale figure'],
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
    images: ['https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=800&h=1000&fit=crop'],
    tags: ['attack on titan', 'eren', 'scale figure'],
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Deku Hero Costume Nendoroid',
    series: 'My Hero Academia',
    category: 'Figures',
    price: 89.99,
    originalPrice: 109.99,
    rating: 4.5,
    reviewCount: 67,
    tag: 'New',
    scaleOptions: ['Nendoroid'],
    stock: 30,
    description: 'A cute, poseable Nendoroid of Deku in his hero costume, with interchangeable faceplates and effect parts.',
    specs: { height: '10 cm', material: 'PVC & ABS' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=800&h=1000&fit=crop',
    ],
    tags: ['my hero academia', 'deku', 'nendoroid'],
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
    images: ['https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=800&h=1000&fit=crop'],
    tags: ['my hero academia', 'deku', 'nendoroid'],
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Spy x Family Anya Plush Backpack',
    series: 'Spy x Family',
    category: 'Accessories',
    price: 49.99,
    originalPrice: 59.99,
    rating: 4.9,
    reviewCount: 152,
    tag: 'Bestseller',
    scaleOptions: ['One Size'],
    stock: 60,
    description: 'An adorable plush backpack shaped like Anya Forger, with zip pockets and adjustable straps.',
    specs: { material: 'Plush polyester', dimensions: '30cm x 25cm x 12cm' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&h=1000&fit=crop',
    ],
    tags: ['spy x family', 'anya', 'backpack', 'accessories'],
    createdAt: new Date().toISOString(),
  },
  {
    id: uuidv4(),
=======
    images: ['https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&h=1000&fit=crop'],
    tags: ['spy x family', 'anya', 'backpack', 'accessories'],
  },
  {
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    name: 'Jujutsu Kaisen Domain Expansion Poster Set',
    series: 'Jujutsu Kaisen',
    category: 'Accessories',
    price: 24.99,
    originalPrice: 34.99,
    rating: 4.4,
    reviewCount: 38,
    tag: 'New',
    scaleOptions: ['One Size'],
    stock: 100,
    description: 'A set of 4 high-quality art prints featuring iconic Domain Expansion moments.',
    specs: { material: 'Matte art paper', dimensions: '30cm x 42cm each' },
<<<<<<< HEAD
    images: [
      'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=800&h=1000&fit=crop',
    ],
    tags: ['jujutsu kaisen', 'poster', 'art print'],
    createdAt: new Date().toISOString(),
=======
    images: ['https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=800&h=1000&fit=crop'],
    tags: ['jujutsu kaisen', 'poster', 'art print'],
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  },
];

async function seed() {
<<<<<<< HEAD
  // Replace the products collection entirely with the list above
  database.seedCollection('products', products);
=======
  // Wipe just the sample products listed above and re-insert them, so
  // re-running this script always leaves the catalog in a known,
  // predictable state. Foreign keys handle the cleanup: any cart items
  // referencing these products cascade-delete, and any past order items
  // simply keep their frozen productId set to NULL (see schema.prisma).
  await prisma.product.deleteMany({ where: { name: { in: products.map((p) => p.name) } } });

  for (const { images, tags, scaleOptions, ...data } of products) {
    await prisma.product.create({
      data: {
        ...data,
        images: { create: images.map((url, position) => ({ url, position })) },
        tags: { create: tags.map((tag) => ({ tag })) },
        scaleOptions: { create: scaleOptions.map((label, position) => ({ label, position })) },
      },
    });
  }
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  console.log(`✅ Seeded ${products.length} products.`);

  // Create a demo admin account if one doesn't already exist, so you can
  // log in and test admin-only endpoints (like updating order status)
  // right away. CHANGE THIS PASSWORD before deploying anywhere real.
<<<<<<< HEAD
  const existingAdmin = database.findOne('users', { email: 'admin@animestore.test' });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    database.insert('users', {
      id: uuidv4(),
      firstName: 'Store',
      lastName: 'Admin',
      email: 'admin@animestore.test',
      passwordHash,
      phone: null,
      role: 'admin',
      addresses: [],
      createdAt: new Date().toISOString(),
=======
  const existingAdmin = await prisma.user.findUnique({ where: { email: 'admin@animestore.test' } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    await prisma.user.create({
      data: {
        firstName: 'Store',
        lastName: 'Admin',
        email: 'admin@animestore.test',
        passwordHash,
        phone: null,
        role: 'ADMIN',
      },
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
    });
    console.log('✅ Seeded admin account -> email: admin@animestore.test / password: AdminPass123!');
  } else {
    console.log('ℹ️  Admin account already exists, skipping.');
  }
}

<<<<<<< HEAD
seed().then(() => process.exit(0));
=======
seed()
  .catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
