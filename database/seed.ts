import {
  AccountStatus,
  ActorType,
  AssignmentStatus,
  EmploymentType,
  MediaClaimType,
  MediaPurpose,
  MediaType,
  NotificationChannel,
  NotificationStatus,
  PaymentMethod,
  PaymentStatus,
  PricingType,
  PrismaClient,
  QuoteRequestStatus,
  ReconciliationStatus,
  ServiceRequestSource,
  ServiceRequestStatus,
  SystemRole,
} from '../apps/api/generated/prisma';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const prisma = new PrismaClient();

const roleDescriptions: Record<SystemRole, string> = {
  SUPER_ADMIN: 'Full platform administration',
  ADMIN: 'Catalogue, workforce, customer and operational administration',
  MANAGER: 'Operational management, quotations and assignments',
  ACCOUNTS: 'Payments, invoices, refunds and reconciliation',
  EMPLOYEE: 'In-house service professional access',
  SERVICE_PROFESSIONAL: 'Service professional job access',
  CONTRACTOR: 'Third-party contractor job access',
};

const permissions = [
  'dashboard.view',
  'bookings.read',
  'bookings.manage',
  'bookings.assign',
  'quotes.read',
  'quotes.manage',
  'catalogue.read',
  'catalogue.write',
  'locations.read',
  'locations.write',
  'workforce.read',
  'workforce.write',
  'customers.read',
  'customers.write',
  'payments.read',
  'payments.manage',
  'payments.reconcile',
  'payments.refund',
  'notifications.read',
  'notifications.manage',
  'users.read',
  'users.write',
  'audit.read',
  'settings.read',
  'settings.write',
] as const;

async function seedRoles(): Promise<Map<SystemRole, string>> {
  const ids = new Map<SystemRole, string>();
  for (const name of Object.values(SystemRole)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: roleDescriptions[name], active: true },
      create: { name, description: roleDescriptions[name] },
    });
    ids.set(name, role.id);
  }

  const permissionRecords = await Promise.all(
    permissions.map((key) =>
      prisma.permission.upsert({
        where: { key },
        update: { description: key.replaceAll('.', ' ').replaceAll('_', ' ') },
        create: { key, description: key.replaceAll('.', ' ').replaceAll('_', ' ') },
      }),
    ),
  );

  type PermissionKey = (typeof permissions)[number];
  const permissionKeysByRole: Record<SystemRole, readonly PermissionKey[]> = {
    SUPER_ADMIN: permissions,
    ADMIN: permissions,
    MANAGER: [
      'dashboard.view',
      'bookings.read',
      'bookings.manage',
      'bookings.assign',
      'quotes.read',
      'quotes.manage',
      'catalogue.read',
      'catalogue.write',
      'locations.read',
      'locations.write',
      'customers.read',
      'workforce.read',
      'workforce.write',
      'notifications.read',
      'audit.read',
    ],
    ACCOUNTS: [
      'dashboard.view',
      'bookings.read',
      'customers.read',
      'payments.read',
      'payments.manage',
      'payments.reconcile',
      'payments.refund',
      'notifications.read',
      'audit.read',
    ],
    EMPLOYEE: [],
    SERVICE_PROFESSIONAL: [],
    CONTRACTOR: [],
  };
  const permissionIdByKey = new Map(
    permissionRecords.map((permission) => [permission.key as PermissionKey, permission.id]),
  );
  const roleIds = [...ids.values()];
  const canonicalAssignments = Object.entries(permissionKeysByRole).flatMap(([roleName, keys]) => {
    const roleId = ids.get(roleName as SystemRole)!;
    return keys.map((key) => ({ roleId, permissionId: permissionIdByKey.get(key)! }));
  });

  // Reconcile the complete canonical set in one transaction. `skipDuplicates`
  // alone is insufficient because it leaves renamed/removed permissions linked
  // to roles forever, including roles whose intended permission set is empty.
  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId: { in: roleIds } } });
    await tx.permission.deleteMany({ where: { key: { notIn: [...permissions] } } });
    if (canonicalAssignments.length) {
      await tx.rolePermission.createMany({ data: canonicalAssignments });
    }
  });

  return ids;
}

async function upsertSystemUser(
  roles: Map<SystemRole, string>,
  input: { name: string; mobile: string; email: string; role: SystemRole },
): Promise<string> {
  const user = await prisma.systemUser.upsert({
    where: { mobile: input.mobile },
    update: { name: input.name, email: input.email, status: AccountStatus.ACTIVE },
    create: {
      name: input.name,
      mobile: input.mobile,
      email: input.email,
      status: AccountStatus.ACTIVE,
    },
  });
  await prisma.systemUserRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: roles.get(input.role)! } },
    update: {},
    create: { userId: user.id, roleId: roles.get(input.role)! },
  });
  return user.id;
}

async function main(): Promise<void> {
  const roles = await seedRoles();

  const adminUserId = await upsertSystemUser(roles, {
    name: 'WhyX Administrator',
    mobile: '7756873424',
    email: 'admin@whyx.local',
    role: SystemRole.SUPER_ADMIN,
  });
  await upsertSystemUser(roles, {
    name: 'Operations Manager',
    mobile: '9000000002',
    email: 'manager@whyx.local',
    role: SystemRole.MANAGER,
  });
  const employeeUserId = await upsertSystemUser(roles, {
    name: 'Ravi In-house',
    mobile: '9000000003',
    email: 'ravi@whyx.local',
    role: SystemRole.EMPLOYEE,
  });
  const contractorUserId = await upsertSystemUser(roles, {
    name: 'Kiran Contractor',
    mobile: '9000000004',
    email: 'kiran@whyx.local',
    role: SystemRole.CONTRACTOR,
  });

  const developmentCustomer = await prisma.customer.upsert({
    where: { mobile: '9000000001' },
    update: { name: 'Development Customer', mobileVerified: true, status: AccountStatus.ACTIVE },
    create: {
      name: 'Development Customer',
      mobile: '9000000001',
      email: 'customer@whyx.local',
      mobileVerified: true,
      status: AccountStatus.ACTIVE,
    },
  });

  const state = await prisma.state.upsert({
    where: { code: 'KA' },
    update: { name: 'Karnataka', active: true },
    create: { name: 'Karnataka', code: 'KA' },
  });
  const city = await prisma.city.upsert({
    where: { slug: 'mysuru' },
    update: { name: 'Mysuru', district: 'Mysuru', stateId: state.id, active: true },
    create: { name: 'Mysuru', slug: 'mysuru', district: 'Mysuru', stateId: state.id },
  });

  const pincodeInputs = [
    { code: '570001', locality: 'Mysuru Central' },
    { code: '570002', locality: 'Gokulam' },
    { code: '570004', locality: 'Chamundipuram' },
    { code: '570005', locality: 'Saraswathipuram' },
    { code: '570006', locality: 'Ashokapuram' },
    { code: '570008', locality: 'Jayanagar' },
    { code: '570009', locality: 'Jayalakshmipuram' },
    { code: '570012', locality: 'Kuvempunagar' },
    { code: '570016', locality: 'Hebbal' },
    { code: '570017', locality: 'Vijayanagar' },
    { code: '570018', locality: 'Ramakrishnanagar' },
    { code: '570022', locality: 'Bogadi' },
    { code: '570023', locality: 'Alanahalli' },
    { code: '570026', locality: 'Bannur Road' },
  ];
  const pincodes = [];
  for (const input of pincodeInputs) {
    pincodes.push(
      await prisma.pincode.upsert({
        where: { code: input.code },
        update: { ...input, cityId: city.id, active: true },
        create: { ...input, cityId: city.id },
      }),
    );
  }

  const employee = await prisma.employee.upsert({
    where: { systemUserId: employeeUserId },
    update: { cityId: city.id, pincodeId: pincodes[0].id, active: true, available: true },
    create: {
      systemUserId: employeeUserId,
      employeeCode: 'WHYX-E-001',
      employmentType: EmploymentType.IN_HOUSE,
      cityId: city.id,
      pincodeId: pincodes[0].id,
      active: true,
      available: true,
    },
  });
  const contractor = await prisma.employee.upsert({
    where: { systemUserId: contractorUserId },
    update: { cityId: city.id, pincodeId: pincodes[1].id, active: true, available: true },
    create: {
      systemUserId: contractorUserId,
      employeeCode: 'WHYX-C-001',
      employmentType: EmploymentType.THIRD_PARTY,
      cityId: city.id,
      pincodeId: pincodes[1].id,
      active: true,
      available: true,
      payoutRule: { type: 'PERCENTAGE', percentageBps: 7000 },
    },
  });

  const categoryInputs = [
    ['Home Cleaning', 'home-cleaning', 'CLEANING', 'Detailed, careful cleaning services for Mysuru homes.'],
    ['Electrical Services', 'electrical', 'ELECTRICAL', 'Qualified help for common household electrical work.'],
    ['Plumbing', 'plumbing', 'PLUMBING', 'Reliable diagnosis and repair for household plumbing.'],
    ['Home Appliance Repairs', 'appliance-repair', 'APPLIANCE', 'Service and repair for essential home appliances.'],
    ['Furniture Repairs', 'furniture-repair', 'FURNITURE', 'Assessment-led repair for furniture and custom carpentry.'],
  ] as const;
  const categories = new Map<string, string>();
  for (const [name, slug, code, shortDescription] of categoryInputs) {
    const category = await prisma.category.upsert({
      where: { slug },
      update: { name, code, shortDescription, active: true },
      create: { name, slug, code, shortDescription, active: true, featured: true },
    });
    categories.set(slug, category.id);
    await prisma.categoryServiceability.createMany({
      data: pincodes.map((pincode) => ({ categoryId: category.id, pincodeId: pincode.id, active: true })),
      skipDuplicates: true,
    });
  }

  const applianceServiceSlug = 'appliance-diagnosis-visit';
  const [canonicalApplianceService, legacyAcService] = await Promise.all([
    prisma.service.findUnique({ where: { slug: applianceServiceSlug }, select: { id: true } }),
    prisma.service.findUnique({ where: { slug: 'ac-service' }, select: { id: true } }),
  ]);
  if (legacyAcService) {
    if (canonicalApplianceService) {
      await prisma.service.update({ where: { id: legacyAcService.id }, data: { active: false } });
    } else {
      await prisma.service.update({ where: { id: legacyAcService.id }, data: { slug: applianceServiceSlug } });
    }
  }

  const serviceInputs = [
    {
      categorySlug: 'home-cleaning',
      name: 'Full Home Cleaning',
      slug: 'full-home-cleaning',
      code: 'HC-FULL',
      pricingType: PricingType.FIXED,
      basePricePaise: 199900,
      duration: 240,
      inclusions: ['Dusting', 'Floor cleaning', 'Bathroom surface cleaning'],
      exclusions: ['Pest control', 'Exterior facade cleaning'],
    },
    {
      categorySlug: 'electrical',
      name: 'Electrician Visit',
      slug: 'electrician-visit',
      code: 'EL-VISIT',
      pricingType: PricingType.FIXED,
      basePricePaise: 29900,
      duration: 60,
      inclusions: ['Diagnosis', 'Minor repair labour'],
      exclusions: ['Replacement parts'],
    },
    {
      categorySlug: 'plumbing',
      name: 'Plumber Visit',
      slug: 'plumber-visit',
      code: 'PL-VISIT',
      pricingType: PricingType.FIXED,
      basePricePaise: 29900,
      duration: 60,
      inclusions: ['Diagnosis', 'Minor repair labour'],
      exclusions: ['Replacement fixtures and parts'],
    },
    {
      categorySlug: 'appliance-repair',
      name: 'Appliance Diagnosis Visit',
      slug: applianceServiceSlug,
      code: 'AP-DIAGNOSIS',
      pricingType: PricingType.FIXED,
      basePricePaise: 34900,
      duration: 75,
      inclusions: ['Symptom and safety assessment', 'Basic electrical and functional diagnosis', 'Repair recommendation with estimated parts'],
      exclusions: ['Replacement parts and extended repair labour', 'Manufacturer warranty administration'],
    },
    {
      categorySlug: 'furniture-repair',
      name: 'Custom Furniture Repair',
      slug: 'custom-furniture-repair',
      code: 'FR-CUSTOM',
      pricingType: PricingType.CUSTOM_QUOTE,
      basePricePaise: null,
      duration: 120,
      inclusions: ['Remote request assessment'],
      exclusions: ['Work before quotation acceptance'],
    },
  ] as const;
  const services = new Map<string, string>();
  for (const input of serviceInputs) {
    const service = await prisma.service.upsert({
      where: { slug: input.slug },
      update: {
        name: input.name,
        categoryId: categories.get(input.categorySlug)!,
        code: input.code,
        pricingType: input.pricingType,
        basePricePaise: input.basePricePaise,
        shortDescription: `${input.name} by a verified WhyX professional.`,
        estimatedDurationMinutes: input.duration,
        inclusions: input.inclusions,
        exclusions: input.exclusions,
        active: true,
      },
      create: {
        name: input.name,
        slug: input.slug,
        categoryId: categories.get(input.categorySlug)!,
        code: input.code,
        shortDescription: `${input.name} by a verified WhyX professional.`,
        pricingType: input.pricingType,
        basePricePaise: input.basePricePaise,
        taxRateBps: 1800,
        estimatedDurationMinutes: input.duration,
        inclusions: input.inclusions,
        exclusions: input.exclusions,
        active: true,
        featured: true,
      },
    });
    services.set(input.slug, service.id);
    await prisma.serviceServiceability.createMany({
      data: pincodes.map((pincode) => ({ serviceId: service.id, pincodeId: pincode.id, active: true })),
      skipDuplicates: true,
    });
  }

  const cleaningId = services.get('full-home-cleaning')!;
  for (const variant of [
    { name: '1 BHK', code: '1BHK', pricePaise: 249900, estimatedDurationMinutes: 180, sortOrder: 1 },
    { name: '2 BHK', code: '2BHK', pricePaise: 349900, estimatedDurationMinutes: 240, sortOrder: 2 },
    { name: '3 BHK', code: '3BHK', pricePaise: 449900, estimatedDurationMinutes: 300, sortOrder: 3 },
  ]) {
    await prisma.serviceVariant.upsert({
      where: { serviceId_code: { serviceId: cleaningId, code: variant.code } },
      update: { ...variant, active: true },
      create: { serviceId: cleaningId, ...variant },
    });
  }

  const applianceId = services.get(applianceServiceSlug)!;
  for (const variant of [
    { name: 'Washing machine', code: 'WASHING_MACHINE', description: 'Front-load, top-load or semi-automatic', pricePaise: 34900, estimatedDurationMinutes: 75, sortOrder: 1 },
    { name: 'Refrigerator', code: 'REFRIGERATOR', description: 'Single or double door domestic unit', pricePaise: 39900, estimatedDurationMinutes: 75, sortOrder: 2 },
    { name: 'Television', code: 'TELEVISION', description: 'LED/LCD diagnosis up to 55 inches', pricePaise: 44900, estimatedDurationMinutes: 75, sortOrder: 3 },
  ]) {
    await prisma.serviceVariant.upsert({
      where: { serviceId_code: { serviceId: applianceId, code: variant.code } },
      update: { ...variant, active: true },
      create: { serviceId: applianceId, ...variant },
    });
  }

  await prisma.serviceAddon.updateMany({
    where: { name: 'Outdoor Unit Cleaning', service: { categoryId: categories.get('appliance-repair')! } },
    data: { active: false },
  });

  const addonInputs = [
    { serviceId: cleaningId, name: 'Kitchen Deep Clean', pricePaise: 79900, maximumQuantity: 1 },
  ];
  for (const addon of addonInputs) {
    const existing = await prisma.serviceAddon.findFirst({
      where: { serviceId: addon.serviceId, name: addon.name },
    });
    if (existing) {
      await prisma.serviceAddon.update({ where: { id: existing.id }, data: { ...addon, active: true } });
    } else {
      await prisma.serviceAddon.create({ data: { ...addon, taxRateBps: 1800, active: true } });
    }
  }

  const furnitureId = services.get('custom-furniture-repair')!;
  const customFields = [
    { label: 'What needs repair?', fieldKey: 'repair_description', fieldType: 'TEXTAREA', required: true, sortOrder: 1 },
    { label: 'Approximate dimensions', fieldKey: 'dimensions', fieldType: 'DIMENSIONS', required: false, sortOrder: 2 },
    { label: 'Damage photographs', fieldKey: 'damage_photos', fieldType: 'MULTIPLE_IMAGE_UPLOAD', required: true, sortOrder: 3 },
  ];
  for (const field of customFields) {
    await prisma.serviceCustomField.upsert({
      where: { serviceId_fieldKey: { serviceId: furnitureId, fieldKey: field.fieldKey } },
      update: { ...field, active: true },
      create: { serviceId: furnitureId, ...field, active: true },
    });
  }

  const generalSkill = await prisma.skill.upsert({
    where: { name: 'General Home Services' },
    update: { active: true },
    create: { name: 'General Home Services' },
  });
  await prisma.employeeSkill.createMany({
    data: [employee.id, contractor.id].map((employeeId) => ({ employeeId, skillId: generalSkill.id })),
    skipDuplicates: true,
  });
  await prisma.employeeService.createMany({
    data: [...services.values()].flatMap((serviceId) => [
      { employeeId: employee.id, serviceId },
      { employeeId: contractor.id, serviceId },
    ]),
    skipDuplicates: true,
  });

  const settings = [
    ['company.name', 'WhyX', true],
    ['company.timezone', 'Asia/Kolkata', true],
    ['company.currency', 'INR', true],
    ['quotation.expiryDays', 7, false],
    ['booking.minimumLeadMinutes', 120, false],
  ] as const;
  for (const [key, value, isPublic] of settings) {
    await prisma.systemSetting.upsert({
      where: { key },
      update: { value, public: isPublic },
      create: { key, value, public: isPublic },
    });
  }
  await prisma.systemSetting.upsert({
    where: { key: 'admin.public-settings' },
    update: {},
    create: {
      key: 'admin.public-settings',
      description: 'Allowlisted non-secret business settings managed by the admin console.',
      value: {
        companyName: 'WhyX Home Services',
        supportPhone: '+91 77568 73424',
        supportEmail: 'support@whyx.in',
        gstNumber: '',
        slotDuration: '120',
        bookingLeadMinutes: '90',
        bookingWindowDays: '30',
        cancellationHours: '4',
        quotationExpiryDays: '7',
        inAppEnabled: true,
        emailEnabled: true,
        smsEnabled: true,
        whatsappEnabled: false,
        pushEnabled: true,
        invoicePrefix: 'WHYX-INV',
        cancellationPolicy:
          'Cancellation eligibility and refund amounts are evaluated from the booking service, schedule and payment state. Manual overrides require a reason and audit log.',
      },
    },
  });

  const notificationTemplates = [
    ['BOOKING_CREATED', 'Booking {{booking_reference}} received', 'Your WhyX service is scheduled for {{scheduled_at}}.'],
    ['PAYMENT_SUCCESSFUL', 'Payment received', 'Payment for {{booking_reference}} was received successfully.'],
    ['PAYMENT_FAILED', 'Payment needs attention', 'Payment for {{booking_reference}} was not completed.'],
    ['PROFESSIONAL_ASSIGNED', 'Professional assigned', '{{professional_name}} is assigned to {{booking_reference}}.'],
    ['TECHNICIAN_SCHEDULED', 'Visit scheduled', 'Your WhyX professional is scheduled for {{scheduled_at}}.'],
    ['TECHNICIAN_EN_ROUTE', 'Professional en route', 'Your WhyX professional is travelling to your service address.'],
    ['QUOTATION_RECEIVED', 'Request {{quote_reference}} received', 'We received your {{service_name}} quotation request.'],
    ['ADDITIONAL_INFORMATION_REQUESTED', 'More information requested', 'The WhyX team needs more information for {{quote_reference}}.'],
    ['QUOTATION_CREATED', 'Quotation ready', 'Your quotation {{quote_reference}} is ready to review.'],
    ['QUOTATION_REVISED', 'Quotation revised', 'A revised quotation is ready for {{quote_reference}}.'],
    ['QUOTATION_ACCEPTED', 'Quotation accepted', 'Your accepted quotation is being prepared for scheduling.'],
    ['QUOTATION_REJECTED', 'Quotation declined', 'Quotation {{quote_reference}} was declined.'],
    ['ADDITIONAL_WORK_APPROVAL_REQUESTED', 'Additional work approval', 'Review the additional work proposed for {{booking_reference}}.'],
    ['SERVICE_COMPLETED', 'Service completed', 'Service {{booking_reference}} is complete. Thank you for choosing WhyX.'],
    ['PAYMENT_OUTSTANDING', 'Payment outstanding', 'A balance remains outstanding for {{booking_reference}}.'],
    ['BOOKING_CANCELLED', 'Booking cancelled', 'Booking {{booking_reference}} has been cancelled.'],
    ['REFUND_UPDATED', 'Refund update', 'Your refund for {{booking_reference}} has been updated.'],
  ] as const;
  for (const [event, title, body] of notificationTemplates) {
    const key = `notification.template.${event}.${NotificationChannel.IN_APP}`;
    await prisma.systemSetting.upsert({
      where: { key },
      update: {},
      create: {
        key,
        description: `Notification template for ${event} on ${NotificationChannel.IN_APP}.`,
        value: { event, channel: NotificationChannel.IN_APP, title, body, active: true },
      },
    });
  }

  // Persist a compact but complete operational demo. These rows are real domain
  // records (not UI fixtures) and use stable references so re-running the seed is
  // safe. Relative schedules keep the operations dashboard meaningful every day.
  const customerSeeds = [
    {
      name: 'Development Customer',
      mobile: '9000000001',
      email: 'customer@whyx.local',
      label: 'Home',
      houseBuilding: '42, 2nd Main',
      locality: 'Kuvempunagar',
      pincode: '570012',
    },
    {
      name: 'Asha Rao',
      mobile: '9000000011',
      email: 'asha.rao@whyx.local',
      label: 'Home',
      houseBuilding: '18, Temple Road',
      locality: 'Vijayanagar',
      pincode: '570017',
    },
    {
      name: 'Meera Hegde',
      mobile: '9000000012',
      email: 'meera.hegde@whyx.local',
      label: 'Apartment',
      houseBuilding: 'B-304, Lakeview Residency',
      locality: 'Hebbal',
      pincode: '570016',
    },
    {
      name: 'Rohan Prasad',
      mobile: '9000000013',
      email: 'rohan.prasad@whyx.local',
      label: 'Home',
      houseBuilding: '7, Market Cross',
      locality: 'Mysuru Central',
      pincode: '570001',
    },
  ] as const;
  const pincodeByCode = new Map(pincodes.map((pincode) => [pincode.code, pincode]));
  const seededCustomers = new Map<string, typeof developmentCustomer>();
  const seededAddresses = new Map<string, Awaited<ReturnType<typeof prisma.customerAddress.create>>>();
  for (const input of customerSeeds) {
    const customer = input.mobile === developmentCustomer.mobile
      ? developmentCustomer
      : await prisma.customer.upsert({
          where: { mobile: input.mobile },
          update: {
            name: input.name,
            email: input.email,
            mobileVerified: true,
            status: AccountStatus.ACTIVE,
            deletedAt: null,
          },
          create: {
            name: input.name,
            mobile: input.mobile,
            email: input.email,
            mobileVerified: true,
            status: AccountStatus.ACTIVE,
          },
        });
    seededCustomers.set(input.mobile, customer);
    const currentAddress = await prisma.customerAddress.findFirst({
      where: { customerId: customer.id, label: input.label, deletedAt: null },
    });
    const addressData = {
      label: input.label,
      recipientName: input.name,
      mobile: input.mobile,
      houseBuilding: input.houseBuilding,
      street: null,
      landmark: null,
      locality: input.locality,
      city: 'Mysuru',
      state: 'Karnataka',
      pincode: input.pincode,
      isDefault: true,
      deletedAt: null,
    };
    const address = currentAddress
      ? await prisma.customerAddress.update({ where: { id: currentAddress.id }, data: addressData })
      : await prisma.customerAddress.create({ data: { customerId: customer.id, ...addressData } });
    seededAddresses.set(input.mobile, address);
  }

  const quoteCustomer = seededCustomers.get('9000000011')!;
  const quoteAddress = seededAddresses.get('9000000011')!;
  const furnitureService = await prisma.service.findUniqueOrThrow({
    where: { id: furnitureId },
    include: { customFields: true },
  });
  const quoteStorageKey = 'quote/2026/08/seed-furniture-damage.webp';
  const quoteRequest = await prisma.quoteRequest.upsert({
    where: { reference: 'WHYX-QR-SEED-001' },
    update: {
      customerId: quoteCustomer.id,
      serviceId: furnitureService.id,
      pincodeId: pincodeByCode.get(quoteAddress.pincode)!.id,
      addressSnapshot: {
        label: quoteAddress.label,
        recipientName: quoteAddress.recipientName,
        mobile: quoteAddress.mobile,
        houseBuilding: quoteAddress.houseBuilding,
        street: quoteAddress.street,
        landmark: quoteAddress.landmark,
        locality: quoteAddress.locality,
        city: quoteAddress.city,
        state: quoteAddress.state,
        pincode: quoteAddress.pincode,
      },
      serviceSnapshot: {
        serviceId: furnitureService.id,
        name: furnitureService.name,
        code: furnitureService.code,
        pricingType: furnitureService.pricingType,
        estimatedDurationMinutes: furnitureService.estimatedDurationMinutes,
      },
      status: QuoteRequestStatus.UNDER_REVIEW,
    },
    create: {
      reference: 'WHYX-QR-SEED-001',
      customerId: quoteCustomer.id,
      serviceId: furnitureService.id,
      pincodeId: pincodeByCode.get(quoteAddress.pincode)!.id,
      addressSnapshot: {
        label: quoteAddress.label,
        recipientName: quoteAddress.recipientName,
        mobile: quoteAddress.mobile,
        houseBuilding: quoteAddress.houseBuilding,
        street: quoteAddress.street,
        landmark: quoteAddress.landmark,
        locality: quoteAddress.locality,
        city: quoteAddress.city,
        state: quoteAddress.state,
        pincode: quoteAddress.pincode,
      },
      serviceSnapshot: {
        serviceId: furnitureService.id,
        name: furnitureService.name,
        code: furnitureService.code,
        pricingType: furnitureService.pricingType,
        estimatedDurationMinutes: furnitureService.estimatedDurationMinutes,
      },
      status: QuoteRequestStatus.UNDER_REVIEW,
    },
  });
  for (const field of furnitureService.customFields) {
    const value = field.fieldKey === 'repair_description'
      ? 'The dining chair backrest has separated from the frame and two joints are loose.'
      : field.fieldKey === 'dimensions'
        ? { lengthCm: 48, widthCm: 52, heightCm: 92 }
        : field.fieldKey === 'damage_photos'
          ? [quoteStorageKey]
          : null;
    await prisma.quoteRequestAnswer.upsert({
      where: { quoteRequestId_fieldId: { quoteRequestId: quoteRequest.id, fieldId: field.id } },
      update: { value },
      create: { quoteRequestId: quoteRequest.id, fieldId: field.id, value },
    });
  }
  const quoteImage = await readFile(resolve(process.cwd(), '../../assets/services/furniture-repairs.webp'));
  const quoteTarget = resolve(
    process.env.UPLOAD_DIR ?? resolve(process.cwd(), 'var', 'uploads'),
    quoteStorageKey,
  );
  await mkdir(dirname(quoteTarget), { recursive: true, mode: 0o750 });
  await writeFile(quoteTarget, quoteImage, { mode: 0o640 });
  await prisma.mediaAsset.upsert({
    where: { storageKey: quoteStorageKey },
    update: {
      purpose: MediaPurpose.QUOTE,
      mediaType: MediaType.IMAGE,
      mimeType: 'image/webp',
      extension: 'webp',
      sizeBytes: quoteImage.byteLength,
      checksumSha256: createHash('sha256').update(quoteImage).digest('hex'),
      uploaderType: ActorType.CUSTOMER,
      uploaderId: quoteCustomer.id,
      claimedByType: MediaClaimType.QUOTE_REQUEST,
      claimedById: quoteRequest.id,
      claimedAt: new Date(),
    },
    create: {
      storageKey: quoteStorageKey,
      purpose: MediaPurpose.QUOTE,
      mediaType: MediaType.IMAGE,
      mimeType: 'image/webp',
      extension: 'webp',
      sizeBytes: quoteImage.byteLength,
      checksumSha256: createHash('sha256').update(quoteImage).digest('hex'),
      uploaderType: ActorType.CUSTOMER,
      uploaderId: quoteCustomer.id,
      claimedByType: MediaClaimType.QUOTE_REQUEST,
      claimedById: quoteRequest.id,
      claimedAt: new Date(),
    },
  });
  const quoteHistory = [QuoteRequestStatus.SUBMITTED, QuoteRequestStatus.UNDER_REVIEW];
  for (const [index, toStatus] of quoteHistory.entries()) {
    const existing = await prisma.quotationStatusHistory.findFirst({
      where: { quoteRequestId: quoteRequest.id, toStatus },
    });
    const historyData = {
      fromStatus: index === 0 ? null : quoteHistory[index - 1]!,
      toStatus,
      actorType: index === 0 ? ActorType.CUSTOMER : ActorType.SYSTEM_USER,
      actorId: index === 0 ? quoteCustomer.id : adminUserId,
      reason: index === 0 ? 'Customer submitted request with damage evidence' : 'Seeded request ready for admin review',
    };
    if (existing) await prisma.quotationStatusHistory.update({ where: { id: existing.id }, data: historyData });
    else await prisma.quotationStatusHistory.create({ data: { quoteRequestId: quoteRequest.id, ...historyData } });
  }
  const initialQuoteMessage = 'Thank you. The damage photos are clear; our team is preparing the repair scope and warranty terms.';
  if (!(await prisma.quoteMessage.findFirst({ where: { quoteRequestId: quoteRequest.id, message: initialQuoteMessage } }))) {
    await prisma.quoteMessage.create({
      data: {
        quoteRequestId: quoteRequest.id,
        actorType: ActorType.SYSTEM_USER,
        actorId: adminUserId,
        message: initialQuoteMessage,
        attachments: [],
      },
    });
  }

  const now = new Date();
  const istOffsetMs = 330 * 60 * 1000;
  const shiftedNow = new Date(now.getTime() + istOffsetMs);
  const istStartMs = Date.UTC(
    shiftedNow.getUTCFullYear(),
    shiftedNow.getUTCMonth(),
    shiftedNow.getUTCDate(),
  ) - istOffsetMs;
  const atIstHour = (hour: number) => new Date(istStartMs + hour * 60 * 60 * 1000);
  const bookingSpecs = [
    { reference: 'WHYX-SR-SEED-001', mobile: '9000000011', serviceSlug: applianceServiceSlug, pincode: '570017', status: ServiceRequestStatus.AWAITING_ASSIGNMENT, hour: 9, employeeId: null, subtotalPaise: 34900, paymentStatus: PaymentStatus.CAPTURED },
    { reference: 'WHYX-SR-SEED-002', mobile: '9000000012', serviceSlug: 'full-home-cleaning', pincode: '570016', status: ServiceRequestStatus.ASSIGNED, hour: 11, employeeId: employee.id, subtotalPaise: 249900, paymentStatus: PaymentStatus.CAPTURED },
    { reference: 'WHYX-SR-SEED-003', mobile: '9000000013', serviceSlug: 'plumber-visit', pincode: '570001', status: ServiceRequestStatus.EN_ROUTE, hour: 13, employeeId: contractor.id, subtotalPaise: 29900, paymentStatus: PaymentStatus.CAPTURED },
    { reference: 'WHYX-SR-SEED-004', mobile: '9000000001', serviceSlug: 'electrician-visit', pincode: '570012', status: ServiceRequestStatus.WORK_IN_PROGRESS, hour: 15, employeeId: employee.id, subtotalPaise: 29900, paymentStatus: PaymentStatus.CAPTURED },
    { reference: 'WHYX-SR-SEED-005', mobile: '9000000012', serviceSlug: 'full-home-cleaning', pincode: '570016', status: ServiceRequestStatus.COMPLETED, hour: 17, employeeId: contractor.id, subtotalPaise: 349900, paymentStatus: PaymentStatus.CAPTURED },
    { reference: 'WHYX-SR-SEED-006', mobile: '9000000013', serviceSlug: applianceServiceSlug, pincode: '570001', status: ServiceRequestStatus.PAYMENT_PENDING, hour: 19, employeeId: null, subtotalPaise: 39900, paymentStatus: PaymentStatus.INITIATED },
  ] as const;
  for (const spec of bookingSpecs) {
    const customer = seededCustomers.get(spec.mobile)!;
    const address = seededAddresses.get(spec.mobile)!;
    const serviceId = services.get(spec.serviceSlug)!;
    const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
    const taxPaise = Math.round((spec.subtotalPaise * service.taxRateBps) / 10_000);
    const totalPaise = spec.subtotalPaise + taxPaise;
    const scheduledStart = atIstHour(spec.hour);
    const scheduledEnd = new Date(scheduledStart.getTime() + service.estimatedDurationMinutes * 60_000);
    const captured = spec.paymentStatus === PaymentStatus.CAPTURED;
    const booking = await prisma.serviceRequest.upsert({
      where: { reference: spec.reference },
      update: {
        customerId: customer.id,
        pincodeId: pincodeByCode.get(spec.pincode)!.id,
        source: ServiceRequestSource.ADMIN,
        status: spec.status,
        addressSnapshot: {
          label: address.label,
          recipientName: address.recipientName,
          mobile: address.mobile,
          houseBuilding: address.houseBuilding,
          locality: address.locality,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
        },
        scheduledStart,
        scheduledEnd,
        timezone: 'Asia/Kolkata',
        subtotalPaise: spec.subtotalPaise,
        discountPaise: 0,
        taxPaise,
        additionalWorkPaise: 0,
        grandTotalPaise: totalPaise,
        amountPaidPaise: captured ? totalPaise : 0,
        createdAt: new Date(Math.min(now.getTime() - 10 * 60 * 1000, scheduledStart.getTime() - 2 * 60 * 60 * 1000)),
      },
      create: {
        reference: spec.reference,
        idempotencyKey: `seed:${spec.reference}`,
        customerId: customer.id,
        pincodeId: pincodeByCode.get(spec.pincode)!.id,
        source: ServiceRequestSource.ADMIN,
        status: spec.status,
        addressSnapshot: {
          label: address.label,
          recipientName: address.recipientName,
          mobile: address.mobile,
          houseBuilding: address.houseBuilding,
          locality: address.locality,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
        },
        scheduledStart,
        scheduledEnd,
        timezone: 'Asia/Kolkata',
        subtotalPaise: spec.subtotalPaise,
        discountPaise: 0,
        taxPaise,
        additionalWorkPaise: 0,
        grandTotalPaise: totalPaise,
        amountPaidPaise: captured ? totalPaise : 0,
        createdAt: new Date(Math.min(now.getTime() - 10 * 60 * 1000, scheduledStart.getTime() - 2 * 60 * 60 * 1000)),
      },
    });
    const existingItem = await prisma.serviceRequestItem.findFirst({
      where: { serviceRequestId: booking.id, serviceCode: service.code },
    });
    const itemData = {
      catalogueServiceId: service.id,
      serviceName: service.name,
      serviceCode: service.code,
      quantity: 1,
      unitPricePaise: spec.subtotalPaise,
      taxRateBps: service.taxRateBps,
      lineSubtotalPaise: spec.subtotalPaise,
      lineTaxPaise: taxPaise,
      lineTotalPaise: totalPaise,
    };
    if (existingItem) await prisma.serviceRequestItem.update({ where: { id: existingItem.id }, data: itemData });
    else await prisma.serviceRequestItem.create({ data: { serviceRequestId: booking.id, ...itemData } });

    const existingHistory = await prisma.serviceRequestStatusHistory.findFirst({
      where: { serviceRequestId: booking.id, toStatus: spec.status },
    });
    const historyData = {
      fromStatus: null,
      toStatus: spec.status,
      actorType: ActorType.SYSTEM_USER,
      actorId: adminUserId,
      reason: 'Seeded operational workflow',
      createdAt: spec.status === ServiceRequestStatus.COMPLETED
        ? new Date(Math.min(now.getTime(), scheduledEnd.getTime()))
        : new Date(Math.min(now.getTime(), scheduledStart.getTime() - 30 * 60 * 1000)),
    };
    if (existingHistory) await prisma.serviceRequestStatusHistory.update({ where: { id: existingHistory.id }, data: historyData });
    else await prisma.serviceRequestStatusHistory.create({ data: { serviceRequestId: booking.id, ...historyData } });

    if (spec.employeeId) {
      const assignment = await prisma.serviceRequestAssignment.findFirst({ where: { serviceRequestId: booking.id } });
      const assignmentData = {
        employeeId: spec.employeeId,
        status: spec.status === ServiceRequestStatus.COMPLETED ? AssignmentStatus.COMPLETED : AssignmentStatus.ACTIVE,
        assignedByUserId: adminUserId,
        reason: 'Seeded skill and pincode match',
        acknowledgedAt: new Date(scheduledStart.getTime() - 45 * 60 * 1000),
        endedAt: spec.status === ServiceRequestStatus.COMPLETED ? scheduledEnd : null,
      };
      if (assignment) await prisma.serviceRequestAssignment.update({ where: { id: assignment.id }, data: assignmentData });
      else await prisma.serviceRequestAssignment.create({ data: { serviceRequestId: booking.id, ...assignmentData } });
    }

    const paymentReference = spec.reference.replace('WHYX-SR', 'WHYX-PAY');
    const payment = await prisma.payment.upsert({
      where: { reference: paymentReference },
      update: {
        serviceRequestId: booking.id,
        customerId: customer.id,
        amountPaise: totalPaise,
        provider: 'development',
        providerTransactionId: `seed-${spec.reference.toLowerCase()}`,
        method: captured ? PaymentMethod.UPI : PaymentMethod.ONLINE_GATEWAY,
        status: spec.paymentStatus,
        reconciliationStatus: captured ? ReconciliationStatus.MATCHED : ReconciliationStatus.PENDING,
        providerMetadata: { seeded: true },
      },
      create: {
        reference: paymentReference,
        serviceRequestId: booking.id,
        customerId: customer.id,
        amountPaise: totalPaise,
        provider: 'development',
        providerTransactionId: `seed-${spec.reference.toLowerCase()}`,
        method: captured ? PaymentMethod.UPI : PaymentMethod.ONLINE_GATEWAY,
        status: spec.paymentStatus,
        reconciliationStatus: captured ? ReconciliationStatus.MATCHED : ReconciliationStatus.PENDING,
        providerMetadata: { seeded: true },
      },
    });
    await prisma.paymentTransaction.upsert({
      where: { idempotencyKey: `seed-payment:${spec.reference}` },
      update: {
        paymentId: payment.id,
        fromStatus: PaymentStatus.PENDING,
        toStatus: spec.paymentStatus,
        amountPaise: totalPaise,
        providerTransactionId: `seed-${spec.reference.toLowerCase()}`,
      },
      create: {
        paymentId: payment.id,
        idempotencyKey: `seed-payment:${spec.reference}`,
        fromStatus: PaymentStatus.PENDING,
        toStatus: spec.paymentStatus,
        amountPaise: totalPaise,
        providerTransactionId: `seed-${spec.reference.toLowerCase()}`,
        metadata: { seeded: true },
      },
    });
  }

  const notificationSeeds = [
    { event: 'BOOKING_CONFIRMED', channel: NotificationChannel.IN_APP, title: 'Booking confirmed', body: 'Your WhyX visit has been confirmed.', status: NotificationStatus.READ },
    { event: 'PROFESSIONAL_ASSIGNED', channel: NotificationChannel.SMS, title: 'Professional assigned', body: 'A verified WhyX professional is assigned to your visit.', status: NotificationStatus.SENT },
    { event: 'QUOTE_UNDER_REVIEW', channel: NotificationChannel.EMAIL, title: 'Quotation request under review', body: 'Your evidence is being reviewed by the WhyX operations team.', status: NotificationStatus.SENT },
  ] as const;
  for (const notification of notificationSeeds) {
    let record = await prisma.notification.findFirst({ where: { event: notification.event, customerId: quoteCustomer.id } });
    if (!record) {
      record = await prisma.notification.create({
        data: {
          customerId: quoteCustomer.id,
          recipientId: quoteCustomer.id,
          actorType: ActorType.CUSTOMER,
          ...notification,
          sentAt: new Date(),
          readAt: notification.status === NotificationStatus.READ ? new Date() : null,
          payload: { seeded: true },
        },
      });
    }
    await prisma.notificationAttempt.upsert({
      where: { notificationId_attemptNumber: { notificationId: record.id, attemptNumber: 1 } },
      update: {},
      create: {
        notificationId: record.id,
        attemptNumber: 1,
        provider: notification.channel === NotificationChannel.IN_APP ? 'whyx-in-app' : `seed-${notification.channel.toLowerCase()}`,
        status: notification.status === NotificationStatus.READ ? NotificationStatus.SENT : notification.status,
        metadata: { seeded: true },
        completedAt: new Date(),
      },
    });
  }
  if (!(await prisma.auditLog.findFirst({ where: { action: 'SEED_OPERATIONAL_DATA_READY', entityId: 'whyx-seed-v1' } }))) {
    await prisma.auditLog.create({
      data: {
        userId: adminUserId,
        action: 'SEED_OPERATIONAL_DATA_READY',
        entityType: 'System',
        entityId: 'whyx-seed-v1',
        newValue: { bookings: bookingSpecs.length, quoteReference: quoteRequest.reference },
        ipAddress: '127.0.0.1',
        userAgent: 'WhyX idempotent database seed',
      },
    });
  }
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
