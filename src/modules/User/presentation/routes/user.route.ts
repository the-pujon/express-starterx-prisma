import express from "express";
import { UserController } from "../controllers/user.controller";
import { auth } from "../../../../core/http/middlewares/auth";
import { UserProfileService } from "../../application/services/user-profile.service";
import { UserManagementService } from "../../application/services/user-management.service";
import {
  AuthValidation,
  PrismaUserRepository,
  RedisAuthSessionRepository,
} from "../../../Auth";
import { PrismaUserProfileRepository } from "../../infrastructure/persistence/repositories/prisma-user-profile.repository";
import validateRequest from "../../../../core/http/middlewares/validateRequest";
import { UserValidation } from "../validation/user.validation";

const router = express.Router();

// ==========================================
// Composition Root (Manual Wiring)
// ==========================================

const userRepository = new PrismaUserRepository();
const userProfileRepository = new PrismaUserProfileRepository();
const sessionRepository = new RedisAuthSessionRepository();

const userProfileService = new UserProfileService(
  userProfileRepository,
  userRepository,
);
const userManagementService = new UserManagementService(
  userRepository,
  userProfileRepository,
  sessionRepository,
);

const userController = new UserController(
  userProfileService,
  userManagementService,
);

// ==========================================
// Routes Definition
// ==========================================

// Protected routes (require authentication)
router.get("/me", auth(), userController.getMe);
router.patch(
  "/me",
  auth(),
  validateRequest(UserValidation.updateMeSchema),
  userController.updateMe,
);
router.patch(
  "/me/profile",
  auth(),
  validateRequest(UserValidation.updateProfileSchema),
  userController.updateMyProfile,
);

// Admin routes (static paths before dynamic /:id)
router.get("/", auth("superAdmin", "admin"), userController.getAllUsers);
router.patch(
  "/change-role",
  auth("admin", "superAdmin"),
  validateRequest(AuthValidation.changeRoleSchema),
  userController.changeRole,
);
router.get(
  "/:id",
  auth("superAdmin", "admin"),
  validateRequest(UserValidation.userIdParamSchema),
  userController.getUserById,
);
router.delete(
  "/:id",
  auth("superAdmin"),
  validateRequest(UserValidation.userIdParamSchema),
  userController.deleteUser,
);

export const UserRoutes = router;
