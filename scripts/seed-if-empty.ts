// Runs when the hosted service starts, after the migrations. Unlike
// `npm run seed`, it never deletes or changes existing data.
import pg from "pg";
import { seedIfEmpty } from "./insert-demo.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const client = new pg.Client({ connectionString });
await client.connect();
try {
  console.log(await seedIfEmpty(client));
} finally {
  await client.end();
}
