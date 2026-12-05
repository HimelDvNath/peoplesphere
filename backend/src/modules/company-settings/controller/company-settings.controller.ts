
import type { Request, RequestHandler } from "express";
import * as service from "../service/company-settings.service.js";

function getActor(req: Request) {
  if (!req.auth) {
    throw Object.assign(new Error("Authentication required"), {
      statusCode: 401,
    });
  }

  return req.auth;
}

function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0] ?? "";

  return "";
}

function handle(
  action: (req: Request) => Promise<unknown>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const data = await action(req);

      res.status(200).json({
        success: true,
        message: "Request successful",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const getCompanySettingsController = handle(() =>
  service.getCompanySettings(),
);

export const getCompanySettingByKeyController = handle((req) =>
  service.getCompanySettingByKey(getParam(req, "key")),
);

export const updateCompanySettingController = handle((req) =>
  service.updateCompanySetting(
    getParam(req, "key"),
    req.body,
    getActor(req),
  ),
);
