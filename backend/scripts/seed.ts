
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "../src/config/database.js";

const seedsDirectory = path.resolve(
  process.cwd(),
  "../database/seeds"
);

const runSeeds = async (): Promise<void> => {
  try {
    const files = (await readdir(seedsDirectory))
      .filter((file) => /^\d{3,}_[a-z0-9_]+\.sql$/.test(file))
      .sort();

    if (files.length === 0) {
      console.log("No seed files found.");
      return;
    }

    for (const file of files) {
      const filePath = path.join(seedsDirectory, file);
      const sql = await readFile(filePath, "utf-8");

      console.log(`Running seed: ${file}`);

      await pool.query(sql);

      console.log(`Completed seed: ${file}`);
    }

    console.log("All seed files executed successfully.");
  } catch (error) {
    console.error("Seed execution failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

await runSeeds();
