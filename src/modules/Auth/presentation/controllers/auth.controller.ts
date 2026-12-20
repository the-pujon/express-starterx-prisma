import { Request, Response } from "express";
import httpStatus from "http-status";
import catchAsync from "../../../../core/http/catchAsync";
import sendResponse from "../../../../core/http/sendResponse";
import { RegistrationService } from "../../application/services/registration.service";
import { AuthenticationService } from "../../application/services/authentication.service";
import { EmailVerificationService } from "../../application/services/email-verification.service";
import { PasswordResetService } from "../../application/services/password-reset.service";
import { AUTH_CONFIG } from "../../domain/config/auth.config";
import { parseExpiryToSeconds } from "../../application/utils/auth.utils";

export class AuthController {
  constructor(
    private readonly registrationService: RegistrationService,
    private readonly authenticationService: AuthenticationService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  private extractMeta(req: Request) {
    return {
      ip: req.ip || "unknown",
      userAgent: req.headers["user-agent"] || "unknown",
      device:
        (Array.isArray(req.headers["x-device"])
          ? req.headers["x-device"][0]
          : req.headers["x-device"]) ||
        (Array.isArray(req.headers["x-device-id"])
          ? req.headers["x-device-id"][0]
          : req.headers["x-device-id"]) ||
        (Array.isArray(req.headers["sec-ch-ua-platform"])
          ? req.headers["sec-ch-ua-platform"][0]
          : req.headers["sec-ch-ua-platform"]),
    };
  }

  private refreshCookieOptions() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
    };
  }

  private setRefreshCookie(res: Response, refreshToken: string) {
    const maxAge =
      parseExpiryToSeconds(AUTH_CONFIG.TOKEN_EXPIRY.REFRESH) * 1000;
    res.cookie("refreshToken", refreshToken, {
      ...this.refreshCookieOptions(),
      maxAge,
    });
  }

  // ==========================================
  // Registration
  // ==========================================

  signup = catchAsync(async (req: Request, res: Response) => {
    const meta = this.extractMeta(req);
    const result = await this.registrationService.signup(req.body, meta);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "User registered successfully. Please verify your email.",
      data: { newUser: result.user.toDTO() },
    });
  });

  // ==========================================
  // Authentication
  // ==========================================

  login = catchAsync(async (req: Request, res: Response) => {
    const meta = this.extractMeta(req);
    const result = await this.authenticationService.login(req.body, meta);

    this.setRefreshCookie(res, result.refreshToken);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Login successful",
      data: {
        accessToken: result.accessToken,
        user: result.user,
        expiresIn: result.expiresIn,
      },
    });
  });

  logout = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    const refreshToken = req.cookies?.refreshToken;
    const meta = this.extractMeta(req);

    if (userId) {
      await this.authenticationService.logout(refreshToken, userId, meta);
    }

    res.clearCookie("refreshToken", this.refreshCookieOptions());

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Logged out successfully",
      data: {},
    });
  });

  logoutAll = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;

    if (userId) {
      await this.authenticationService.logoutAllDevices(userId);
    }

    res.clearCookie("refreshToken", this.refreshCookieOptions());

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Logged out from all devices successfully",
      data: {},
    });
  });

  // ==========================================
  // Token Refresh
  // ==========================================

  refreshAccessToken = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken;
    const meta = this.extractMeta(req);

    const result = await this.authenticationService.refreshToken(
      refreshToken,
      meta,
    );

    this.setRefreshCookie(res, result.refreshToken);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Access token refreshed successfully",
      data: {
        accessToken: result.accessToken,
        expiresIn: result.expiresIn,
      },
    });
  });

  // ==========================================
  // Email Verification
  // ==========================================

  verifyEmail = catchAsync(async (req: Request, res: Response) => {
    const { email, code } = req.query as { email: string; code: string };
    const meta = this.extractMeta(req);

    const result = await this.registrationService.verifyEmail(
      email,
      code,
      meta,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Email verified successfully",
      data: { user: result.user.toDTO() },
    });
  });

  resendVerification = catchAsync(async (req: Request, res: Response) => {
    const { email } = req.body;
    const meta = this.extractMeta(req);

    await this.emailVerificationService.resendCode(email, meta);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Verification email resent successfully",
      data: {},
    });
  });

  // ==========================================
  // Password Reset
  // ==========================================

  initiatePasswordReset = catchAsync(async (req: Request, res: Response) => {
    const { email } = req.body;
    const meta = this.extractMeta(req);

    await this.passwordResetService.forgotPassword(email, meta);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "If that email exists, a password reset link has been sent.",
      data: {},
    });
  });

  resetPassword = catchAsync(async (req: Request, res: Response) => {
    const { token, newPassword, email } = req.body;

    await this.passwordResetService.resetPassword(email, token, newPassword);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Password reset successfully",
      data: {},
    });
  });
}
