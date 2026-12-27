import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

// Local: file:local.db (no account needed). Live: your Turso URL + token.
const g = globalThis as unknown as { __libsql?: Client };
const client =
  g.__libsql ??
  createClient({
    url: process.env.DATABASE_URL ?? "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
if (process.env.NODE_ENV !== "production") g.__libsql = client;

export const db = drizzle(client, { schema });
export { client };
export { schema };
