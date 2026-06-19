import { IEmailHistoryRecord } from "../../../domain/interfaces/email-history.repository.interface";
import { ILoginHistoryRecord } from "../../../domain/interfaces/login-history.repository.interface";

export function toEmailHistoryCreateData(record: IEmailHistoryRecord) {
  return {
    authId: record.authId,
    emailTo: record.emailTo,
    emailType: record.emailType as unknown as any,
    subject: record.subject,
    messageId: record.messageId,
    emailStatus: record.emailStatus as unknown as any,
    retryCount: record.retryCount ?? 0,
    ipAddress: record.ipAddress ?? null,
    userAgent: record.userAgent ?? null,
    errorMessage: record.errorMessage ?? null,
    sentAt: record.sentAt ?? new Date(),
  };
}

export function toLoginHistoryCreateData(record: ILoginHistoryRecord) {
  return {
    authId: record.authId,
    ipAddress: record.ipAddress,
    userAgent: record.userAgent,
    deviceId: record.deviceId ?? null,
    geoCountry: record.geoCountry ?? null,
    geoCity: record.geoCity ?? null,
    action: record.action as unknown as any,
    success: record.success,
    failureReason: record.failureReason ?? null,
    attemptNumber: record.attemptNumber,
    isSuspicious: record.isSuspicious,
  };
}
