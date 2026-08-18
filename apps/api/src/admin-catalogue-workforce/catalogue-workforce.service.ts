import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  EmploymentType,
  PricingType,
  Prisma,
  SystemRole,
} from '../../generated/prisma';
import { AuditService } from '../admin/audit.service';
import { PrismaService } from '../prisma/prisma.service';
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

@Injectable()
export class CatalogueWorkforceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async serviceDetail(id: string) {
    const [service, categories] = await Promise.all([
      this.prisma.service.findFirst({
        where: { id, deletedAt: null },
        include: {
          category: true,
          variants: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
          addOns: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
          customFields: {
            orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
            include: { options: { orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }] } },
          },
          serviceability: {
            orderBy: { pincode: { code: 'asc' } },
            include: { pincode: { include: { city: { include: { state: true } } } } },
          },
          _count: { select: { cartItems: true, quoteRequests: true, employeeServices: true } },
        },
      }),
      this.prisma.category.findMany({
        where: { deletedAt: null },
        orderBy: [{ active: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, code: true, active: true },
      }),
    ]);
    if (!service) this.notFound('SERVICE_NOT_FOUND', 'Service not found.');
    return { service, options: { categories } };
  }

  async updateService(actorId: string, id: string, dto: UpdateServiceProfileDto) {
    const previous = await this.prisma.service.findFirst({ where: { id, deletedAt: null } });
    if (!previous) this.notFound('SERVICE_NOT_FOUND', 'Service not found.');
    if (dto.categoryId) {
      const category = await this.prisma.category.findFirst({ where: { id: dto.categoryId, deletedAt: null } });
      if (!category) this.badRequest('CATEGORY_NOT_FOUND', 'Choose an available category.');
    }
    const pricingType = dto.pricingType ?? previous.pricingType;
    const basePricePaise = dto.basePricePaise === undefined ? previous.basePricePaise : dto.basePricePaise;
    if (pricingType === PricingType.CUSTOM_QUOTE && basePricePaise !== null) {
      this.badRequest('CUSTOM_QUOTE_BASE_PRICE_FORBIDDEN', 'Custom quote services cannot expose a base price.');
    }
    if (pricingType === PricingType.FIXED && basePricePaise === null) {
      this.badRequest('FIXED_SERVICE_BASE_PRICE_REQUIRED', 'Fixed-price services require a base price in integer paise.');
    }
    const updated = await this.prisma.service.update({
      where: { id },
      data: {
        categoryId: dto.categoryId,
        name: this.optionalTrim(dto.name),
        slug: dto.slug,
        code: dto.code?.trim().toUpperCase(),
        pricingType: dto.pricingType,
        basePricePaise:
          dto.pricingType === PricingType.CUSTOM_QUOTE
            ? null
            : dto.basePricePaise,
        taxRateBps: dto.taxRateBps,
        estimatedDurationMinutes: dto.estimatedDurationMinutes,
        shortDescription: this.optionalNullable(dto.shortDescription),
        description: this.optionalNullable(dto.description),
        thumbnailUrl: this.optionalNullable(dto.thumbnailUrl),
        gallery: dto.gallery === undefined ? undefined : this.json(dto.gallery),
        inclusions:
          dto.inclusions === undefined ? undefined : this.json(this.cleanList(dto.inclusions)),
        exclusions:
          dto.exclusions === undefined ? undefined : this.json(this.cleanList(dto.exclusions)),
        customerInstructions: this.optionalNullable(dto.customerInstructions),
        technicianInstructions: this.optionalNullable(dto.technicianInstructions),
        warrantyText: this.optionalNullable(dto.warrantyText),
        cancellationText: this.optionalNullable(dto.cancellationText),
        seoTitle: this.optionalNullable(dto.seoTitle),
        seoDescription: this.optionalNullable(dto.seoDescription),
        featured: dto.featured,
        active: dto.active,
      },
    });
    await this.audit.record({
      userId: actorId,
      action: 'SERVICE_PROFILE_UPDATED',
      entityType: 'Service',
      entityId: id,
      previousValue: previous,
      newValue: updated,
    });
    return this.serviceDetail(id);
  }

  async createCustomFieldOption(actorId: string, fieldId: string, dto: CreateCustomFieldOptionDto) {
    const field = await this.prisma.serviceCustomField.findUnique({ where: { id: fieldId } });
    if (!field) this.notFound('CUSTOM_FIELD_NOT_FOUND', 'Custom field not found.');
    const existing = await this.prisma.serviceCustomFieldOption.findUnique({
      where: { fieldId_value: { fieldId, value: dto.value.trim() } },
    });
    if (existing) this.conflict('CUSTOM_FIELD_OPTION_EXISTS', 'An option with this value already exists.');
    const created = await this.prisma.serviceCustomFieldOption.create({
      data: {
        fieldId,
        label: dto.label.trim(),
        value: dto.value.trim(),
        sortOrder: dto.sortOrder ?? 0,
        active: dto.active ?? true,
      },
    });
    await this.audit.record({ userId: actorId, action: 'CUSTOM_FIELD_OPTION_CREATED', entityType: 'ServiceCustomFieldOption', entityId: created.id, newValue: created });
    return created;
  }

  async createVariant(actorId: string, serviceId: string, dto: ManageServiceVariantDto) {
    await this.requireService(serviceId);
    const code = dto.code.trim().toUpperCase();
    const duplicate = await this.prisma.serviceVariant.findUnique({ where: { serviceId_code: { serviceId, code } } });
    if (duplicate) this.conflict('SERVICE_VARIANT_EXISTS', 'A variant with this code already exists for the service.');
    const created = await this.prisma.serviceVariant.create({
      data: {
        serviceId,
        name: dto.name.trim(),
        code,
        description: this.optionalNullable(dto.description ?? undefined),
        pricePaise: dto.pricePaise,
        estimatedDurationMinutes: dto.estimatedDurationMinutes ?? 60,
        sortOrder: dto.sortOrder ?? 0,
        active: dto.active ?? true,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_CREATED', entityType: 'ServiceVariant', entityId: created.id, newValue: created });
    return created;
  }

  async updateVariant(actorId: string, id: string, dto: UpdateServiceVariantDto) {
    const previous = await this.prisma.serviceVariant.findUnique({ where: { id } });
    if (!previous) this.notFound('SERVICE_VARIANT_NOT_FOUND', 'Service variant not found.');
    const code = dto.code?.trim().toUpperCase();
    if (code && code !== previous.code) {
      const duplicate = await this.prisma.serviceVariant.findUnique({ where: { serviceId_code: { serviceId: previous.serviceId, code } } });
      if (duplicate) this.conflict('SERVICE_VARIANT_EXISTS', 'A variant with this code already exists for the service.');
    }
    const updated = await this.prisma.serviceVariant.update({
      where: { id },
      data: {
        name: this.optionalTrim(dto.name), code, description: dto.description === undefined ? undefined : this.nullable(dto.description ?? ''),
        pricePaise: dto.pricePaise, estimatedDurationMinutes: dto.estimatedDurationMinutes, sortOrder: dto.sortOrder, active: dto.active,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_UPDATED', entityType: 'ServiceVariant', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async archiveVariant(actorId: string, id: string) {
    const previous = await this.prisma.serviceVariant.findUnique({ where: { id } });
    if (!previous) this.notFound('SERVICE_VARIANT_NOT_FOUND', 'Service variant not found.');
    const updated = await this.prisma.serviceVariant.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_VARIANT_ARCHIVED', entityType: 'ServiceVariant', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async createAddon(actorId: string, serviceId: string, dto: ManageServiceAddonDto) {
    await this.requireService(serviceId);
    const created = await this.prisma.serviceAddon.create({
      data: {
        serviceId, name: dto.name.trim(), description: this.optionalNullable(dto.description ?? undefined), pricePaise: dto.pricePaise,
        taxRateBps: dto.taxRateBps ?? 1800, imageUrl: this.optionalNullable(dto.imageUrl ?? undefined),
        estimatedAdditionalDurationMinutes: dto.estimatedAdditionalDurationMinutes ?? 0,
        maximumQuantity: dto.maximumQuantity, sortOrder: dto.sortOrder ?? 0, active: dto.active ?? true,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_CREATED', entityType: 'ServiceAddon', entityId: created.id, newValue: created });
    return created;
  }

  async updateAddon(actorId: string, id: string, dto: UpdateServiceAddonDto) {
    const previous = await this.prisma.serviceAddon.findUnique({ where: { id } });
    if (!previous) this.notFound('SERVICE_ADDON_NOT_FOUND', 'Service add-on not found.');
    const updated = await this.prisma.serviceAddon.update({
      where: { id },
      data: {
        name: this.optionalTrim(dto.name), description: dto.description === undefined ? undefined : this.nullable(dto.description ?? ''),
        pricePaise: dto.pricePaise, taxRateBps: dto.taxRateBps,
        imageUrl: dto.imageUrl === undefined ? undefined : this.nullable(dto.imageUrl ?? ''),
        estimatedAdditionalDurationMinutes: dto.estimatedAdditionalDurationMinutes,
        maximumQuantity: dto.maximumQuantity, sortOrder: dto.sortOrder, active: dto.active,
      },
    });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_UPDATED', entityType: 'ServiceAddon', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async archiveAddon(actorId: string, id: string) {
    const previous = await this.prisma.serviceAddon.findUnique({ where: { id } });
    if (!previous) this.notFound('SERVICE_ADDON_NOT_FOUND', 'Service add-on not found.');
    const updated = await this.prisma.serviceAddon.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'SERVICE_ADDON_ARCHIVED', entityType: 'ServiceAddon', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async updateCustomFieldOption(actorId: string, id: string, dto: UpdateCustomFieldOptionDto) {
    const previous = await this.prisma.serviceCustomFieldOption.findUnique({ where: { id } });
    if (!previous) this.notFound('CUSTOM_FIELD_OPTION_NOT_FOUND', 'Custom field option not found.');
    if (dto.value && dto.value.trim() !== previous.value) {
      const duplicate = await this.prisma.serviceCustomFieldOption.findUnique({
        where: { fieldId_value: { fieldId: previous.fieldId, value: dto.value.trim() } },
      });
      if (duplicate) this.conflict('CUSTOM_FIELD_OPTION_EXISTS', 'An option with this value already exists.');
    }
    const updated = await this.prisma.serviceCustomFieldOption.update({
      where: { id },
      data: {
        label: this.optionalTrim(dto.label),
        value: this.optionalTrim(dto.value),
        sortOrder: dto.sortOrder,
        active: dto.active,
      },
    });
    await this.audit.record({ userId: actorId, action: 'CUSTOM_FIELD_OPTION_UPDATED', entityType: 'ServiceCustomFieldOption', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async archiveCustomFieldOption(actorId: string, id: string) {
    const previous = await this.prisma.serviceCustomFieldOption.findUnique({ where: { id } });
    if (!previous) this.notFound('CUSTOM_FIELD_OPTION_NOT_FOUND', 'Custom field option not found.');
    const updated = await this.prisma.serviceCustomFieldOption.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'CUSTOM_FIELD_OPTION_ARCHIVED', entityType: 'ServiceCustomFieldOption', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async pincodeDetail(id: string) {
    const [pincode, categories, services, cities] = await Promise.all([
      this.prisma.pincode.findUnique({
        where: { id },
        include: {
          city: { include: { state: true } },
          categories: { include: { category: true }, orderBy: { category: { name: 'asc' } } },
          services: { include: { service: { include: { category: true } } }, orderBy: { service: { name: 'asc' } } },
          _count: { select: { employees: true, serviceRequests: true, quoteRequests: true } },
        },
      }),
      this.prisma.category.findMany({
        where: { deletedAt: null },
        orderBy: [{ active: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, code: true, active: true },
      }),
      this.prisma.service.findMany({
        where: { deletedAt: null },
        orderBy: [{ active: 'desc' }, { name: 'asc' }],
        select: { id: true, name: true, code: true, active: true, categoryId: true, category: { select: { name: true } } },
      }),
      this.prisma.city.findMany({
        where: { active: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, state: { select: { name: true } } },
      }),
    ]);
    if (!pincode) this.notFound('PINCODE_NOT_FOUND', 'Pincode not found.');
    return { pincode, options: { categories, services, cities } };
  }

  async updatePincodeMappings(actorId: string, id: string, dto: UpdatePincodeMappingsDto) {
    const previous = await this.prisma.pincode.findUnique({
      where: { id },
      include: { categories: true, services: true },
    });
    if (!previous) this.notFound('PINCODE_NOT_FOUND', 'Pincode not found.');
    const categoryIds = [...new Set(dto.categoryIds)];
    const serviceIds = [...new Set(dto.serviceIds)];
    const [categories, services] = await Promise.all([
      this.prisma.category.findMany({ where: { id: { in: categoryIds }, deletedAt: null }, select: { id: true } }),
      this.prisma.service.findMany({ where: { id: { in: serviceIds }, deletedAt: null }, select: { id: true, categoryId: true } }),
    ]);
    if (categories.length !== categoryIds.length) this.badRequest('CATEGORY_MAPPING_INVALID', 'One or more selected categories are unavailable.');
    if (services.length !== serviceIds.length) this.badRequest('SERVICE_MAPPING_INVALID', 'One or more selected services are unavailable.');
    const effectiveCategoryIds = [...new Set([...categoryIds, ...services.map((service) => service.categoryId)])];
    await this.prisma.$transaction(async (tx) => {
      await tx.pincode.update({
        where: { id },
        data: { locality: this.optionalNullable(dto.locality), active: dto.active },
      });
      await tx.categoryServiceability.updateMany({ where: { pincodeId: id }, data: { active: false } });
      for (const categoryId of effectiveCategoryIds) {
        await tx.categoryServiceability.upsert({
          where: { categoryId_pincodeId: { categoryId, pincodeId: id } },
          create: { categoryId, pincodeId: id, active: true },
          update: { active: true },
        });
      }
      await tx.serviceServiceability.updateMany({ where: { pincodeId: id }, data: { active: false } });
      for (const serviceId of serviceIds) {
        await tx.serviceServiceability.upsert({
          where: { serviceId_pincodeId: { serviceId, pincodeId: id } },
          create: { serviceId, pincodeId: id, active: true },
          update: { active: true },
        });
      }
    });
    const updated = await this.pincodeDetail(id);
    await this.audit.record({ userId: actorId, action: 'PINCODE_MAPPINGS_UPDATED', entityType: 'Pincode', entityId: id, previousValue: previous, newValue: updated.pincode });
    return updated;
  }

  skills() {
    return this.prisma.skill.findMany({
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
      include: { _count: { select: { employees: true } } },
    });
  }

  async createSkill(actorId: string, dto: CreateSkillDto) {
    const name = dto.name.trim();
    if (await this.prisma.skill.findUnique({ where: { name } })) this.conflict('SKILL_EXISTS', 'A skill with this name already exists.');
    const created = await this.prisma.skill.create({ data: { name, description: this.optionalNullable(dto.description), active: dto.active ?? true } });
    await this.audit.record({ userId: actorId, action: 'SKILL_CREATED', entityType: 'Skill', entityId: created.id, newValue: created });
    return created;
  }

  async updateSkill(actorId: string, id: string, dto: UpdateSkillDto) {
    const previous = await this.prisma.skill.findUnique({ where: { id } });
    if (!previous) this.notFound('SKILL_NOT_FOUND', 'Skill not found.');
    if (dto.name && dto.name.trim() !== previous.name && await this.prisma.skill.findUnique({ where: { name: dto.name.trim() } })) {
      this.conflict('SKILL_EXISTS', 'A skill with this name already exists.');
    }
    const updated = await this.prisma.skill.update({
      where: { id },
      data: { name: this.optionalTrim(dto.name), description: this.optionalNullable(dto.description), active: dto.active },
    });
    await this.audit.record({ userId: actorId, action: 'SKILL_UPDATED', entityType: 'Skill', entityId: id, previousValue: previous, newValue: updated });
    return updated;
  }

  async archiveSkill(actorId: string, id: string) {
    const previous = await this.prisma.skill.findUnique({ where: { id } });
    if (!previous) this.notFound('SKILL_NOT_FOUND', 'Skill not found.');
    const updated = await this.prisma.skill.update({ where: { id }, data: { active: false } });
    await this.audit.record({ userId: actorId, action: 'SKILL_ARCHIVED', entityType: 'Skill', entityId: id, previousValue: previous, newValue: updated });
    return { archived: true };
  }

  async employeeDetail(id: string) {
    const [employee, skills, services, cities, pincodes] = await Promise.all([
      this.prisma.employee.findFirst({
        where: { id, deletedAt: null },
        include: {
          systemUser: { include: { roles: { include: { role: true } } } },
          city: { include: { state: true } },
          pincode: { include: { city: { include: { state: true } } } },
          skills: { include: { skill: true }, orderBy: { skill: { name: 'asc' } } },
          services: { include: { service: { include: { category: true } } }, orderBy: { service: { name: 'asc' } } },
          assignments: {
            orderBy: { createdAt: 'desc' },
            take: 50,
            include: {
              serviceRequest: {
                select: { id: true, reference: true, status: true, scheduledStart: true, scheduledEnd: true, grandTotalPaise: true },
              },
            },
          },
        },
      }),
      this.prisma.skill.findMany({ orderBy: [{ active: 'desc' }, { name: 'asc' }] }),
      this.prisma.service.findMany({
        where: { deletedAt: null },
        orderBy: [{ active: 'desc' }, { name: 'asc' }],
        select: { id: true, name: true, code: true, active: true, category: { select: { name: true } } },
      }),
      this.prisma.city.findMany({ where: { active: true }, orderBy: { name: 'asc' }, include: { state: true } }),
      this.prisma.pincode.findMany({ where: { active: true }, orderBy: { code: 'asc' }, include: { city: true } }),
    ]);
    if (!employee) this.notFound('EMPLOYEE_NOT_FOUND', 'Employee not found.');
    return { employee, options: { skills, services, cities, pincodes } };
  }

  async updateEmployeeMappings(actorId: string, id: string, dto: UpdateEmployeeMappingsDto) {
    const employee = await this.prisma.employee.findFirst({ where: { id, deletedAt: null } });
    if (!employee) this.notFound('EMPLOYEE_NOT_FOUND', 'Employee not found.');
    const skillIds = [...new Set(dto.skillIds)];
    const serviceIds = [...new Set(dto.serviceIds)];
    const [skills, services] = await Promise.all([
      this.prisma.skill.findMany({ where: { id: { in: skillIds }, active: true }, select: { id: true } }),
      this.prisma.service.findMany({ where: { id: { in: serviceIds }, active: true, deletedAt: null }, select: { id: true } }),
    ]);
    if (skills.length !== skillIds.length) this.badRequest('EMPLOYEE_SKILL_MAPPING_INVALID', 'One or more selected skills are unavailable.');
    if (services.length !== serviceIds.length) this.badRequest('EMPLOYEE_SERVICE_MAPPING_INVALID', 'One or more selected services are unavailable.');
    const previous = await this.prisma.employee.findUnique({ where: { id }, include: { skills: true, services: true } });
    await this.prisma.$transaction(async (tx) => {
      await tx.employeeSkill.deleteMany({ where: { employeeId: id } });
      if (skillIds.length) await tx.employeeSkill.createMany({ data: skillIds.map((skillId) => ({ employeeId: id, skillId })) });
      await tx.employeeService.deleteMany({ where: { employeeId: id } });
      if (serviceIds.length) await tx.employeeService.createMany({ data: serviceIds.map((serviceId) => ({ employeeId: id, serviceId })) });
    });
    const updated = await this.employeeDetail(id);
    await this.audit.record({ userId: actorId, action: 'EMPLOYEE_MAPPINGS_UPDATED', entityType: 'Employee', entityId: id, previousValue: previous, newValue: updated.employee });
    return updated;
  }

  async updateEmployee(actorId: string, id: string, dto: UpdateEmployeeProfileDto) {
    const previous = await this.prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: { systemUser: true, city: true, pincode: true },
    });
    if (!previous) this.notFound('EMPLOYEE_NOT_FOUND', 'Employee not found.');
    const requestedCityId = dto.cityId === undefined ? previous.cityId : dto.cityId;
    const requestedPincodeId = dto.pincodeId === undefined ? previous.pincodeId : dto.pincodeId;
    const [city, pincode] = await Promise.all([
      requestedCityId ? this.prisma.city.findFirst({ where: { id: requestedCityId, active: true } }) : Promise.resolve(null),
      requestedPincodeId ? this.prisma.pincode.findFirst({ where: { id: requestedPincodeId, active: true } }) : Promise.resolve(null),
    ]);
    if (requestedCityId && !city) this.badRequest('EMPLOYEE_CITY_INVALID', 'Choose an active coverage city.');
    if (requestedPincodeId && !pincode) this.badRequest('EMPLOYEE_PINCODE_INVALID', 'Choose an active primary pincode.');
    if (city && pincode && city.id !== pincode.cityId) this.badRequest('EMPLOYEE_COVERAGE_MISMATCH', 'The primary pincode must belong to the selected city.');
    this.validatePayoutRule(dto.payoutRule);
    const joiningDate = dto.joiningDate === undefined
      ? undefined
      : dto.joiningDate === null
        ? null
        : this.validDate(dto.joiningDate);
    await this.prisma.$transaction(async (tx) => {
      await tx.systemUser.update({
        where: { id: previous.systemUserId },
        data: {
          name: this.optionalTrim(dto.name),
          mobile: dto.mobile,
          email: dto.email === undefined ? undefined : this.nullable(dto.email ?? ''),
          status: dto.active === undefined ? undefined : dto.active ? AccountStatus.ACTIVE : AccountStatus.INACTIVE,
        },
      });
      if (dto.employmentType && dto.employmentType !== previous.employmentType) {
        const roleName = dto.employmentType === EmploymentType.THIRD_PARTY ? SystemRole.CONTRACTOR : SystemRole.EMPLOYEE;
        const role = await tx.role.findUnique({ where: { name: roleName } });
        if (!role) this.badRequest('EMPLOYEE_ROLE_UNAVAILABLE', 'The workforce role is unavailable.');
        await tx.systemUserRole.deleteMany({
          where: { userId: previous.systemUserId, role: { name: { in: [SystemRole.EMPLOYEE, SystemRole.CONTRACTOR] } } },
        });
        await tx.systemUserRole.create({ data: { userId: previous.systemUserId, roleId: role.id } });
      }
      await tx.employee.update({
        where: { id },
        data: {
          employeeCode: dto.employeeCode?.trim().toUpperCase(),
          employmentType: dto.employmentType,
          profileImage: dto.profileImage === undefined ? undefined : this.nullable(dto.profileImage ?? ''),
          joiningDate,
          address: dto.address === undefined ? undefined : this.nullable(dto.address ?? ''),
          cityId: pincode ? pincode.cityId : dto.cityId,
          pincodeId: dto.pincodeId,
          serviceRadiusKm: dto.serviceRadiusKm,
          available: dto.active === false ? false : dto.available,
          active: dto.active,
          notes: dto.notes === undefined ? undefined : this.nullable(dto.notes ?? ''),
          payoutRule:
            dto.payoutRule === undefined
              ? undefined
              : dto.payoutRule === null
                ? Prisma.DbNull
                : this.json(dto.payoutRule),
        },
      });
    });
    const updated = await this.employeeDetail(id);
    await this.audit.record({ userId: actorId, action: 'EMPLOYEE_PROFILE_UPDATED', entityType: 'Employee', entityId: id, previousValue: previous, newValue: updated.employee });
    return updated;
  }

  private validatePayoutRule(value: UpdateEmployeeProfileDto['payoutRule']): void {
    if (value === undefined || value === null) return;
    if (value.type === 'PERCENTAGE' && value.percentageBps === undefined) {
      this.badRequest('PAYOUT_PERCENTAGE_REQUIRED', 'Percentage payout requires basis points.');
    }
    if (value.type === 'FIXED_PER_JOB' && value.amountPaise === undefined) {
      this.badRequest('PAYOUT_AMOUNT_REQUIRED', 'Fixed payout requires an amount in paise.');
    }
  }

  private validDate(value: string): Date {
    const result = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(result.getTime()) || result.toISOString().slice(0, 10) !== value) {
      this.badRequest('JOINING_DATE_INVALID', 'Enter a valid joining date.');
    }
    return result;
  }

  private cleanList(values: string[]): string[] {
    return values.map((value) => value.trim()).filter(Boolean);
  }

  private async requireService(id: string) {
    const service = await this.prisma.service.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
    if (!service) this.notFound('SERVICE_NOT_FOUND', 'Service not found.');
    return service;
  }

  private optionalTrim(value: string | undefined): string | undefined {
    return value === undefined ? undefined : value.trim();
  }

  private optionalNullable(value: string | null | undefined): string | null | undefined {
    return value === undefined ? undefined : value === null ? null : this.nullable(value);
  }

  private nullable(value: string): string | null {
    const result = value.trim();
    return result || null;
  }

  private json(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private notFound(code: string, message: string): never {
    throw new NotFoundException({ code, message });
  }

  private badRequest(code: string, message: string): never {
    throw new BadRequestException({ code, message });
  }

  private conflict(code: string, message: string): never {
    throw new ConflictException({ code, message });
  }
}
