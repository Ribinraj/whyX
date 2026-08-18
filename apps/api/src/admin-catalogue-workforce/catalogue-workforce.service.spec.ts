import { BadRequestException, ConflictException } from '@nestjs/common';
import { PricingType } from '../../generated/prisma';
import { AuditService } from '../admin/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogueWorkforceService } from './catalogue-workforce.service';

function subject(prisma: Record<string, unknown>) {
  const audit = { record: jest.fn() } as unknown as AuditService;
  return { service: new CatalogueWorkforceService(prisma as unknown as PrismaService, audit), audit };
}

describe('CatalogueWorkforceService', () => {
  it('requires a server-authoritative paise price for fixed services', async () => {
    const prisma = { service: { findFirst: jest.fn().mockResolvedValue({ id: 'service-1', pricingType: PricingType.CUSTOM_QUOTE, basePricePaise: null }) } };
    const { service } = subject(prisma);
    await expect(service.updateService('admin-1', 'service-1', { pricingType: PricingType.FIXED })).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'FIXED_SERVICE_BASE_PRICE_REQUIRED' }),
    });
    expect(prisma.service.findFirst).toHaveBeenCalled();
  });

  it('normalizes a full variant and rejects duplicate codes before writing', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'variant-1', serviceId: 'service-1', code: 'TWO_BHK' });
    const findUnique = jest.fn().mockResolvedValueOnce(null);
    const prisma = {
      service: { findFirst: jest.fn().mockResolvedValue({ id: 'service-1' }) },
      serviceVariant: { findUnique, create },
    };
    const { service, audit } = subject(prisma);
    await service.createVariant('admin-1', 'service-1', {
      name: ' 2 BHK ', code: 'two_bhk', pricePaise: 449900,
    });
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ name: '2 BHK', code: 'TWO_BHK', pricePaise: 449900 }) });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'SERVICE_VARIANT_CREATED' }));

    findUnique.mockResolvedValueOnce({ id: 'variant-existing' });
    await expect(service.createVariant('admin-1', 'service-1', {
      name: 'Duplicate', code: 'TWO_BHK', pricePaise: 100,
    })).rejects.toBeInstanceOf(ConflictException);
  });

  it('atomically maps selected services and their parent categories to a pincode', async () => {
    const categoryUpsert = jest.fn();
    const serviceUpsert = jest.fn();
    const tx = {
      pincode: { update: jest.fn() },
      categoryServiceability: { updateMany: jest.fn(), upsert: categoryUpsert },
      serviceServiceability: { updateMany: jest.fn(), upsert: serviceUpsert },
    };
    const pincodeFindUnique = jest.fn()
      .mockResolvedValueOnce({ id: 'pin-1', categories: [], services: [] })
      .mockResolvedValueOnce({ id: 'pin-1', code: '570001', active: true, city: {}, categories: [], services: [], _count: {} });
    const categoryFindMany = jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    const serviceFindMany = jest.fn()
      .mockResolvedValueOnce([{ id: 'service-1', categoryId: 'category-parent' }])
      .mockResolvedValueOnce([]);
    const prisma = {
      pincode: { findUnique: pincodeFindUnique },
      category: { findMany: categoryFindMany },
      service: { findMany: serviceFindMany },
      city: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn((operation: (client: typeof tx) => unknown) => operation(tx)),
    };
    const { service, audit } = subject(prisma);
    await service.updatePincodeMappings('admin-1', 'pin-1', { categoryIds: [], serviceIds: ['service-1'] });
    expect(categoryUpsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { categoryId_pincodeId: { categoryId: 'category-parent', pincodeId: 'pin-1' } },
    }));
    expect(serviceUpsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { serviceId_pincodeId: { serviceId: 'service-1', pincodeId: 'pin-1' } },
    }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'PINCODE_MAPPINGS_UPDATED' }));
  });

  it('rejects inactive skill mappings before changing employee capabilities', async () => {
    const prisma = {
      employee: { findFirst: jest.fn().mockResolvedValue({ id: 'employee-1' }) },
      skill: { findMany: jest.fn().mockResolvedValue([]) },
      service: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(),
    };
    const { service } = subject(prisma);
    await expect(service.updateEmployeeMappings('admin-1', 'employee-1', { skillIds: ['inactive-skill'], serviceIds: [] })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
