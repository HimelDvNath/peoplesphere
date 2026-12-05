
export type HolidayType =
  | "PUBLIC"
  | "COMPANY"
  | "OPTIONAL"
  | "SPECIAL";

export interface CreateHolidayInput {
  name: string;
  description?: string | null;
  holiday_type: HolidayType;
  start_date: string;
  end_date: string;
}

export interface UpdateHolidayInput {
  name?: string;
  description?: string | null;
  holiday_type?: HolidayType;
  start_date?: string;
  end_date?: string;
  is_active?: boolean;
}

export interface HolidayFilters {
  search?: string;
  holiday_type?: HolidayType;
  is_active?: boolean;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}

export interface UpdateWeeklyOffDayInput {
  day_of_week: number;
  is_active: boolean;
}
