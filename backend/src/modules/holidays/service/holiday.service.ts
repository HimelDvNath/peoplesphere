
import * as holidayRepository from "../repository/holiday.repository.js";

import type {
  CreateHolidayInput,
  HolidayFilters,
  UpdateHolidayInput,
  UpdateWeeklyOffDayInput,
} from "../types/holiday.types.js";

export class HolidayServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "HolidayServiceError";
  }
}

function validateDateRange(
  startDate: string,
  endDate: string
) {
  if (endDate < startDate) {
    throw new HolidayServiceError(
      "End date cannot be before start date",
      400
    );
  }
}

function isValidCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateRealDate(value: string) {
  if (!isValidCalendarDate(value)) {
    throw new HolidayServiceError(
      `Invalid calendar date: ${value}`,
      400
    );
  }
}

export async function createHoliday(
  input: CreateHolidayInput,
  userId: string
) {
  validateRealDate(input.start_date);
  validateRealDate(input.end_date);
  validateDateRange(input.start_date, input.end_date);

  return holidayRepository.createHoliday(input, userId);
}

export async function getHolidays(filters: HolidayFilters) {
  return holidayRepository.findHolidays(filters);
}

export async function getHolidayById(id: string) {
  const holiday = await holidayRepository.findHolidayById(id);

  if (!holiday) {
    throw new HolidayServiceError("Holiday not found", 404);
  }

  return holiday;
}

export async function updateHoliday(
  id: string,
  input: UpdateHolidayInput,
  userId: string
) {
  const existing = await getHolidayById(id);

  const startDate = input.start_date ?? existing.start_date;
  const endDate = input.end_date ?? existing.end_date;

  validateRealDate(startDate);
  validateRealDate(endDate);
  validateDateRange(startDate, endDate);

  const updated = await holidayRepository.updateHoliday(
    id,
    input,
    userId
  );

  if (!updated) {
    throw new HolidayServiceError("Holiday not found", 404);
  }

  return updated;
}

export async function deleteHoliday(id: string) {
  await getHolidayById(id);

  const deleted = await holidayRepository.deleteHoliday(id);

  if (!deleted) {
    throw new HolidayServiceError("Holiday not found", 404);
  }

  return deleted;
}

export async function getWeeklyOffDays() {
  return holidayRepository.findWeeklyOffDays();
}

export async function updateWeeklyOffDay(
  input: UpdateWeeklyOffDayInput
) {
  return holidayRepository.updateWeeklyOffDay(input);
}

export async function getCalendarEvents(
  fromDate: string,
  toDate: string
) {
  validateRealDate(fromDate);
  validateRealDate(toDate);
  validateDateRange(fromDate, toDate);

  const start = new Date(`${fromDate}T00:00:00Z`).getTime();
  const end = new Date(`${toDate}T00:00:00Z`).getTime();

  const maxRangeDays = 366;

  if ((end - start) / 86400000 > maxRangeDays) {
    throw new HolidayServiceError(
      "Calendar range cannot exceed 367 days",
      400
    );
  }

  return holidayRepository.findCalendarEvents(
    fromDate,
    toDate
  );
}

export async function getCalendarDate(date: string) {
  validateRealDate(date);

  return holidayRepository.findCalendarDate(date);
}
