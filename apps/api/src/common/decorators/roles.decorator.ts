import { SetMetadata } from '@nestjs/common';
import { SystemRole } from '../../../generated/prisma';

export const ROLES_KEY = 'whyx:roles';
export const Roles = (...roles: SystemRole[]) => SetMetadata(ROLES_KEY, roles);
