
import { pool } from "../../../config/database.js";
import type {
  CompanySetting,
  CompanySettingsActor,
} from "../types/company-settings.types.js";

export async function findAllCompanySettings(): Promise<CompanySetting[]> {
  const result = await pool.query<CompanySetting>(
    `SELECT *
     FROM company_settings
     ORDER BY category ASC, setting_key ASC`,
  );

  return result.rows;
}

export async function findCompanySettingByKey(
  key: string,
): Promise<CompanySetting | null> {
  const result = await pool.query<CompanySetting>(
    `SELECT *
     FROM company_settings
     WHERE setting_key = $1`,
    [key],
  );

  return result.rows[0] ?? null;
}

export async function updateCompanySetting(
  key: string,
  value: Record<string, unknown>,
  actor: CompanySettingsActor,
): Promise<CompanySetting | null> {
  const result = await pool.query<CompanySetting>(
    `UPDATE company_settings
     SET setting_value = $2::jsonb,
         updated_by_user_id = $3
     WHERE setting_key = $1
       AND is_editable = TRUE
     RETURNING *`,
    [key, JSON.stringify(value), actor.user_id],
  );

  return result.rows[0] ?? null;
}
