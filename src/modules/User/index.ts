// Public API for the User module.
// Other modules should only import from this entry point.

export { UserRoutes } from "./presentation/routes/user.route";
export { UserProfile } from "./domain/entities/user-profile.model";
export type { IUserProfileRepository } from "./domain/ports/user-profile.repository.interface";
export { UserProfileService } from "./application/services/user-profile.service";
export { UserManagementService } from "./application/services/user-management.service";
