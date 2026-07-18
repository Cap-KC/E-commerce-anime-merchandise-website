// ============================================================================
// src/data/database.js
//
// THIS IS THE ONE FILE YOU CHANGE WHEN YOU PICK A REAL DATABASE.
//
// Right now it exports the JSON-file "fake database" (jsonFileDatabase.js)
// so the app works out of the box. Later, once you've decided on MongoDB,
// PostgreSQL, MySQL, etc., you will:
//
//   1. Write a new file (e.g. "mongoDatabase.js") that implements the same
//      methods: find, findOne, findById, insert, updateById, deleteById.
//   2. Import it below instead of "jsonFileDatabase".
//
// Nothing else in the codebase needs to change, because every repository
// file (src/repositories/*.js) only ever imports FROM THIS FILE - never
// directly from jsonFileDatabase.js.
// ============================================================================

const jsonFileDatabase = require('./jsonFileDatabase');

// 👉 Swap this line when you're ready for a real database, e.g.:
// const database = require('./mongoDatabase');
const database = jsonFileDatabase;

module.exports = database;
