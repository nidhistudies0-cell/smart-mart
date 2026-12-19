import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema.js";
import * as dotenv from "dotenv";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import path from "path";

// This file runs from src/ (tsx) and dist/src/ (compiled), so search upward for the repo's .env.
function findEnvFile(start: string): string | undefined {
  for (let dir = start; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, ".env");
    if (existsSync(candidate)) return candidate;
    if (path.dirname(dir) === dir) return undefined;
  }
}

const envFile = findEnvFile(path.dirname(fileURLToPath(import.meta.url)));
if (envFile) dotenv.config({ path: envFile });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing in environment variables.");
}

neonConfig.webSocketConstructor = ws;

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });

export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];