# Database - room left on purpose

You told us you haven't picked a database yet, so this backend is built so
that decision can happen **later without rewriting your business logic**.

## How it works right now

- `jsonFileDatabase.js` is a tiny "fake database" that stores data as JSON
  files on disk, inside `src/data/store/`. It supports the same handful of
  operations any real database needs: `find`, `findOne`, `findById`,
  `insert`, `updateById`, `deleteById`.
- Nothing else in the app (controllers, repositories) talks to files
  directly. Everything goes through **repositories**
  (`src/repositories/*.js`), and repositories only call the methods above.

## How to swap in a real database later

When you're ready to use MongoDB, PostgreSQL, MySQL, etc:

1. Create a new file, e.g. `src/data/mongoDatabase.js` (or `postgresDatabase.js`),
   that implements the exact same five methods as `jsonFileDatabase.js`
   (`find`, `findOne`, `findById`, `insert`, `updateById`, `deleteById`)
   using your chosen database driver/ORM (Mongoose, Prisma, Sequelize, etc).
2. Open `src/data/database.js` and change the single line that decides
   which implementation gets exported.
3. That's it - none of the repositories, controllers, or routes need to
   change, because they only ever depend on the shared interface.

This pattern is called the **Repository Pattern**. It keeps "how we store
data" separate from "what our app does with data", which is exactly what
lets you delay the database decision.
