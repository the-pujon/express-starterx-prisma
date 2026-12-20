// Public API for the Auth module.
// Other modules should only import from this entry point.

export { AuthRoutes } from "./presentation/routes/auth.route";
export { AuthValidation } from "./presentation/validation/auth.validation";
export {
  User,
  UserRole,
  UserStatus,
  MfaMethod,
} from "./domain/entities/user.model";
export { AuthSession } from "./domain/entities/auth-session.model";
export type { IUserRepository } from "./domain/ports/user.repository.interface";
export type { IAuthSessionRepository } from "./domain/ports/auth-session.repository.interface";
export { PrismaUserRepository } from "./infrastructure/persistence/repositories/prisma-user.repository";
export { RedisAuthSessionRepository } from "./infrastructure/persistence/repositories/redis-auth-session.repository";
