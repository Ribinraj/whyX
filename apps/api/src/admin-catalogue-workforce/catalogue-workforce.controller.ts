import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  CreateCustomFieldOptionDto,
  CreateSkillDto,
  ManageServiceAddonDto,
  ManageServiceVariantDto,
  UpdateCustomFieldOptionDto,
  UpdateEmployeeMappingsDto,
  UpdateEmployeeProfileDto,
  UpdatePincodeMappingsDto,
  UpdateServiceProfileDto,
  UpdateServiceAddonDto,
  UpdateServiceVariantDto,
  UpdateSkillDto,
} from './catalogue-workforce.dto';
import { CatalogueWorkforceService } from './catalogue-workforce.service';

@ApiTags('Admin catalogue and workforce detail')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
@Controller('admin/catalogue-workforce')
export class CatalogueWorkforceController {
  constructor(private readonly service: CatalogueWorkforceService) {}

  @Get('services/:id')
  @Permissions('catalogue.read')
  serviceDetail(@Param('id') id: string) {
    return this.service.serviceDetail(id);
  }

  @Patch('services/:id')
  @Permissions('catalogue.write')
  updateService(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateServiceProfileDto) {
    return this.service.updateService(principal.subject, id, dto);
  }

  @Post('services/:serviceId/variants')
  createVariant(@CurrentUser() principal: AuthPrincipal, @Param('serviceId') serviceId: string, @Body() dto: ManageServiceVariantDto) {
    return this.service.createVariant(principal.subject, serviceId, dto);
  }

  @Patch('variants/:id')
  updateVariant(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateServiceVariantDto) {
    return this.service.updateVariant(principal.subject, id, dto);
  }

  @Delete('variants/:id')
  archiveVariant(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.service.archiveVariant(principal.subject, id);
  }

  @Post('services/:serviceId/addons')
  createAddon(@CurrentUser() principal: AuthPrincipal, @Param('serviceId') serviceId: string, @Body() dto: ManageServiceAddonDto) {
    return this.service.createAddon(principal.subject, serviceId, dto);
  }

  @Patch('addons/:id')
  updateAddon(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateServiceAddonDto) {
    return this.service.updateAddon(principal.subject, id, dto);
  }

  @Delete('addons/:id')
  archiveAddon(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.service.archiveAddon(principal.subject, id);
  }

  @Post('custom-fields/:fieldId/options')
  @Permissions('catalogue.write')
  createCustomFieldOption(
    @CurrentUser() principal: AuthPrincipal,
    @Param('fieldId') fieldId: string,
    @Body() dto: CreateCustomFieldOptionDto,
  ) {
    return this.service.createCustomFieldOption(principal.subject, fieldId, dto);
  }

  @Patch('custom-field-options/:id')
  @Permissions('catalogue.write')
  updateCustomFieldOption(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateCustomFieldOptionDto,
  ) {
    return this.service.updateCustomFieldOption(principal.subject, id, dto);
  }

  @Delete('custom-field-options/:id')
  @Permissions('catalogue.write')
  archiveCustomFieldOption(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.service.archiveCustomFieldOption(principal.subject, id);
  }

  @Get('pincodes/:id')
  @Permissions('locations.read')
  pincodeDetail(@Param('id') id: string) {
    return this.service.pincodeDetail(id);
  }

  @Put('pincodes/:id/mappings')
  @Permissions('locations.write')
  updatePincodeMappings(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdatePincodeMappingsDto,
  ) {
    return this.service.updatePincodeMappings(principal.subject, id, dto);
  }

  @Get('skills')
  @Permissions('workforce.read')
  skills() {
    return this.service.skills();
  }

  @Post('skills')
  @Permissions('workforce.write')
  createSkill(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateSkillDto) {
    return this.service.createSkill(principal.subject, dto);
  }

  @Patch('skills/:id')
  @Permissions('workforce.write')
  updateSkill(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateSkillDto) {
    return this.service.updateSkill(principal.subject, id, dto);
  }

  @Delete('skills/:id')
  @Permissions('workforce.write')
  archiveSkill(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.service.archiveSkill(principal.subject, id);
  }

  @Get('employees/:id')
  @Permissions('workforce.read')
  employeeDetail(@Param('id') id: string) {
    return this.service.employeeDetail(id);
  }

  @Patch('employees/:id')
  @Permissions('workforce.write')
  updateEmployee(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeProfileDto,
  ) {
    return this.service.updateEmployee(principal.subject, id, dto);
  }

  @Put('employees/:id/mappings')
  @Permissions('workforce.write')
  updateEmployeeMappings(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeMappingsDto,
  ) {
    return this.service.updateEmployeeMappings(principal.subject, id, dto);
  }
}
