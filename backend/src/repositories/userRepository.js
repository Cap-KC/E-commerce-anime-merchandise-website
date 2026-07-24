// ============================================================================
// src/repositories/userRepository.js
//
// A "repository" is the only place in the app allowed to talk to the
<<<<<<< HEAD
// database for a given kind of data - in this case, "users". Controllers
// never touch the database directly; they call functions on this file.
//
// Why bother? Two reasons:
//   1. If we swap databases later (see src/data/README.md), only
//      src/data/database.js needs to change - this file's function
//      signatures (findByEmail, createUser, ...) stay exactly the same.
//   2. It keeps user-shaping logic (like "never return the password hash")
//      in one place instead of repeated in every controller.
// ============================================================================

const { v4: uuidv4 } = require('uuid');
const database = require('../data/database');

const COLLECTION = 'users';

/**
 * Removes the password hash before sending a user object back to a
 * controller/response. We NEVER want the hashed password leaving this file.
 */
function sanitize(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

const userRepository = {
  /** Find a user by their email address (used during login/registration). */
  findByEmail(email) {
    return database.findOne(COLLECTION, { email: email.toLowerCase() });
  },

  /** Find a user by id, with the password hash stripped out. */
  findById(id) {
    return sanitize(database.findById(COLLECTION, id));
=======
// database for a given kind of data - in this case, "users" (and their
// saved addresses, which now live in their own `addresses` table).
//
// Controllers never touch Prisma directly; they call functions on this
// file. That keeps user-shaping logic (like "never return the password
// hash") in one place instead of repeated in every controller.
// ============================================================================

const prisma = require('../config/prismaClient');

const ADDRESS_ORDER = { createdAt: 'asc' };

/**
 * Removes the password hash before sending a user object back to a
 * controller/response, and flattens role back to the lowercase string
 * ("customer"/"admin") the rest of the app (and the frontend) expects.
 */
function sanitize(user) {
  if (!user) return null;
  const { passwordHash, addresses, role, ...rest } = user;
  return {
    ...rest,
    role: role.toLowerCase(),
    addresses: (addresses || []).map((address) => ({
      id: address.id,
      fullName: address.fullName,
      line1: address.line1,
      line2: address.line2 || undefined,
      city: address.city,
      state: address.state || undefined,
      postalCode: address.postalCode,
      country: address.country,
      phone: address.phone,
      isDefault: address.isDefault,
    })),
  };
}

const userRepository = {
  /** Find a user by their email address (used during login/registration). Includes passwordHash. */
  findByEmail(email) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { addresses: { orderBy: ADDRESS_ORDER } },
    });
  },

  /** Find a user by id, with the password hash stripped out. */
  async findById(id) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { addresses: { orderBy: ADDRESS_ORDER } },
    });
    return sanitize(user);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  },

  /** Find a user by id, INCLUDING the password hash (only for internal use, e.g. changing password). */
  findByIdWithPassword(id) {
<<<<<<< HEAD
    return database.findById(COLLECTION, id);
=======
    return prisma.user.findUnique({
      where: { id },
      include: { addresses: { orderBy: ADDRESS_ORDER } },
    });
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  },

  /**
   * Creates a new user record.
   * "passwordHash" must already be hashed (see authController.js) - this
   * repository never hashes or checks passwords itself.
   */
<<<<<<< HEAD
  createUser({ firstName, lastName, email, passwordHash, phone }) {
    const newUser = {
      id: uuidv4(),
      firstName,
      lastName,
      email: email.toLowerCase(),
      passwordHash,
      phone: phone || null,
      role: 'customer', // 'customer' or 'admin'
      addresses: [], // shipping addresses the user has saved
      createdAt: new Date().toISOString(),
    };
    database.insert(COLLECTION, newUser);
    return sanitize(newUser);
  },

  /** Update basic profile fields (name/phone/addresses) - not the password. */
  updateProfile(id, updates) {
    const updated = database.updateById(COLLECTION, id, updates);
    return sanitize(updated);
  },

  /** Update ONLY the password hash (used by the change-password flow). */
  updatePasswordHash(id, passwordHash) {
    const updated = database.updateById(COLLECTION, id, { passwordHash });
    return sanitize(updated);
=======
  async createUser({ firstName, lastName, email, passwordHash, phone }) {
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email: email.toLowerCase(),
        passwordHash,
        phone: phone || null,
        role: 'CUSTOMER',
      },
      include: { addresses: true },
    });
    return sanitize(user);
  },

  /** Update basic profile fields (name/phone) - not the password, not addresses. */
  async updateProfile(id, updates) {
    const user = await prisma.user.update({
      where: { id },
      data: updates,
      include: { addresses: { orderBy: ADDRESS_ORDER } },
    });
    return sanitize(user);
  },

  /** Update ONLY the password hash (used by the change-password flow). */
  async updatePasswordHash(id, passwordHash) {
    const user = await prisma.user.update({
      where: { id },
      data: { passwordHash },
      include: { addresses: { orderBy: ADDRESS_ORDER } },
    });
    return sanitize(user);
  },

  /** Adds a new saved shipping address for a user and returns the updated user. */
  async addAddress(id, addressData) {
    await prisma.address.create({
      data: {
        userId: id,
        fullName: addressData.fullName,
        line1: addressData.line1,
        line2: addressData.line2 || null,
        city: addressData.city,
        state: addressData.state || null,
        postalCode: addressData.postalCode,
        country: addressData.country,
        phone: addressData.phone,
      },
    });
    return userRepository.findById(id);
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
  },
};

module.exports = userRepository;
