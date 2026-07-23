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
