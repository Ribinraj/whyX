import { ActorType, SystemRole } from '../../../generated/prisma';

export interface AuthPrincipal {
  subject: string;
  actorType: ActorType;
  mobile: string;
  roles: SystemRole[];
  permissions?: string[];
}
