
import app from "./app.js";
import { env } from "./config/env.js";
import {
  checkDatabaseConnection,
  pool,
} from "./config/database.js";

const startServer = async (): Promise<void> => {
  try {
    await checkDatabaseConnection();

    app.listen(env.PORT, () => {
      console.log(
        `PeopleSphere API running at http://localhost:${env.PORT}`,
      );

      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    console.error("Failed to start PeopleSphere API:", error);

    await pool.end();
    process.exit(1);
  }
};

void startServer();
