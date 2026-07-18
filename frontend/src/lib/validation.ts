// ============================================================================
// src/lib/validation.ts
//
// The SAME regex patterns as backend/src/utils/regexPatterns.js, used to
// validate forms instantly in the browser before we even talk to the
// server. Keep these two files in sync if you ever change a rule - the
// backend is always the final source of truth/security, this is purely
// for a snappier user experience.
// ============================================================================

export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=]).{8,}$/,
  NAME: /^[\p{L}'\- ]{2,50}$/u,
  PHONE: /^\+?[0-9()\-\s]{7,20}$/,
  POSTAL_CODE: /^[A-Za-z0-9\- ]{3,10}$/,
};

interface RegisterFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}

/** Returns a { fieldName: errorMessage } map. An empty object means "all good". */
export function validateRegisterForm(values: RegisterFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!REGEX.NAME.test(values.firstName)) {
    errors.firstName = "First name must be 2-50 letters.";
  }
  if (!REGEX.NAME.test(values.lastName)) {
    errors.lastName = "Last name must be 2-50 letters.";
  }
  if (!REGEX.EMAIL.test(values.email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (values.phone && !REGEX.PHONE.test(values.phone)) {
    errors.phone = "Please enter a valid phone number.";
  }
  if (!REGEX.PASSWORD.test(values.password)) {
    errors.password =
      "Password needs 8+ characters, an uppercase and lowercase letter, a number, and a special character.";
  }

  return errors;
}

interface ShippingAddressValues {
  fullName: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
  phone: string;
}

export function validateShippingAddressForm(values: ShippingAddressValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!REGEX.NAME.test(values.fullName)) errors.fullName = "Please enter the recipient's full name.";
  if (!values.line1 || values.line1.trim().length < 3) errors.line1 = "Please enter a valid street address.";
  if (!/^[\p{L}\s'-]{2,60}$/u.test(values.city)) errors.city = "Please enter a valid city.";
  if (!REGEX.POSTAL_CODE.test(values.postalCode)) errors.postalCode = "Please enter a valid postal/ZIP code.";
  if (!/^[\p{L}\s'-]{2,60}$/u.test(values.country)) errors.country = "Please enter a valid country.";
  if (!REGEX.PHONE.test(values.phone)) errors.phone = "Please enter a valid phone number.";

  return errors;
}
