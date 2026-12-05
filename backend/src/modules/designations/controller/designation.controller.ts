import type { RequestHandler, Response } from "express";

import {
  createDesignationSchema,
  designationListQuerySchema,
  updateDesignationSchema,
  updateDesignationStatusSchema,
} from "../../../global/validation/designation.validation.js";

import {
  addDesignation,
  changeDesignationStatus,
  editDesignation,
  getDesignationById,
  getDesignations,
  removeDesignation,
  DesignationServiceError,
} from "../service/designation.service.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getId(value: unknown): string | null {
  if (typeof value !== "string" || !UUID_REGEX.test(value)) {
    return null;
  }

  return value;
}

function handleError(error: unknown, res: Response): void {
  if (error instanceof DesignationServiceError) {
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

export const createDesignationController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = createDesignationSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const designation = await addDesignation(parsed.data);

      res.status(201).json({
        success: true,
        message: "Designation created successfully",
        data: designation,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const getDesignationsController: RequestHandler =
  async (req, res) => {
    try {
      const parsed = designationListQuerySchema.safeParse(
        req.query,
      );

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

      const result = await getDesignations(filters);

      res.status(200).json({
        success: true,
        message: "Designations retrieved successfully",
        data: result.designations,
        pagination: result.pagination,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const getDesignationByIdController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid designation ID",
        });
        return;
      }

      const designation = await getDesignationById(id);

      res.status(200).json({
        success: true,
        message: "Designation retrieved successfully",
        data: designation,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const updateDesignationController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid designation ID",
        });
        return;
      }

      const parsed = updateDesignationSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: parsed.error.flatten(),
        });
        return;
      }

      const designation = await editDesignation(id, parsed.data);

      res.status(200).json({
        success: true,
        message: "Designation updated successfully",
        data: designation,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const updateDesignationStatusController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid designation ID",
        });
        return;
      }

      const parsed = updateDesignationStatusSchema.safeParse(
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

      const designation = await changeDesignationStatus(
        id,
        parsed.data.is_active,
      );

      res.status(200).json({
        success: true,
        message: `Designation ${
          parsed.data.is_active ? "activated" : "deactivated"
        } successfully`,
        data: designation,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

export const deleteDesignationController: RequestHandler =
  async (req, res) => {
    try {
      const id = getId(req.params.id);

      if (!id) {
        res.status(400).json({
          success: false,
          message: "Invalid designation ID",
        });
        return;
      }

      await removeDesignation(id);

      res.status(200).json({
        success: true,
        message: "Designation deleted successfully",
      });
    } catch (error) {
      handleError(error, res);
    }
  };