import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Role } from '../enums';

/** Metadata key for required roles. */
export const ROLES_KEY = 'roles';
/** Decorator to declare the roles allowed to access a route. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Metadata key marking a route as public (skips JWT auth). */
export const IS_PUBLIC_KEY = 'isPublic';
/** Marks a route as public - no authentication required. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export interface AuthUser {
  sub: string;
  email: string;
  role: Role;
  organizationId: string | null;
}

/** Injects the authenticated user (from JWT) into a controller parameter. */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext): AuthUser | AuthUser[keyof AuthUser] => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as AuthUser;
    return data ? user?.[data] : user;
  },
);
