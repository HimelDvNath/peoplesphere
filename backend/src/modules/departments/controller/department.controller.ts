import type { RequestHandler } from "express";

import {
  createDepartmentSchema,
  departmentListQuerySchema,
  updateDepartmentSchema,
  updateDepartmentStatusSchema,
} from "../../../global/validation/department.validation.js";

import {
  addDepartment,
  changeDepartmentStatus,
  editDepartment,
  getDepartmentById,
  getDepartments,
  removeDepartment,
  DepartmentServiceError,
} from "../service/department.service.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getId(value: unknown): string | null {
  if (typeof value !== "string" || !UUID_REGEX.test(value)) {
    return null;
  }

  return value;
}

function handleError(
  error: unknown,
  res: Parameters<RequestHandler>[1],
) {
  if (error instanceof DepartmentServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

export const createDepartmentController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createDepartmentSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const department = await addDepartment(parsed.data);

      res.status(201).json({
        success: true,
        message: "Department created successfully",
        data: department,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const getDepartmentsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = departmentListQuerySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid query parameters",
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
  ...(parsed.data.is_active !== undefined
    ? { is_active: parsed.data.is_active === "true" }
    : {}),
};

const result = await getDepartments(filters);

      res.status(200).json({
        success: true,
        message: "Departments retrieved successfully",
        data: result.departments,
        pagination: result.pagination,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const getDepartmentByIdController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid department ID",
        });
        return;
      }

      const department = await getDepartmentById(id);

      res.status(200).json({
        success: true,
        message: "Department retrieved successfully",
        data: department,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const updateDepartmentController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid department ID",
        });
        return;
      }

      const parsed = updateDepartmentSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const department = await editDepartment(id, parsed.data);

      res.status(200).json({
        success: true,
        message: "Department updated successfully",
        data: department,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const updateDepartmentStatusController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid department ID",
        });
        return;
      }

      const parsed = updateDepartmentStatusSchema.safeParse(
        req.body,
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const department = await changeDepartmentStatus(
        id,
        parsed.data.is_active,
      );

      res.status(200).json({
        success: true,
        message: `Department ${
          parsed.data.is_active ? "activated" : "deactivated"
        } successfully`,
        data: department,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const deleteDepartmentController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid department ID",
        });
        return;
      }

      await removeDepartment(id);

      res.status(200).json({
        success: true,
        message: "Department deleted successfully",
      });
    } catch (error) {
      handleError(error, res);
    }
  };