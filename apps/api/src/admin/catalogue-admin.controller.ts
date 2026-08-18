import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '../../generated/prisma';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  AdminListQueryDto,
  CreateAddonDto,
  CreateCategoryDto,
  CreateCustomFieldDto,
  CreatePricingOptionDto,
  CreateServiceDto,
  CreateVariantDto,
  ManagePincodeDto,
  ServiceabilityDto,
  UpdateAddonDto,
  UpdateCategoryDto,
  UpdateCustomFieldDto,
  UpdatePincodeDto,
  UpdatePricingOptionDto,
  UpdateServiceDto,
  UpdateVariantDto,
} from './admin.dto';
import { CatalogueAdminService } from './catalogue-admin.service';

@ApiTags('Admin catalogue')
@ApiBearerAuth()
@Roles(SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER)
@Permissions('catalogue.read')
@Controller('admin')
export class CatalogueAdminController {
  constructor(private readonly catalogue: CatalogueAdminService) {}

  @Get('categories')
  categories(@Query() query: AdminListQueryDto) {
    return this.catalogue.categories(query);
  }

  @Post('categories')
  @Permissions('catalogue.write')
  createCategory(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateCategoryDto) {
    return this.catalogue.createCategory(principal.subject, dto);
  }

  @Get('categories/:id')
  category(@Param('id') id: string) {
    return this.catalogue.category(id);
  }

  @Patch('categories/:id')
  @Permissions('catalogue.write')
  updateCategory(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.catalogue.updateCategory(principal.subject, id, dto);
  }

  @Delete('categories/:id')
  @Permissions('catalogue.write')
  deleteCategory(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.catalogue.deleteCategory(principal.subject, id);
  }

  @Get('services')
  services(@Query() query: AdminListQueryDto) {
    return this.catalogue.services(query, query.categoryId);
  }

  @Get('services/:id')
  service(@Param('id') id: string) {
    return this.catalogue.service(id);
  }

  @Post('services')
  @Permissions('catalogue.write')
  createService(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateServiceDto) {
    return this.catalogue.createService(principal.subject, dto);
  }

  @Patch('services/:id')
  @Permissions('catalogue.write')
  updateService(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.catalogue.updateService(principal.subject, id, dto);
  }

  @Delete('services/:id')
  @Permissions('catalogue.write')
  deleteService(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.catalogue.deleteService(principal.subject, id);
  }

  @Get('catalogue/pricing-options')
  pricingOptions(@Query() query: AdminListQueryDto) {
    return this.catalogue.pricingOptions(query);
  }

  @Get('catalogue/pricing-options/:id')
  pricingOption(@Param('id') id: string) {
    return this.catalogue.pricingOption(id);
  }

  @Post('catalogue/pricing-options')
  @Permissions('catalogue.write')
  createPricingOption(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreatePricingOptionDto) {
    return this.catalogue.createPricingOption(principal.subject, dto);
  }

  @Patch('catalogue/pricing-options/:id')
  @Permissions('catalogue.write')
  updatePricingOption(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdatePricingOptionDto,
  ) {
    return this.catalogue.updatePricingOption(principal.subject, id, dto);
  }

  @Get('serviceability/cities')
  @Permissions('locations.read')
  cities(@Query() query: AdminListQueryDto) {
    return this.catalogue.cities(query);
  }

  @Get('serviceability/pincodes')
  @Permissions('locations.read')
  pincodes(@Query() query: AdminListQueryDto) {
    return this.catalogue.pincodes(query);
  }

  @Post('serviceability/pincodes')
  @Permissions('locations.write')
  createPincode(@CurrentUser() principal: AuthPrincipal, @Body() dto: ManagePincodeDto) {
    return this.catalogue.createPincode(principal.subject, dto);
  }

  @Patch('serviceability/pincodes/:id')
  @Permissions('locations.write')
  updatePincode(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdatePincodeDto,
  ) {
    return this.catalogue.updatePincode(principal.subject, id, dto);
  }

  @Post('services/:serviceId/variants')
  @Permissions('catalogue.write')
  createVariant(
    @CurrentUser() principal: AuthPrincipal,
    @Param('serviceId') serviceId: string,
    @Body() dto: CreateVariantDto,
  ) {
    return this.catalogue.createVariant(principal.subject, serviceId, dto);
  }

  @Patch('variants/:id')
  @Permissions('catalogue.write')
  updateVariant(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateVariantDto,
  ) {
    return this.catalogue.updateVariant(principal.subject, id, dto);
  }

  @Delete('variants/:id')
  @Permissions('catalogue.write')
  deleteVariant(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.catalogue.deleteVariant(principal.subject, id);
  }

  @Post('services/:serviceId/addons')
  @Permissions('catalogue.write')
  createAddon(
    @CurrentUser() principal: AuthPrincipal,
    @Param('serviceId') serviceId: string,
    @Body() dto: CreateAddonDto,
  ) {
    return this.catalogue.createAddon(principal.subject, serviceId, dto);
  }

  @Patch('addons/:id')
  @Permissions('catalogue.write')
  updateAddon(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateAddonDto,
  ) {
    return this.catalogue.updateAddon(principal.subject, id, dto);
  }

  @Delete('addons/:id')
  @Permissions('catalogue.write')
  deleteAddon(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.catalogue.deleteAddon(principal.subject, id);
  }

  @Post('services/:serviceId/custom-fields')
  @Permissions('catalogue.write')
  createCustomField(
    @CurrentUser() principal: AuthPrincipal,
    @Param('serviceId') serviceId: string,
    @Body() dto: CreateCustomFieldDto,
  ) {
    return this.catalogue.createCustomField(principal.subject, serviceId, dto);
  }

  @Patch('custom-fields/:id')
  @Permissions('catalogue.write')
  updateCustomField(
    @CurrentUser() principal: AuthPrincipal,
    @Param('id') id: string,
    @Body() dto: UpdateCustomFieldDto,
  ) {
    return this.catalogue.updateCustomField(principal.subject, id, dto);
  }

  @Delete('custom-fields/:id')
  @Permissions('catalogue.write')
  deleteCustomField(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.catalogue.deleteCustomField(principal.subject, id);
  }

  @Put('serviceability/categories/:categoryId/pincodes/:pincode')
  @Permissions('locations.write')
  categoryServiceability(
    @CurrentUser() principal: AuthPrincipal,
    @Param('categoryId') categoryId: string,
    @Param('pincode') pincode: string,
    @Body() dto: ServiceabilityDto,
  ) {
    return this.catalogue.setCategoryServiceability(principal.subject, categoryId, pincode, dto);
  }

  @Put('serviceability/services/:serviceId/pincodes/:pincode')
  @Permissions('locations.write')
  serviceServiceability(
    @CurrentUser() principal: AuthPrincipal,
    @Param('serviceId') serviceId: string,
    @Param('pincode') pincode: string,
    @Body() dto: ServiceabilityDto,
  ) {
    return this.catalogue.setServiceServiceability(principal.subject, serviceId, pincode, dto);
  }
}
