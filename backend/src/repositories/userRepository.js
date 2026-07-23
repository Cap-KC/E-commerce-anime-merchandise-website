// ============================================================================
// src/repositories/userRepository.js
//
// A "repository" is the only place in the app allowed to talk to the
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
  },

  /** Find a user by id, INCLUDING the password hash (only for internal use, e.g. changing password). */
  findByIdWithPassword(id) {
    return prisma.user.findUnique({
      where: { id },
      include: { addresses: { orderBy: ADDRESS_ORDER } },
    });
  },

  /**
   * Creates a new user record.
   * "passwordHash" must already be hashed (see authController.js) - this
   * repository never hashes or checks passwords itself.
   */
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
  },
};

module.exports = userRepository;
