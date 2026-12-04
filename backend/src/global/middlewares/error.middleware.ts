
import { ErrorRequestHandler } from "express";

export const errorMiddleware: ErrorRequestHandler = (
  error,
  req,
  res,
  next
) => {
  const statusCode =
    typeof error?.statusCode === "number"
      ? error.statusCode
      : 500;

  const message =
    error instanceof Error
      ? error.message
      : "Internal server error";

  if (statusCode >= 500) {
    console.error("Internal Server Error:", error);
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : message,
  });
};
