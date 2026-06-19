import prisma from "../../../../../lib/prisma";
import {
  toEmailHistoryCreateData,
  toLoginHistoryCreateData,
} from "../mappers/history.mapper";
import {
  IEmailHistoryRepository,
  IEmailHistoryRecord,
} from "../../../domain/interfaces/email-history.repository.interface";
import {
  ILoginHistoryRepository,
  ILoginHistoryRecord,
} from "../../../domain/interfaces/login-history.repository.interface";
import { EmailStatus, EmailType } from "../../../domain/interfaces/auth.interface";

export class PrismaEmailHistoryRepository implements IEmailHistoryRepository {
  async create(record: IEmailHistoryRecord): Promise<void> {
    try {
      await prisma.emailHistory.create({ data: toEmailHistoryCreateData(record) });
    } catch (error) {
      console.error("Failed to log email history:", error);
    }
  }

  async updateStatus(
    authId: string,
    emailType: EmailType,
    status: EmailStatus,
    errorMsg?: string,
  ): Promise<void> {
    try {
      await prisma.emailHistory.updateMany({
        where: {
          authId,
          emailType: emailType as unknown as any,
          emailStatus: EmailStatus.PENDING as unknown as any,
        },
        data: {
          emailStatus: status as unknown as any,
          ...(errorMsg ? { errorMessage: errorMsg } : {}),
        },
      });
    } catch (error) {
      console.error("Failed to update email history status:", error);
    }
  }
}

export class PrismaLoginHistoryRepository implements ILoginHistoryRepository {
  async create(record: ILoginHistoryRecord): Promise<void> {
    try {
      await prisma.loginHistory.create({ data: toLoginHistoryCreateData(record) });
    } catch (error) {
      console.error("Failed to log login history:", error);
    }
  }
}
