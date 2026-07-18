// ============================================================================
// src/utils/regexPatterns.js
//
// WHAT IS THIS FILE?
// A single place that holds every "regular expression" (regex) we use to
// validate user input. A regex is just a pattern that describes what
// "valid" text looks like, e.g. "an email must have an @ and a domain".
//
// Keeping every pattern here (instead of scattered across controllers)
// means: if a rule ever needs to change, there is exactly one line to edit.
// ============================================================================

const REGEX = {
  // --- Email -----------------------------------------------------------
  // Matches: something@something.something
  // - one or more chars that are NOT whitespace or "@" before the "@"
  // - one or more chars that are NOT whitespace or "@" after the "@"
  // - a "." followed by 2+ letters for the domain suffix (.com, .org, .io)
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,

  // --- Password ----------------------------------------------------------
  // Requires (in order):
  //   (?=.*[a-z])   at least one lowercase letter
  //   (?=.*[A-Z])   at least one uppercase letter
  //   (?=.*\d)      at least one digit
  //   (?=.*[@$!%*?&#^()_\-+=]) at least one special character
  //   .{8,}         at least 8 characters total
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=]).{8,}$/,

  // --- Name (first name / last name / full name) -------------------------
  // Letters (any language via unicode flag), spaces, hyphens, apostrophes.
  // Length 2-50 so we reject single letters and absurdly long input.
  NAME: /^[\p{L}'\- ]{2,50}$/u,

  // --- Phone number --------------------------------------------------------
  // Accepts an optional leading "+", then 7-15 digits, with optional
  // spaces/dashes/parentheses in between (very permissive, international).
  PHONE: /^\+?[0-9()\-\s]{7,20}$/,

  // --- Postal / ZIP code (generic international) -------------------------
  // 3-10 characters, letters/numbers/spaces/hyphens (covers "90210",
  // "SW1A 1AA", "K1A-0B1", etc.)
  POSTAL_CODE: /^[A-Za-z0-9\- ]{3,10}$/,

  // --- Credit card number (basic shape check only) ------------------------
  // NOTE: We never actually process raw card numbers on our own server -
  // that job belongs entirely to Stripe/PayPal's secure hosted fields, so
  // full card numbers never touch our backend. This pattern only exists in
  // case you ever need to sanity-check a card number format client-side.
  CREDIT_CARD_BASIC: /^[0-9]{13,19}$/,

  // --- MongoDB-style / generic ID (used for basic ID format checks) -------
  ID: /^[a-zA-Z0-9_-]{1,64}$/,

  // --- Product search query --------------------------------------------
  // Letters, numbers, spaces, and a few safe punctuation marks. This is
  // used to strip anything unusual out of search input before we use it,
  // which also helps prevent someone from injecting regex-breaking
  // characters into our search matching logic.
  SAFE_SEARCH_TEXT: /^[\p{L}\p{N}\s\-'.,&]{1,100}$/u,
};

/**
 * Small helper: run a value through a regex and return a plain boolean.
 * (Just makes call sites read a little nicer: isValid(REGEX.EMAIL, email))
 */
function isValid(pattern, value) {
  if (typeof value !== 'string') return false;
  return pattern.test(value);
}

module.exports = { REGEX, isValid };
