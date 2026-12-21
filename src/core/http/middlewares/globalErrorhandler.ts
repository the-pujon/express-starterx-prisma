import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import config from "../../config";
import AppError from "../errors/AppError";
import handleZodError from "../errors/handleZodError";
import { TErrorSources } from "../types/error";

const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Something went wrong!";
  let errorSources: TErrorSources = [
    {
      path: "",
      message: "Something went wrong",
    },
  ];

  if (err instanceof ZodError) {
    const simplified = handleZodError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      // Unique constraint violation
      const fields = (err.meta?.target as string[])?.join(", ") || "field";
      statusCode = 409;
      message = "Duplicate entry";
      errorSources = [{ path: fields, message: `${fields} already exists` }];
    } else if (err.code === "P2025") {
      // Record not found
      statusCode = 404;
      message = "Record not found";
      errorSources = [{ path: "", message: "The requested record was not found" }];
    } else if (err.code === "P2003") {
      // Foreign key constraint violation
      statusCode = 400;
      message = "Related record not found";
      errorSources = [{ path: "", message: err.message }];
    } else {
      statusCode = 400;
      message = "Database error";
      errorSources = [{ path: "", message: err.message }];
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = "Validation Error";
    errorSources = [{ path: "", message: err.message }];
  } else if (err instanceof Prisma.PrismaClientInitializationError) {
    statusCode = 503;
    message = "Database connection error";
    errorSources = [{ path: "", message: "Unable to connect to the database" }];
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorSources = [{ path: "", message: err.message }];
  } else if (err instanceof Error) {
    message = err.message;
    errorSources = [{ path: "", message: err.message }];
  }

  const isDev = config.NODE_ENV === "development";

  return res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    ...(isDev ? { err, stack: err?.stack } : {}),
  });
};

export default globalErrorHandler;
