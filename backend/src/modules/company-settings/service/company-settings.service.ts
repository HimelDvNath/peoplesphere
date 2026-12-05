
import { z } from "zod";
import {
  settingKeySchema,
  updateCompanySettingSchema,
  validateCompanySettingValue,
} from "../../../global/validation/company-settings.validation.js";
import * as repository from "../repository/company-settings.repository.js";
import type { CompanySettingsActor } from "../types/company-settings.types.js";

const writeRoles = ["SUPER_ADMIN", "HR_ADMIN"];

function fail(message: string, statusCode: number): never {
  throw Object.assign(new Error(message), { statusCode });
}

function isWriter(actor: CompanySettingsActor): boolean {
  return actor.roles.some((role) => writeRoles.includes(role));
}

function validateKey(key: string): string {
  const result = settingKeySchema.safeParse(key);

  if (!result.success) {
    fail("Invalid company setting key", 400);
  }

  return result.data;
}

export async function getCompanySettings() {
  return repository.findAllCompanySettings();
}

export async function getCompanySettingByKey(key: string) {
  const validKey = validateKey(key);
  const setting = await repository.findCompanySettingByKey(validKey);

  if (!setting) {
    fail("Company setting not found", 404);
  }

  return setting;
}

export async function updateCompanySetting(
  key: string,
  input: unknown,
  actor: CompanySettingsActor,
) {
  if (!isWriter(actor)) {
    fail("Only Super Admin or HR Admin can update company settings", 403);
  }

  const validKey = validateKey(key);
  const inputResult = updateCompanySettingSchema.safeParse(input);

  if (!inputResult.success) {
    fail(
      inputResult.error.issues[0]?.message ?? "Invalid setting data",
      400,
    );
  }

  let validatedValue: Record<string, unknown>;

  try {
    validatedValue = validateCompanySettingValue(
      validKey,
      inputResult.data.setting_value,
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      fail(error.issues[0]?.message ?? "Invalid setting value", 400);
    }

    if (error instanceof Error) {
      fail(error.message, 400);
    }

    throw error;
  }

  if (validKey === "company.timezone") {
    const timezone = validatedValue.timezone;

    if (typeof timezone !== "string") {
      fail("Invalid timezone", 400);
    }

    try {
      new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    } catch {
      fail("Unsupported timezone", 400);
    }
  }

  const updated = await repository.updateCompanySetting(
    validKey,
    validatedValue,
    actor,
  );

  if (!updated) {
    fail("Setting not found or is not editable", 404);
  }

  return updated;
}
