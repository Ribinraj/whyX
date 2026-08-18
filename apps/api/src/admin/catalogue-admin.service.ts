import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PricingType, Prisma } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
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
import { AuditService } from './audit.service';

@Injectable()
export class CatalogueAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async categories(query: AdminListQueryDto) {
    const where: Prisma.CategoryWhereInput = {
      deletedAt: null,
      ...(query.active === undefined ? {} : { active: query.active }),
      ...(query.search
        ? { OR: [{ name: { contains: query.search } }, { code: { contains: query.search } }, { slug: { contains: query.search } }] }
        : {}),
    };
    return this.paginate(
      this.prisma.category.count({ where }),
      this.prisma.category.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.categoryOrder(query),
        include: { _count: { select: { services: true, serviceability: true } } },
      }),
      query,
    );
  }

  async createCategory(actorId: string, dto: CreateCategoryDto) {
    const category = await this.prisma.category.create({ data: dto });
    await this.audit.record({ userId: actorId, action: 'CATEGORY_CREATED', entityType: 'Category', entityId: category.id, newValue: category });
    return category;
  }

  async category(id: string) {
    const category = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
      include: {
        services: { where: { deletedAt: null }, orderBy: { name: 'asc' } },
        serviceability: { include: { pincode: { include: { city: true } } } },
      },
    });
    if (!category) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found.' });
    return category;
  }

  async updateCategory(actorId: string, id: string, dto: UpdateCategoryDto) {
    const previous = await this.prisma.category.findUnique({ where: { id } });
    if (!previous || previous.deletedAt) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found.' });
    const updated = await this.prisma.category.update({ where: { id }, data: dto });
    await this.audit.record({ userId: actorId, action: 'CATEGORY_UPDATED', entityType: 'Category', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async deleteCategory(actorId: string, id: string) {
    const previous = await this.prisma.category.findUnique({ where: { id } });
    if (!previous || previous.deletedAt) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found.' });
    const updated = await this.prisma.category.update({ where: { id }, data: { active: false, deletedAt: new Date() } });
    await this.audit.record({ userId: actorId, action: 'CATEGORY_ARCHIVED', entityType: 'Category', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async services(query: AdminListQueryDto, categoryId?: string) {
    const where: Prisma.ServiceWhereInput = {
      deletedAt: null,
      ...(categoryId ? { categoryId } : {}),
      ...(query.pricingType ? { pricingType: query.pricingType } : {}),
      ...(query.active === undefined ? {} : { active: query.active }),
      ...(query.search
        ? { OR: [{ name: { contains: query.search } }, { code: { contains: query.search } }, { slug: { contains: query.search } }] }
        : {}),
    };
    return this.paginate(
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.serviceOrder(query),
        include: { category: true, variants: true, addOns: true, customFields: { include: { options: true } } },
      }),
      query,
    );
  }

  async service(id: string) {
    const service = await this.prisma.service.findFirst({
      where: { id, deletedAt: null },
      include: { category: true, variants: true, addOns: true, customFields: { include: { options: true } }, serviceability: { include: { pincode: true } } },
    });
    if (!service) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'Service not found.' });
    return service;
  }

  async createService(actorId: string, dto: CreateServiceDto) {
    this.validateServicePricing(dto.pricingType, dto.basePricePaise);
    const service = await this.prisma.service.create({
      data: {
        ...dto,
        inclusions: dto.inclusions ?? [],
        exclusions: dto.exclusions ?? [],
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_CREATED', entityType: 'Service', entityId: service.id, newValue: service });
    return service;
  }

  async updateService(actorId: string, id: string, dto: UpdateServiceDto) {
    const previous = await this.prisma.service.findFirst({ where: { id, deletedAt: null } });
    if (!previous) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'Service not found.' });
    const pricingType = dto.pricingType ?? previous.pricingType;
    const basePricePaise = dto.basePricePaise === undefined ? previous.basePricePaise : dto.basePricePaise;
    this.validateServicePricing(pricingType, basePricePaise);
    const updated = await this.prisma.service.update({
      where: { id },
      data: {
        ...dto,
        inclusions: dto.inclusions,
        exclusions: dto.exclusions,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_UPDATED', entityType: 'Service', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async deleteService(actorId: string, id: string) {
    const previous = await this.prisma.service.findFirst({ where: { id, deletedAt: null } });
    if (!previous) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'Service not found.' });
    const updated = await this.prisma.service.update({ where: { id }, data: { active: false, deletedAt: new Date() } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ARCHIVED', entityType: 'Service', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async pricingOptions(query: AdminListQueryDto) {
    const common = {
      ...(query.active === undefined ? {} : { active: query.active }),
      ...(query.serviceId ? { serviceId: query.serviceId } : {}),
    };
    const search = query.search
      ? {
          OR: [
            { name: { contains: query.search } },
            { service: { name: { contains: query.search } } },
          ],
        }
      : {};
    const [variants, addOns] = await Promise.all([
      query.optionType === 'ADD_ON'
        ? Promise.resolve([])
        : this.prisma.serviceVariant.findMany({
            where: { ...common, ...search },
            include: { service: { select: { id: true, name: true, code: true } } },
          }),
      query.optionType === 'VARIANT'
        ? Promise.resolve([])
        : this.prisma.serviceAddon.findMany({
            where: { ...common, ...search },
            include: { service: { select: { id: true, name: true, code: true } } },
          }),
    ]);
    const direction = query.sortDirection === 'asc' ? 1 : -1;
    const sortKey = query.sortBy && ['name', 'pricePaise', 'active', 'updatedAt'].includes(query.sortBy)
      ? query.sortBy
      : 'updatedAt';
    const data = [
      ...variants.map((row) => ({ ...row, type: 'VARIANT' as const })),
      ...addOns.map((row) => ({ ...row, type: 'ADD_ON' as const })),
    ].sort((left, right) => {
      const a = left[sortKey as keyof typeof left];
      const b = right[sortKey as keyof typeof right];
      if (a === b) return left.id.localeCompare(right.id);
      return (String(a ?? '').localeCompare(String(b ?? ''), 'en', { numeric: true }) || 0) * direction;
    });
    const total = data.length;
    const start = (query.page - 1) * query.pageSize;
    return {
      data: data.slice(start, start + query.pageSize),
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  async pricingOption(id: string) {
    const variant = await this.prisma.serviceVariant.findUnique({
      where: { id },
      include: { service: { select: { id: true, name: true, code: true } } },
    });
    if (variant) return { ...variant, type: 'VARIANT' as const };
    const addOn = await this.prisma.serviceAddon.findUnique({
      where: { id },
      include: { service: { select: { id: true, name: true, code: true } } },
    });
    if (addOn) return { ...addOn, type: 'ADD_ON' as const };
    throw new NotFoundException({
      code: 'PRICING_OPTION_NOT_FOUND',
      message: 'Pricing option not found.',
    });
  }

  async createPricingOption(actorId: string, dto: CreatePricingOptionDto) {
    await this.service(dto.serviceId);
    if (dto.type === 'VARIANT') {
      if (!dto.code) {
        throw new BadRequestException({ code: 'VARIANT_CODE_REQUIRED', message: 'A variant code is required.' });
      }
      const created = await this.prisma.serviceVariant.create({
        data: {
          serviceId: dto.serviceId,
          name: dto.name,
          code: dto.code,
          pricePaise: dto.pricePaise,
          estimatedDurationMinutes: Math.max(1, dto.estimatedDurationMinutes ?? 60),
          active: dto.active ?? true,
        },
      });
      await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_CREATED', entityType: 'ServiceVariant', entityId: created.id, newValue: created });
      return { ...created, type: 'VARIANT' as const };
    }
    const created = await this.prisma.serviceAddon.create({
      data: {
        serviceId: dto.serviceId,
        name: dto.name,
        pricePaise: dto.pricePaise,
        taxRateBps: dto.taxRateBps ?? 1800,
        estimatedAdditionalDurationMinutes: dto.estimatedDurationMinutes ?? 0,
        maximumQuantity: dto.maximumQuantity,
        active: dto.active ?? true,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_CREATED', entityType: 'ServiceAddon', entityId: created.id, newValue: created });
    return { ...created, type: 'ADD_ON' as const };
  }

  async updatePricingOption(actorId: string, id: string, dto: UpdatePricingOptionDto) {
    const variant = await this.prisma.serviceVariant.findUnique({ where: { id } });
    if (variant) {
      if (dto.type && dto.type !== 'VARIANT') {
        throw new BadRequestException({ code: 'PRICING_TYPE_IMMUTABLE', message: 'A variant cannot be converted into an add-on.' });
      }
      const updated = await this.prisma.serviceVariant.update({
        where: { id },
        data: {
          serviceId: dto.serviceId,
          name: dto.name,
          code: dto.code,
          pricePaise: dto.pricePaise,
          estimatedDurationMinutes:
            dto.estimatedDurationMinutes === undefined ? undefined : Math.max(1, dto.estimatedDurationMinutes),
          active: dto.active,
        },
      });
      await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_UPDATED', entityType: 'ServiceVariant', entityId: id, previousValue: variant, newValue: updated });
      return { ...updated, type: 'VARIANT' as const };
    }
    const addOn = await this.prisma.serviceAddon.findUnique({ where: { id } });
    if (!addOn) throw new NotFoundException({ code: 'PRICING_OPTION_NOT_FOUND', message: 'Pricing option not found.' });
    if (dto.type && dto.type !== 'ADD_ON') {
      throw new BadRequestException({ code: 'PRICING_TYPE_IMMUTABLE', message: 'An add-on cannot be converted into a variant.' });
    }
    const updated = await this.prisma.serviceAddon.update({
      where: { id },
      data: {
        serviceId: dto.serviceId,
        name: dto.name,
        pricePaise: dto.pricePaise,
        taxRateBps: dto.taxRateBps,
        estimatedAdditionalDurationMinutes: dto.estimatedDurationMinutes,
        maximumQuantity: dto.maximumQuantity,
        active: dto.active,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_UPDATED', entityType: 'ServiceAddon', entityId: id, previousValue: addOn, newValue: updated });
    return { ...updated, type: 'ADD_ON' as const };
  }

  async cities(query: AdminListQueryDto) {
    const where: Prisma.CityWhereInput = {
      ...(query.active === undefined ? {} : { active: query.active }),
      ...(query.search ? { name: { contains: query.search } } : {}),
    };
    return this.paginate(
      this.prisma.city.count({ where }),
      this.prisma.city.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { name: query.sortDirection },
        include: { state: { select: { name: true, code: true } } },
      }),
      query,
    );
  }

  async pincodes(query: AdminListQueryDto) {
    const where: Prisma.PincodeWhereInput = {
      ...(query.active === undefined ? {} : { active: query.active }),
      ...(query.search
        ? { OR: [{ code: { contains: query.search } }, { locality: { contains: query.search } }, { city: { name: { contains: query.search } } }] }
        : {}),
    };
    const [totalCategoryCount, totalServiceCount] = await Promise.all([
      this.prisma.category.count({ where: { active: true, deletedAt: null } }),
      this.prisma.service.count({ where: { active: true, deletedAt: null } }),
    ]);
    const result = await this.paginate(
      this.prisma.pincode.count({ where }),
      this.prisma.pincode.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: query.sortBy === 'updatedAt' ? { updatedAt: query.sortDirection } : { code: query.sortDirection },
        include: {
          city: { include: { state: true } },
          categories: { where: { active: true, category: { active: true, deletedAt: null } }, include: { category: { select: { id: true, name: true } } } },
          services: { where: { active: true, service: { active: true, deletedAt: null } }, include: { service: { select: { id: true, name: true } } } },
        },
      }),
      query,
    );
    return {
      ...result,
      data: result.data.map((row) => ({
        ...row,
        activeCategoryCount: row.categories.length,
        activeServiceCount: row.services.length,
        totalCategoryCount,
        totalServiceCount,
      })),
    };
  }

  async createPincode(actorId: string, dto: ManagePincodeDto) {
    const mappings = await this.validatePincodeMappings(dto.cityId, dto.categoryIds ?? [], dto.serviceIds ?? []);
    const created = await this.prisma.pincode.create({
      data: {
        code: dto.code,
        cityId: dto.cityId,
        locality: dto.locality,
        active: dto.active ?? true,
        categories: mappings.categoryIds.length
          ? { create: mappings.categoryIds.map((categoryId) => ({ categoryId, active: true })) }
          : undefined,
        services: mappings.serviceIds.length
          ? { create: mappings.serviceIds.map((serviceId) => ({ serviceId, active: true })) }
          : undefined,
      },
      include: { city: true, categories: true, services: true },
    });
    await this.audit.record({ userId: actorId, action: 'PINCODE_CREATED', entityType: 'Pincode', entityId: created.id, newValue: created });
    return created;
  }

  async updatePincode(actorId: string, id: string, dto: UpdatePincodeDto) {
    const previous = await this.prisma.pincode.findUnique({
      where: { id },
      include: { categories: true, services: true },
    });
    if (!previous) throw new NotFoundException({ code: 'PINCODE_NOT_FOUND', message: 'Pincode not found.' });
    const cityId = dto.cityId ?? previous.cityId;
    const categoryIds = dto.categoryIds ?? previous.categories.filter((row) => row.active).map((row) => row.categoryId);
    const serviceIds = dto.serviceIds ?? previous.services.filter((row) => row.active).map((row) => row.serviceId);
    const mappings = await this.validatePincodeMappings(cityId, categoryIds, serviceIds);
    const categories = new Set(mappings.categoryIds);
    const services = new Set(mappings.serviceIds);
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.pincode.update({
        where: { id },
        data: { code: dto.code, cityId: dto.cityId, locality: dto.locality, active: dto.active },
      });
      if (dto.categoryIds !== undefined || dto.serviceIds !== undefined) {
        await tx.categoryServiceability.updateMany({ where: { pincodeId: id }, data: { active: false } });
        for (const categoryId of categories) {
          await tx.categoryServiceability.upsert({
            where: { categoryId_pincodeId: { categoryId, pincodeId: id } },
            create: { categoryId, pincodeId: id, active: true },
            update: { active: true },
          });
        }
      }
      if (dto.serviceIds !== undefined) {
        await tx.serviceServiceability.updateMany({ where: { pincodeId: id }, data: { active: false } });
        for (const serviceId of services) {
          await tx.serviceServiceability.upsert({
            where: { serviceId_pincodeId: { serviceId, pincodeId: id } },
            create: { serviceId, pincodeId: id, active: true },
            update: { active: true },
          });
        }
      }
      return tx.pincode.findUniqueOrThrow({ where: { id }, include: { city: true, categories: true, services: true } });
    });
    await this.audit.record({ userId: actorId, action: 'PINCODE_UPDATED', entityType: 'Pincode', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  private async validatePincodeMappings(cityId: string, categoryIds: string[], serviceIds: string[]) {
    const [city, categories, services] = await Promise.all([
      this.prisma.city.findFirst({ where: { id: cityId, active: true } }),
      this.prisma.category.findMany({ where: { id: { in: [...new Set(categoryIds)] }, active: true, deletedAt: null }, select: { id: true } }),
      this.prisma.service.findMany({ where: { id: { in: [...new Set(serviceIds)] }, active: true, deletedAt: null }, select: { id: true, categoryId: true } }),
    ]);
    if (!city) throw new BadRequestException({ code: 'CITY_NOT_FOUND', message: 'Choose an active city.' });
    if (categories.length !== new Set(categoryIds).size) {
      throw new BadRequestException({ code: 'CATEGORY_MAPPING_INVALID', message: 'One or more selected categories are unavailable.' });
    }
    if (services.length !== new Set(serviceIds).size) {
      throw new BadRequestException({ code: 'SERVICE_MAPPING_INVALID', message: 'One or more selected services are unavailable.' });
    }
    const categorySet = new Set(categoryIds);
    services.forEach((service) => categorySet.add(service.categoryId));
    return { categoryIds: [...categorySet], serviceIds: [...new Set(serviceIds)] };
  }

  async createVariant(actorId: string, serviceId: string, dto: CreateVariantDto) {
    await this.service(serviceId);
    const variant = await this.prisma.serviceVariant.create({ data: { serviceId, ...dto } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_CREATED', entityType: 'ServiceVariant', entityId: variant.id, newValue: variant });
    return variant;
  }

  async updateVariant(actorId: string, id: string, dto: UpdateVariantDto) {
    const previous = await this.prisma.serviceVariant.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException({ code: 'VARIANT_NOT_FOUND', message: 'Variant not found.' });
    const updated = await this.prisma.serviceVariant.update({ where: { id }, data: dto });
    await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_UPDATED', entityType: 'ServiceVariant', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async deleteVariant(actorId: string, id: string) {
    const previous = await this.prisma.serviceVariant.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException({ code: 'VARIANT_NOT_FOUND', message: 'Variant not found.' });
    const updated = await this.prisma.serviceVariant.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_ARCHIVED', entityType: 'ServiceVariant', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async createAddon(actorId: string, serviceId: string, dto: CreateAddonDto) {
    await this.service(serviceId);
    const addon = await this.prisma.serviceAddon.create({ data: { serviceId, ...dto } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_CREATED', entityType: 'ServiceAddon', entityId: addon.id, newValue: addon });
    return addon;
  }

  async updateAddon(actorId: string, id: string, dto: UpdateAddonDto) {
    const previous = await this.prisma.serviceAddon.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException({ code: 'ADDON_NOT_FOUND', message: 'Add-on not found.' });
    const updated = await this.prisma.serviceAddon.update({ where: { id }, data: dto });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_UPDATED', entityType: 'ServiceAddon', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async deleteAddon(actorId: string, id: string) {
    const previous = await this.prisma.serviceAddon.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException({ code: 'ADDON_NOT_FOUND', message: 'Add-on not found.' });
    const updated = await this.prisma.serviceAddon.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_ARCHIVED', entityType: 'ServiceAddon', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async createCustomField(actorId: string, serviceId: string, dto: CreateCustomFieldDto) {
    const service = await this.service(serviceId);
    if (service.pricingType !== PricingType.CUSTOM_QUOTE) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELDS_REQUIRE_QUOTE_SERVICE',
        message: 'Dynamic fields can only be configured for custom quote services.',
      });
    }
    const { options, validation, ...fieldData } = dto;
    const field = await this.prisma.serviceCustomField.create({
      data: {
        serviceId,
        ...fieldData,
        validation: validation === undefined ? undefined : this.json(validation),
        options: options?.length ? { create: options } : undefined,
      },
      include: { options: true },
    });
    await this.audit.record({ userId: actorId, action: 'CUSTOM_FIELD_CREATED', entityType: 'ServiceCustomField', entityId: field.id, newValue: field });
    return field;
  }

  async updateCustomField(actorId: string, id: string, dto: UpdateCustomFieldDto) {
    const previous = await this.prisma.serviceCustomField.findUnique({ where: { id }, include: { options: true } });
    if (!previous) throw new NotFoundException({ code: 'CUSTOM_FIELD_NOT_FOUND', message: 'Custom field not found.' });
    const { options, validation, ...fieldData } = dto;
    const updated = await this.prisma.$transaction(async (tx) => {
      if (options) {
        await tx.serviceCustomFieldOption.deleteMany({ where: { fieldId: id } });
        if (options.length) {
          await tx.serviceCustomFieldOption.createMany({ data: options.map((option) => ({ fieldId: id, ...option })) });
        }
      }
      return tx.serviceCustomField.update({
        where: { id },
        data: {
          ...fieldData,
          validation: validation === undefined ? undefined : this.json(validation),
        },
        include: { options: true },
      });
    });
    await this.audit.record({ userId: actorId, action: 'CUSTOM_FIELD_UPDATED', entityType: 'ServiceCustomField', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async deleteCustomField(actorId: string, id: string) {
    const previous = await this.prisma.serviceCustomField.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException({ code: 'CUSTOM_FIELD_NOT_FOUND', message: 'Custom field not found.' });
    const updated = await this.prisma.serviceCustomField.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'CUSTOM_FIELD_ARCHIVED', entityType: 'ServiceCustomField', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async setCategoryServiceability(actorId: string, categoryId: string, pincodeCode: string, dto: ServiceabilityDto) {
    const [category, pincode] = await Promise.all([
      this.prisma.category.findUnique({ where: { id: categoryId } }),
      this.prisma.pincode.findUnique({ where: { code: pincodeCode } }),
    ]);
    if (!category || !pincode) throw new NotFoundException({ code: 'SERVICEABILITY_RESOURCE_NOT_FOUND', message: 'Category or pincode not found.' });
    const mapping = await this.prisma.categoryServiceability.upsert({
      where: { categoryId_pincodeId: { categoryId, pincodeId: pincode.id } },
      update: { active: dto.active },
      create: { categoryId, pincodeId: pincode.id, active: dto.active },
    });
    await this.audit.record({ userId: actorId, action: 'CATEGORY_SERVICEABILITY_CHANGED', entityType: 'CategoryServiceability', entityId: mapping.id, newValue: mapping });
    return mapping;
  }

  async setServiceServiceability(actorId: string, serviceId: string, pincodeCode: string, dto: ServiceabilityDto) {
    const [service, pincode] = await Promise.all([
      this.prisma.service.findUnique({ where: { id: serviceId } }),
      this.prisma.pincode.findUnique({ where: { code: pincodeCode } }),
    ]);
    if (!service || !pincode) throw new NotFoundException({ code: 'SERVICEABILITY_RESOURCE_NOT_FOUND', message: 'Service or pincode not found.' });
    const mapping = await this.prisma.serviceServiceability.upsert({
      where: { serviceId_pincodeId: { serviceId, pincodeId: pincode.id } },
      update: { active: dto.active },
      create: { serviceId, pincodeId: pincode.id, active: dto.active },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_SERVICEABILITY_CHANGED', entityType: 'ServiceServiceability', entityId: mapping.id, newValue: mapping });
    return mapping;
  }

  private validateServicePricing(pricingType: PricingType, basePricePaise: number | null | undefined): void {
    if (pricingType === PricingType.CUSTOM_QUOTE && basePricePaise !== null && basePricePaise !== undefined) {
      throw new BadRequestException({ code: 'CUSTOM_QUOTE_BASE_PRICE_FORBIDDEN', message: 'Custom quote services cannot expose a trusted base price.' });
    }
    if (basePricePaise !== null && basePricePaise !== undefined && (!Number.isSafeInteger(basePricePaise) || basePricePaise < 0)) {
      throw new BadRequestException({ code: 'INVALID_MONEY', message: 'Price must be a non-negative integer in paise.' });
    }
  }

  private json(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private categoryOrder(query: AdminListQueryDto): Prisma.CategoryOrderByWithRelationInput[] {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.CategoryOrderByWithRelationInput> = {
      name: { name: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
      sortOrder: { sortOrder: direction },
      active: { active: direction },
    };
    return query.sortBy && safe[query.sortBy]
      ? [safe[query.sortBy], { name: 'asc' }]
      : [{ sortOrder: 'asc' }, { name: 'asc' }];
  }

  private serviceOrder(query: AdminListQueryDto): Prisma.ServiceOrderByWithRelationInput[] {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.ServiceOrderByWithRelationInput> = {
      name: { name: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
      basePricePaise: { basePricePaise: direction },
      active: { active: direction },
    };
    return [query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' }];
  }

  private async paginate<T>(count: Prisma.PrismaPromise<number>, rows: Prisma.PrismaPromise<T[]>, query: AdminListQueryDto) {
    const [total, data] = await this.prisma.$transaction([count, rows]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) } };
  }
}
