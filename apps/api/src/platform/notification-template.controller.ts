import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { CreateNotificationTemplateDto, UpdateNotificationTemplateDto } from './notification-template.dto';
import { NotificationTemplateService } from './notification-template.service';

@ApiTags('Admin notification templates')
@ApiBearerAuth()
@Controller('admin/notification-templates')
export class NotificationTemplateController {
  constructor(private readonly templates: NotificationTemplateService) {}

  @Get()
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
  @Permissions('notifications.manage')
  list() {
    return this.templates.list();
  }

  @Post()
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN)
  @Permissions('notifications.manage')
  create(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateNotificationTemplateDto) {
    return this.templates.create(principal.subject, dto);
  }

  @Patch(':id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN)
  @Permissions('notifications.manage')
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateNotificationTemplateDto,
  ) {
    return this.templates.update(principal.subject, id, dto);
  }

  @Delete(':id')
  @Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN)
  @Permissions('notifications.manage')
  deactivate(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.templates.deactivate(principal.subject, id);
  }
}
