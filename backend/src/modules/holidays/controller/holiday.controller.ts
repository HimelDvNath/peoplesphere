
import type { RequestHandler } from "express";

import * as holidayService from "../service/holiday.service.js";

import {
  createHolidaySchema,
  updateHolidaySchema,
  holidayFiltersSchema,
  updateWeeklyOffDaySchema,
  calendarFiltersSchema,
  calendarDateSchema,
} from "../../../global/validation/holiday.validation.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sendError(
  res: Parameters<RequestHandler>[1],
  error: unknown
) {
  if (error instanceof holidayService.HolidayServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Holiday controller error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

function getUserId(req: Parameters<RequestHandler>[0]) {
  return req.auth?.user_id;
}

function getParam(
  req: Parameters<RequestHandler>[0],
  name: string
): string | undefined {
  const value = req.params[name];

  return typeof value === "string" ? value : undefined;
}

function validateId(
  id: string | undefined,
  res: Parameters<RequestHandler>[1]
): id is string {
  if (!id || !UUID_REGEX.test(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid holiday ID",
    });

    return false;
  }

  return true;
}

export const createHolidayController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = createHolidaySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthenticated user",
      });
      return;
    }

    const input = {
      name: parsed.data.name,
      holiday_type: parsed.data.holiday_type,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
    };

    const data = await holidayService.createHoliday(
      input,
      userId
    );

    res.status(201).json({
      success: true,
      message: "Holiday created successfully",
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getHolidaysController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = holidayFiltersSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid filters",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const filters = {
      page: parsed.data.page,
      limit: parsed.data.limit,
      ...(parsed.data.search !== undefined
        ? { search: parsed.data.search }
        : {}),
      ...(parsed.data.holiday_type !== undefined
        ? { holiday_type: parsed.data.holiday_type }
        : {}),
      ...(parsed.data.is_active !== undefined
        ? { is_active: parsed.data.is_active === "true" }
        : {}),
      ...(parsed.data.from_date !== undefined
        ? { from_date: parsed.data.from_date }
        : {}),
      ...(parsed.data.to_date !== undefined
        ? { to_date: parsed.data.to_date }
        : {}),
    };

    const result = await holidayService.getHolidays(filters);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getHolidayByIdController: RequestHandler = async (
  req,
  res
) => {
  try {
    const id = getParam(req, "id");

    if (!validateId(id, res)) return;

    const data = await holidayService.getHolidayById(id);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateHolidayController: RequestHandler = async (
  req,
  res
) => {
  try {
    const id = getParam(req, "id");

    if (!validateId(id, res)) return;

    const parsed = updateHolidaySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthenticated user",
      });
      return;
    }

    const input = {
      ...(parsed.data.name !== undefined
        ? { name: parsed.data.name }
        : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
      ...(parsed.data.holiday_type !== undefined
        ? { holiday_type: parsed.data.holiday_type }
        : {}),
      ...(parsed.data.start_date !== undefined
        ? { start_date: parsed.data.start_date }
        : {}),
      ...(parsed.data.end_date !== undefined
        ? { end_date: parsed.data.end_date }
        : {}),
      ...(parsed.data.is_active !== undefined
        ? { is_active: parsed.data.is_active }
        : {}),
    };

    const data = await holidayService.updateHoliday(
      id,
      input,
      userId
    );

    res.status(200).json({
      success: true,
      message: "Holiday updated successfully",
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteHolidayController: RequestHandler = async (
  req,
  res
) => {
  try {
    const id = getParam(req, "id");

    if (!validateId(id, res)) return;

    const data = await holidayService.deleteHoliday(id);

    res.status(200).json({
      success: true,
      message: "Holiday deleted successfully",
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getWeeklyOffDaysController: RequestHandler = async (
  _req,
  res
) => {
  try {
    const data = await holidayService.getWeeklyOffDays();

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateWeeklyOffDayController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = updateWeeklyOffDaySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const data = await holidayService.updateWeeklyOffDay(
      parsed.data
    );

    res.status(200).json({
      success: true,
      message: "Weekly off day updated successfully",
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getCalendarEventsController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = calendarFiltersSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid calendar filters",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const data = await holidayService.getCalendarEvents(
      parsed.data.from_date,
      parsed.data.to_date
    );

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getCalendarDateController: RequestHandler = async (
  req,
  res
) => {
  try {
    const parsed = calendarDateSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid date",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const data = await holidayService.getCalendarDate(
      parsed.data.date
    );

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    sendError(res, error);
  }
};
