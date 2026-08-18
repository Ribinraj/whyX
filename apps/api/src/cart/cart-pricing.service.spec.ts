import { CartPricingService } from './cart-pricing.service';

describe('CartPricingService', () => {
  const service = new CartPricingService();

  it('calculates service, add-on, tax, discount and grand totals in integer paise', () => {
    const result = service.calculate(
      [
        {
          id: 'line-1',
          serviceId: 'service-1',
          serviceName: 'Home cleaning',
          variantId: 'variant-1',
          variantName: '2 BHK',
          quantity: 2,
          unitPricePaise: 10_000,
          taxRateBps: 1_800,
          addOns: [
            {
              id: 'selection-1',
              addonId: 'addon-1',
              name: 'Kitchen clean',
              quantity: 2,
              unitPricePaise: 5_000,
              taxRateBps: 1_200,
            },
          ],
        },
      ],
      1_000,
    );

    expect(result).toMatchObject({
      subtotalPaise: 40_000,
      discountPaise: 1_000,
      taxPaise: 6_000,
      grandTotalPaise: 45_000,
    });
    expect(result.items[0]).toMatchObject({
      subtotalPaise: 40_000,
      taxPaise: 6_000,
      grandTotalPaise: 46_000,
    });
    expect(result.items[0].addOns[0]).toMatchObject({
      subtotalPaise: 20_000,
      taxPaise: 2_400,
      totalPaise: 22_400,
    });
    for (const amount of [result.subtotalPaise, result.taxPaise, result.grandTotalPaise]) {
      expect(Number.isSafeInteger(amount)).toBe(true);
    }
  });

  it('caps a discount at the subtotal and never creates a negative total', () => {
    const result = service.calculate(
      [
        {
          id: 'line-1',
          serviceId: 'service-1',
          serviceName: 'Visit',
          variantId: null,
          variantName: null,
          quantity: 1,
          unitPricePaise: 299,
          taxRateBps: 0,
          addOns: [],
        },
      ],
      10_000,
    );
    expect(result.discountPaise).toBe(299);
    expect(result.grandTotalPaise).toBe(0);
  });

  it('rejects floating point money and invalid tax rates', () => {
    expect(() =>
      service.calculate([
        {
          id: 'line',
          serviceId: 'service',
          serviceName: 'Invalid',
          variantId: null,
          variantName: null,
          quantity: 1,
          unitPricePaise: 10.5,
          taxRateBps: 1_800,
          addOns: [],
        },
      ]),
    ).toThrow('Money must be a non-negative safe integer in paise');

    expect(() =>
      service.calculate([
        {
          id: 'line',
          serviceId: 'service',
          serviceName: 'Invalid',
          variantId: null,
          variantName: null,
          quantity: 1,
          unitPricePaise: 100,
          taxRateBps: 10_001,
          addOns: [],
        },
      ]),
    ).toThrow('taxRateBps must be between 0 and 10000');
  });
});
