
import "dotenv/config";

const port = Number(process.env.PORT ?? 5000);
const dbPort = Number(process.env.DB_PORT ?? 5432);
const dbPoolMax = Number(process.env.DB_POOL_MAX ?? 10);

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error("Invalid PORT configuration");
}

if (!Number.isInteger(dbPort) || dbPort <= 0 || dbPort > 65535) {
  throw new Error("Invalid DB_PORT configuration");
}

if (!Number.isInteger(dbPoolMax) || dbPoolMax <= 0) {
  throw new Error("Invalid DB_POOL_MAX configuration");
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: port,
  FRONTEND_URL: process.env.FRONTEND_URL ?? "http://localhost:3000",

  DATABASE: {
    HOST: process.env.DB_HOST ?? "localhost",
    PORT: dbPort,
    NAME: process.env.DB_NAME ?? "peoplesphere",
    USER: process.env.DB_USER ?? "postgres",
    PASSWORD: process.env.DB_PASSWORD ?? "",
    POOL_MAX: dbPoolMax,
  },
} as const;
