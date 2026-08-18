import { Injectable } from '@nestjs/common';

export interface PricedAddonInput {
  id: string;
  addonId: string;
  name: string;
  quantity: number;
  unitPricePaise: number;
  taxRateBps: number;
}

export interface PricedLineInput {
  id: string;
  serviceId: string;
  serviceName: string;
  variantId: string | null;
  variantName: string | null;
  quantity: number;
  unitPricePaise: number;
  taxRateBps: number;
  addOns: PricedAddonInput[];
}

export interface CalculatedLine extends PricedLineInput {
  addOns: Array<PricedAddonInput & { subtotalPaise: number; taxPaise: number; totalPaise: number }>;
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
}

export interface CalculatedCart {
  items: CalculatedLine[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
}

@Injectable()
export class CartPricingService {
  calculate(lines: PricedLineInput[], discountPaise = 0): CalculatedCart {
    if (!Number.isSafeInteger(discountPaise) || discountPaise < 0) {
      throw new Error('discountPaise must be a non-negative safe integer');
    }
    const items = lines.map((line) => this.calculateLine(line));
    const subtotalPaise = items.reduce((sum, item) => sum + item.subtotalPaise, 0);
    const boundedDiscount = Math.min(discountPaise, subtotalPaise);
    const taxPaise = items.reduce((sum, item) => sum + item.taxPaise, 0);
    return {
      items,
      subtotalPaise,
      discountPaise: boundedDiscount,
      taxPaise,
      grandTotalPaise: subtotalPaise - boundedDiscount + taxPaise,
    };
  }

  calculateLine(line: PricedLineInput): CalculatedLine {
    this.assertMoney(line.unitPricePaise);
    this.assertQuantity(line.quantity);
    const serviceSubtotal = line.unitPricePaise * line.quantity;
    const serviceTax = this.tax(serviceSubtotal, line.taxRateBps);
    const addOns = line.addOns.map((addon) => {
      this.assertMoney(addon.unitPricePaise);
      this.assertQuantity(addon.quantity);
      const subtotalPaise = addon.unitPricePaise * addon.quantity * line.quantity;
      const taxPaise = this.tax(subtotalPaise, addon.taxRateBps);
      return { ...addon, subtotalPaise, taxPaise, totalPaise: subtotalPaise + taxPaise };
    });
    const addonSubtotal = addOns.reduce((sum, addon) => sum + addon.subtotalPaise, 0);
    const addonTax = addOns.reduce((sum, addon) => sum + addon.taxPaise, 0);
    const subtotalPaise = serviceSubtotal + addonSubtotal;
    const taxPaise = serviceTax + addonTax;
    return {
      ...line,
      addOns,
      subtotalPaise,
      discountPaise: 0,
      taxPaise,
      grandTotalPaise: subtotalPaise + taxPaise,
    };
  }

  private tax(amountPaise: number, taxRateBps: number): number {
    if (!Number.isSafeInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 10_000) {
      throw new Error('taxRateBps must be between 0 and 10000');
    }
    return Math.round((amountPaise * taxRateBps) / 10_000);
  }

  private assertMoney(value: number): void {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Money must be a non-negative safe integer in paise');
  }

  private assertQuantity(value: number): void {
    if (!Number.isSafeInteger(value) || value < 1) throw new Error('Quantity must be a positive safe integer');
  }
}
