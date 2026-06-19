import prisma from "../../../../lib/prisma";
import {
  ActivityLog,
  ActionType,
  EventType,
} from "../../domain/models/activity-log.model";
import {
  IActivityLogRepository,
  IActivityLogCreateInput,
} from "../../domain/interfaces/activity-log.repository.interface";

export class PrismaActivityLogRepository implements IActivityLogRepository {
  async create(log: ActivityLog | IActivityLogCreateInput): Promise<void> {
    try {
      if (log instanceof ActivityLog) {
        await prisma.activityLog.create({
          data: {
            tableName: log.tableName,
            recordId: log.recordId,
            action: log.action as unknown as any,
            actionedBy: log.actionedBy ?? null,
            ipAddress: log.ipAddress ?? null,
            userAgent: log.userAgent ?? null,
            device: log.device ?? null,
            eventType: log.eventType as unknown as any,
            details: log.details as unknown as any,
          },
        });
      } else {
        await prisma.activityLog.create({
          data: {
            tableName: log.tableName,
            recordId: log.recordId,
            action: log.action as unknown as any,
            actionedBy: log.actionedBy ?? null,
            ipAddress: log.ipAddress ?? null,
            userAgent: log.userAgent ?? null,
            device: log.device ?? null,
            eventType: log.eventType as unknown as any,
            details: log.details as unknown as any,
          },
        });
      }
    } catch (error) {
      console.error("Failed to persist activity log:", error);
    }
  }
}
