import { NotFoundException } from '@nestjs/common';
import { CatalogueAdminService } from './catalogue-admin.service';
import { SystemAdminService } from './system-admin.service';

describe('admin routed detail reads', () => {
  it('resolves a pricing option from its authoritative variant or add-on table', async () => {
    const prisma = {
      serviceVariant: { findUnique: jest.fn().mockResolvedValue({ id: 'variant-1', name: '2 BHK' }) },
      serviceAddon: { findUnique: jest.fn() },
    };
    const service = new CatalogueAdminService(prisma as never, {} as never);

    await expect(service.pricingOption('variant-1')).resolves.toMatchObject({ id: 'variant-1', type: 'VARIANT' });
    expect(prisma.serviceAddon.findUnique).not.toHaveBeenCalled();

    prisma.serviceVariant.findUnique.mockResolvedValueOnce(null);
    prisma.serviceAddon.findUnique.mockResolvedValueOnce({ id: 'addon-1', name: 'Balcony' });
    await expect(service.pricingOption('addon-1')).resolves.toMatchObject({ id: 'addon-1', type: 'ADD_ON' });
  });

  it('returns an explicit not-found error for an unknown pricing option', async () => {
    const prisma = {
      serviceVariant: { findUnique: jest.fn().mockResolvedValue(null) },
      serviceAddon: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    const service = new CatalogueAdminService(prisma as never, {} as never);
    await expect(service.pricingOption('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('loads notification delivery attempts and maps an audit event for full-page views', async () => {
    const prisma = {
      notification: {
        findUnique: jest.fn().mockResolvedValue({ id: 'notification-1', event: 'BOOKING_CREATED', attempts: [] }),
      },
      auditLog: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'audit-1',
          action: 'SYSTEM_USER_UPDATED',
          user: { roles: [{ role: { name: 'SUPER_ADMIN' } }] },
        }),
      },
    };
    const service = new SystemAdminService(prisma as never, {} as never, {} as never);

    await expect(service.notification('notification-1')).resolves.toMatchObject({ id: 'notification-1', attempts: [] });
    await expect(service.auditLog('audit-1')).resolves.toMatchObject({
      id: 'audit-1',
      actorRole: 'SUPER_ADMIN',
      summary: 'SYSTEM USER UPDATED',
    });
  });

  it('does not fabricate missing notification or audit details', async () => {
    const prisma = {
      notification: { findUnique: jest.fn().mockResolvedValue(null) },
      auditLog: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    const service = new SystemAdminService(prisma as never, {} as never, {} as never);
    await expect(service.notification('missing')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.auditLog('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
