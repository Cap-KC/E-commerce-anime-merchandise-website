// ============================================================================
// src/data/jsonFileDatabase.js
//
// WHAT IS THIS FILE?
// A very small "pretend database" that saves data as JSON files on your
// hard drive instead of a real database server. It exists so this project
// runs immediately with ZERO setup (no database to install).
//
// It is intentionally written to look like how a real database client
// behaves (find / findOne / findById / insert / updateById / deleteById)
// so that swapping it for MongoDB, PostgreSQL, etc. later is easy - see
// src/data/README.md for the step-by-step swap guide.
//
// NOTE FOR BEGINNERS: Reading/writing a file every time is slow and not
// safe if many people use the app at once. That is exactly why this is a
// placeholder, not a production database.
// ============================================================================

const fs = require('fs');
const path = require('path');

// Every JSON "table" (users.json, products.json, ...) lives in this folder.
const STORE_DIR = path.join(__dirname, 'store');

// Make sure the folder exists before we try to read/write files in it.
if (!fs.existsSync(STORE_DIR)) {
  fs.mkdirSync(STORE_DIR, { recursive: true });
}

/**
 * Returns the full file path for a given "collection" (table) name.
 * e.g. collectionPath('users') -> ".../src/data/store/users.json"
 */
function collectionPath(collectionName) {
  return path.join(STORE_DIR, `${collectionName}.json`);
}

/**
 * Reads a collection's JSON file and parses it into a JavaScript array.
 * If the file doesn't exist yet, we start with an empty array.
 */
function readCollection(collectionName) {
  const filePath = collectionPath(collectionName);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  // Guard against an empty file causing a JSON parse error
  return raw.trim() ? JSON.parse(raw) : [];
}

/**
 * Converts a JavaScript array back into JSON text and saves it to disk.
 */
function writeCollection(collectionName, records) {
  const filePath = collectionPath(collectionName);
  // "null, 2" pretty-prints the JSON with 2-space indentation so the file
  // is easy for a human to open and read.
  fs.writeFileSync(filePath, JSON.stringify(records, null, 2), 'utf-8');
}

/**
 * A simple "does this record match this filter" checker.
 * Example: matches({ email: 'a@b.com' }, user) checks user.email === 'a@b.com'
 */
function matches(filter, record) {
  return Object.keys(filter).every((key) => record[key] === filter[key]);
}

const jsonFileDatabase = {
  /**
   * Find ALL records in a collection that match the filter.
   * Pass an empty object {} to get every record.
   */
  find(collectionName, filter = {}) {
    const records = readCollection(collectionName);
    return records.filter((record) => matches(filter, record));
  },

  /**
   * Find the FIRST record that matches the filter, or null if none match.
   */
  findOne(collectionName, filter = {}) {
    const records = readCollection(collectionName);
    return records.find((record) => matches(filter, record)) || null;
  },

  /**
   * Find a single record by its unique "id" field.
   */
  findById(collectionName, id) {
    const records = readCollection(collectionName);
    return records.find((record) => record.id === id) || null;
  },

  /**
   * Add a new record to a collection and save it to disk.
   * Returns the record that was inserted.
   */
  insert(collectionName, record) {
    const records = readCollection(collectionName);
    records.push(record);
    writeCollection(collectionName, records);
    return record;
  },

  /**
   * Update the record with the given id, merging in "updates".
   * Returns the updated record, or null if no record had that id.
   */
  updateById(collectionName, id, updates) {
    const records = readCollection(collectionName);
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;

    records[index] = { ...records[index], ...updates };
    writeCollection(collectionName, records);
    return records[index];
  },

  /**
   * Remove the record with the given id.
   * Returns true if something was deleted, false otherwise.
   */
  deleteById(collectionName, id) {
    const records = readCollection(collectionName);
    const nextRecords = records.filter((record) => record.id !== id);
    const didDelete = nextRecords.length !== records.length;
    if (didDelete) writeCollection(collectionName, nextRecords);
    return didDelete;
  },

  /**
   * Replace an entire collection at once. Mainly used by the seed script.
   */
  seedCollection(collectionName, records) {
    writeCollection(collectionName, records);
  },
};

module.exports = jsonFileDatabase;
