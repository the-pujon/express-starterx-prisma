import bcrypt from "bcrypt";
import prisma from "../../../../../core/database/prisma";
import config from "../../../../../core/config";
import { toDomain, toCreateData, toUpdateData } from "../mappers/user.mapper";
import { IUserRepository } from "../../../domain/ports/user.repository.interface";
import { User } from "../../../domain/entities/user.model";

export class PrismaUserRepository implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    const doc = await prisma.user.findUnique({ where: { id } });
    return doc ? toDomain(doc) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const doc = await prisma.user.findUnique({ where: { email } });
    return doc ? toDomain(doc) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const doc = await prisma.user.findUnique({ where: { username } });
    return doc ? toDomain(doc) : null;
  }

  async findByProvider(provider: string, providerId: string): Promise<User | null> {
    const doc = await prisma.user.findFirst({ where: { provider, providerId } });
    return doc ? toDomain(doc) : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await prisma.user.count({ where: { email } });
    return count > 0;
  }

  async existsByUsername(username: string): Promise<boolean> {
    const count = await prisma.user.count({ where: { username } });
    return count > 0;
  }

  async save(user: User): Promise<User> {
    if (!user.id) {
      const data = toCreateData(user);

      // Hash non-empty plain-text password before persisting
      if (data.password && !data.password.startsWith("$2")) {
        const salt = await bcrypt.genSalt(Number(config.bcrypt_salt_rounds) || 12);
        data.password = await bcrypt.hash(data.password, salt);
        data.lastPasswordChange = new Date();
      }

      const created = await prisma.user.create({ data });
      return toDomain(created);
    } else {
      const data = toUpdateData(user);

      // Hash plain-text password before persisting
      if (data.password && !data.password.startsWith("$2")) {
        const salt = await bcrypt.genSalt(Number(config.bcrypt_salt_rounds) || 12);
        data.password = await bcrypt.hash(data.password, salt);
        data.lastPasswordChange = new Date();
      }

      const updated = await prisma.user.update({ where: { id: user.id }, data });
      return toDomain(updated);
    }
  }

  async delete(id: string): Promise<User | null> {
    const doc = await prisma.user.delete({ where: { id } });
    return doc ? toDomain(doc) : null;
  }

  async findAll(filters: {
    limit?: number;
    page?: number;
    searchTerm?: string;
    role?: string;
    status?: string;
    isVerified?: boolean;
  }): Promise<{
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
    };
    data: User[];
  }> {
    const { limit = 10, page = 1, searchTerm, role, status, isVerified } = filters;
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const safePage = Math.max(page, 1);
    const skip = (safePage - 1) * safeLimit;

    const where: Record<string, unknown> = {};

    if (searchTerm) {
      where["OR"] = [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { username: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
        { phone: { contains: searchTerm, mode: "insensitive" } },
      ];
    }
    if (role) where["role"] = role;
    if (status) where["status"] = status;
    if (typeof isVerified === "boolean") where["isVerified"] = isVerified;

    const [docs, total] = await Promise.all([
      prisma.user.findMany({ where: where as any, skip, take: safeLimit, orderBy: { createdAt: "desc" } }),
      prisma.user.count({ where: where as any }),
    ]);

    const totalPages = Math.ceil(total / safeLimit);

    return {
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
      data: docs.map(toDomain),
    };
  }
}
