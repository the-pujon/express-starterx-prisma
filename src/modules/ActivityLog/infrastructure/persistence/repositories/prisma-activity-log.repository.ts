import prisma from "../../../../../core/database/prisma";
import { ActivityLog } from "../../../domain/entities/activity-log.model";
import {
  IActivityLogRepository,
  IActivityLogCreateInput,
} from "../../../domain/ports/activity-log.repository.interface";

export class PrismaActivityLogRepository implements IActivityLogRepository {
  async create(log: ActivityLog | IActivityLogCreateInput): Promise<void> {
    try {
      await prisma.activityLog.create({
        data: {
          tableName: log.tableName,
          recordId: log.recordId,
          action: log.action as any,
          actionedBy: log.actionedBy ?? null,
          ipAddress: log.ipAddress ?? null,
          userAgent: log.userAgent ?? null,
          device: log.device ?? null,
          eventType: log.eventType as any,
          details: log.details as any,
        },
      });
    } catch (error) {
      console.error("Failed to persist activity log:", error);
    }
  }
}
