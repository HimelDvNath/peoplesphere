
export type CompanySettingCategory =
  | "COMPANY"
  | "WORKING_HOURS"
  | "GENERAL"
  | "POLICIES";

export interface CompanySetting {
  id: string;
  setting_key: string;
  category: CompanySettingCategory;
  setting_value: Record<string, unknown>;
  description: string | null;
  is_editable: boolean;
  updated_by_user_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateCompanySettingInput {
  setting_value: Record<string, unknown>;
}

export interface CompanySettingsActor {
  user_id: string;
  employee_id: string | null;
  username: string;
  roles: string[];
}
