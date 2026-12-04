
import { Pool } from "pg";
import { env } from "./env.js";

export const pool = new Pool({
  host: env.DATABASE.HOST,
  port: env.DATABASE.PORT,
  database: env.DATABASE.NAME,
  user: env.DATABASE.USER,
  password: env.DATABASE.PASSWORD,

  max: env.DATABASE.POOL_MAX,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

export const checkDatabaseConnection = async (): Promise<void> => {
  const result = await pool.query("SELECT NOW() AS current_time");

  console.log("PostgreSQL connected successfully.");
  console.log("Database time:", result.rows[0].current_time);
};
