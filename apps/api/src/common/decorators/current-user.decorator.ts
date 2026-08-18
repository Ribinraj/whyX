import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { AuthPrincipal } from '../types/auth-principal';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthPrincipal | undefined => {
    return (context.switchToHttp().getRequest<Request>() as Request & { user: AuthPrincipal }).user;
  },
);
