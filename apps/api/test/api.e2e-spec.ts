import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { ApiExceptionFilter } from '../src/common/filters/api-exception.filter';
import { ResponseEnvelopeInterceptor } from '../src/common/interceptors/response-envelope.interceptor';
import { HealthController } from '../src/health/health.controller';
import { CartController } from '../src/cart/cart.controller';
import { CartService } from '../src/cart/cart.service';

describe('WhyX HTTP contract (integration)', () => {
  let app: INestApplication;
  const cart = {
    get: jest.fn().mockResolvedValue({ token: 'cart-token', items: [], grandTotalPaise: 0 }),
    add: jest.fn().mockResolvedValue({
      token: 'cart-token',
      pincode: '570001',
      subtotalPaise: 29_900,
      taxPaise: 5_382,
      grandTotalPaise: 35_282,
      items: [{ serviceId: 'service-1', quantity: 1, unitPricePaise: 29_900 }],
    }),
    update: jest.fn(),
    remove: jest.fn(),
    replace: jest.fn().mockResolvedValue({
      token: 'cart-token',
      pincode: '570001',
      subtotalPaise: 29_900,
      taxPaise: 5_382,
      grandTotalPaise: 35_282,
      items: [{ serviceId: 'service-1', quantity: 1, unitPricePaise: 29_900 }],
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController, CartController],
      providers: [{ provide: CartService, useValue: cart }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new ApiExceptionFilter());
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    await app.init();
  });

  afterAll(async () => app.close());

  it('wraps successful responses in the versioned standard envelope', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(response.body).toEqual({
      success: true,
      data: expect.objectContaining({ status: 'ok', service: 'whyx-api' }),
      meta: {},
    });
  });

  it('accepts an anonymous cart request and returns only server-authoritative totals', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .set('X-Cart-Token', 'cart-token')
      .send({ serviceId: 'service-1', quantity: 1, pincode: '570001', addOns: [] })
      .expect(201);
    expect(cart.add).toHaveBeenCalledWith(
      'cart-token',
      undefined,
      expect.objectContaining({ serviceId: 'service-1', quantity: 1, pincode: '570001' }),
    );
    expect(response.body).toMatchObject({
      success: true,
      data: { subtotalPaise: 29_900, taxPaise: 5_382, grandTotalPaise: 35_282 },
    });
  });

  it('uses the standard error envelope for DTO validation and rejects client price fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/cart/items')
      .send({ serviceId: 'service-1', quantity: 0, pincode: 'bad', unitPricePaise: 1 })
      .expect(400);
    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Request validation failed.',
        details: { violations: expect.any(Array) },
      },
    });
  });

  it('atomically replaces checkout cart lines without accepting client prices', async () => {
    const response = await request(app.getHttpServer())
      .put('/api/v1/cart/items')
      .set('X-Cart-Token', 'cart-token')
      .send({
        pincode: '570001',
        items: [{ serviceId: 'service-1', quantity: 1, addOns: [] }],
      })
      .expect(200);
    expect(cart.replace).toHaveBeenCalledWith(
      'cart-token',
      undefined,
      expect.objectContaining({ pincode: '570001', items: [expect.objectContaining({ serviceId: 'service-1' })] }),
    );
    expect(response.body).toMatchObject({ success: true, data: { grandTotalPaise: 35_282 } });

    await request(app.getHttpServer())
      .put('/api/v1/cart/items')
      .send({ pincode: '570001', items: [{ serviceId: 'service-1', quantity: 1, unitPricePaise: 1 }] })
      .expect(400);
  });
});
