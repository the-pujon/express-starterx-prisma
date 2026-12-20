import prisma from "../../../../../core/database/prisma";
import { UserProfile } from "../../../domain/entities/user-profile.model";
import { IUserProfileRepository } from "../../../domain/ports/user-profile.repository.interface";
import { UserProfile as PrismaUserProfile } from "@prisma/client";

function toDomain(doc: PrismaUserProfile): UserProfile {
  return UserProfile.reconstitute({
    id: doc.id,
    authId: doc.authId,
    firstName: doc.firstName ?? null,
    lastName: doc.lastName ?? null,
    bio: doc.bio ?? null,
    avatarUrl: doc.avatarUrl ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  });
}

export class PrismaUserProfileRepository implements IUserProfileRepository {
  async findByAuthId(authId: string): Promise<UserProfile | null> {
    const doc = await prisma.userProfile.findUnique({ where: { authId } });
    return doc ? toDomain(doc) : null;
  }

  async save(profile: UserProfile): Promise<UserProfile> {
    const data = {
      firstName: profile.firstName ?? null,
      lastName: profile.lastName ?? null,
      bio: profile.bio ?? null,
      avatarUrl: profile.avatarUrl ?? null,
    };

    const doc = await prisma.userProfile.upsert({
      where: { authId: profile.authId },
      create: { authId: profile.authId, ...data },
      update: data,
    });

    return toDomain(doc);
  }

  async deleteByAuthId(authId: string): Promise<void> {
    await prisma.userProfile.deleteMany({ where: { authId } });
  }
}
