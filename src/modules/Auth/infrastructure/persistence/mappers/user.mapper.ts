import { User as PrismaUser } from "@prisma/client";
import { User, UserRole, UserStatus, MfaMethod } from "../../../domain/entities/user.model";

export function toDomain(doc: PrismaUser): User {
  return User.reconstitute({
    id: doc.id,
    name: doc.name,
    username: doc.username,
    email: doc.email,
    phone: doc.phone,
    password: doc.password,
    role: doc.role as unknown as UserRole,
    status: doc.status as unknown as UserStatus,
    lastLogin: doc.lastLogin,
    isVerified: doc.isVerified,
    provider: doc.provider,
    providerId: doc.providerId ?? null,
    deletedAt: doc.deletedAt ?? null,
    failedLoginAttempts: doc.failedLoginAttempts,
    lastFailedLogin: doc.lastFailedLogin ?? null,
    accountLocked: doc.accountLocked,
    accountLockedUntil: doc.accountLockedUntil ?? null,
    mfaEnabled: doc.mfaEnabled,
    mfaMethod: doc.mfaMethod ? (doc.mfaMethod as unknown as MfaMethod) : null,
    mfaSecret: doc.mfaSecret ?? null,
    lastPasswordChange: doc.lastPasswordChange,
    tokenVersion: doc.tokenVersion,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  });
}

export function toCreateData(user: User) {
  return {
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    password: user.getPassword(),
    role: user.role as unknown as PrismaUser["role"],
    status: user.status as unknown as PrismaUser["status"],
    lastLogin: user.lastLogin,
    isVerified: user.isVerified,
    provider: user.provider,
    providerId: user.providerId ?? null,
    deletedAt: user.deletedAt ?? null,
    tokenVersion: user.tokenVersion,
    failedLoginAttempts: user.getFailedLoginAttempts(),
    lastFailedLogin: user.getLastFailedLogin() ?? null,
    accountLocked: user.isLocked(),
    accountLockedUntil: user.getLockExpiresAt() ?? null,
    mfaEnabled: user.mfaEnabled,
    mfaMethod: user.mfaMethod ? (user.mfaMethod as unknown as PrismaUser["mfaMethod"]) : null,
    mfaSecret: user.getMfaSecret() ?? null,
    lastPasswordChange: user.lastPasswordChange,
  };
}

export function toUpdateData(user: User) {
  return {
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    password: user.getPassword(),
    role: user.role as unknown as PrismaUser["role"],
    status: user.status as unknown as PrismaUser["status"],
    lastLogin: user.lastLogin,
    isVerified: user.isVerified,
    provider: user.provider,
    providerId: user.providerId ?? null,
    deletedAt: user.deletedAt ?? null,
    tokenVersion: user.tokenVersion,
    failedLoginAttempts: user.getFailedLoginAttempts(),
    lastFailedLogin: user.getLastFailedLogin() ?? null,
    accountLocked: user.isLocked(),
    accountLockedUntil: user.getLockExpiresAt() ?? null,
    mfaEnabled: user.mfaEnabled,
    mfaMethod: user.mfaMethod ? (user.mfaMethod as unknown as PrismaUser["mfaMethod"]) : null,
    mfaSecret: user.getMfaSecret() ?? null,
    lastPasswordChange: user.lastPasswordChange,
  };
}
