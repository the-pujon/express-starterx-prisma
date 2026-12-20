import { NextFunction, Request, Response } from "express";
import AppError from "../errors/AppError";
import httpStatus from "http-status";
import jwt, {
  JsonWebTokenError,
  JwtPayload,
  TokenExpiredError,
} from "jsonwebtoken";
import config from "../../config";
import { PrismaUserRepository } from "../../../modules/Auth/infrastructure/persistence/repositories/prisma-user.repository";
import { UserStatus } from "../../../modules/Auth/domain/entities/user.model";
import catchAsync from "../catchAsync";

const userRepository = new PrismaUserRepository();

export const auth = (
  ...requiredRoles: (
    | "admin"
    | "moderator"
    | "superAdmin"
    | "customer"
    | "seller"
  )[]
) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    let token = req.cookies.accessToken;

    if (!token && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "You are not authorized. Login first",
      );
    }

    if (!config.jwt_access_secret) {
      console.error("❌ JWT_ACCESS_SECRET is missing in config.ts or .env");
      throw new AppError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Server error: JWT secret is not configured",
      );
    }

    try {
      const decoded = jwt.verify(token, config.jwt_access_secret) as JwtPayload;
      const { userId, email, role, tokenVersion } = decoded;

      const user = userId
        ? await userRepository.findById(userId)
        : await userRepository.findByEmail(email);

      if (!user) {
        throw new AppError(httpStatus.NOT_FOUND, "This user is not found!");
      }

      if (
        user.status === UserStatus.BLOCKED ||
        user.status === UserStatus.SUSPENDED ||
        user.status === UserStatus.DELETED
      ) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          `Your account is ${user.status}`,
        );
      }

      if (
        typeof tokenVersion === "number" &&
        user.tokenVersion !== tokenVersion
      ) {
        throw new AppError(httpStatus.UNAUTHORIZED, "Token has been revoked");
      }

      if (requiredRoles.length && !requiredRoles.includes(role)) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "You do not have permission to access this resource",
        );
      }

      req.user = decoded;
      next();
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          "Your session has expired. Please login again.",
        );
      } else if (error instanceof JsonWebTokenError) {
        throw new AppError(
          httpStatus.UNAUTHORIZED,
          "Invalid token. Please login again.",
        );
      }
      throw error;
    }
  });
};
