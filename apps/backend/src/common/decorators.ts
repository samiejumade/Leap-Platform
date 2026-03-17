import { SetMetadata }                       from '@nestjs/common';
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole }                          from '../users/entities/user.entity';

/** Mark a route as public (no JWT required) */
export const Public = () => SetMetadata('isPublic', true);

/** Restrict a route to specific roles */
export const Roles = (...roles: UserRole[]) => SetMetadata('roles', roles);

/** Extract the authenticated user from the request */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
