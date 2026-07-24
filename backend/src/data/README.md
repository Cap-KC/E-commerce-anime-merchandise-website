<<<<<<< HEAD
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
=======
# Database

This backend is now backed by a real **MySQL** database, accessed through
[Prisma](https://www.prisma.io/).

## Where things live

- `prisma/schema.prisma` - the full data model (Users, Addresses, Products,
  ProductImages/Tags/ScaleOptions, Carts/CartItems, Orders/OrderItems).
- `prisma/migrations/` - the SQL migration(s) that create those tables.
  Run `npx prisma migrate deploy` (or `migrate dev` while developing) to
  apply them to your database.
- `src/config/prismaClient.js` - the single shared Prisma Client instance
  every repository imports.
- `src/repositories/*.js` - the ONLY files that talk to the database
  directly (via Prisma). Controllers never import `@prisma/client` or the
  schema directly; they only call functions on these repositories. This
  keeps "how we store data" separate from "what our app does with data" -
  useful if you ever want to change the shape of a table without touching
  every controller that uses it.
- `src/data/seed.js` - run with `npm run seed` to populate the database
  with sample anime merchandise products and a demo admin account
  (`admin@animestore.test` / `AdminPass123!`).

## Getting a database running locally

1. Install MySQL locally, or run one in Docker:
   ```bash
   docker run --name animestore-mysql -e MYSQL_ROOT_PASSWORD=password \
     -e MYSQL_DATABASE=animestore -p 3306:3306 -d mysql:8
   ```
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, e.g.:
   ```
   DATABASE_URL="mysql://root:password@localhost:3306/animestore"
   ```
3. Generate the Prisma Client and create the tables:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
   (Use `npx prisma migrate dev` instead if you plan to keep editing
   `schema.prisma` and want Prisma to generate new migrations for you.)
4. Seed some sample data:
   ```bash
   npm run seed
   ```
5. Start the server as usual: `npm run dev`.

## Inspecting the data

`npx prisma studio` opens a local GUI in your browser for browsing and
editing every table - handy while developing.
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
