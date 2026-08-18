import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ActorType, MediaClaimType } from '../../generated/prisma';
import request = require('supertest');
import { ApiExceptionFilter } from '../common/filters/api-exception.filter';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ResponseEnvelopeInterceptor } from '../common/interceptors/response-envelope.interceptor';
import { environment } from '../config/env';
import { MediaController } from './media.controller';
import { MEDIA_STORAGE_PROVIDER, MediaStorageProvider } from './media-storage.provider';
import { MediaService } from './media.service';
import { MediaPurpose } from './media.types';
import { PrismaService } from '../prisma/prisma.service';

describe('MediaController HTTP contract', () => {
  let app: INestApplication;
  let accessToken: string;
  const storage: jest.Mocked<MediaStorageProvider> = {
    put: jest.fn().mockResolvedValue(undefined),
    get: jest.fn().mockResolvedValue(Buffer.alloc(0)),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const mediaAssetCreate = jest.fn().mockResolvedValue({ id: 'asset-1' });
  const mediaAssetFindUnique = jest.fn();
  const quoteRequestFindFirst = jest.fn();
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      controllers: [MediaController],
      providers: [
        MediaService,
        { provide: MEDIA_STORAGE_PROVIDER, useValue: storage },
        {
          provide: PrismaService,
          useValue: {
            customer: {
              findFirst: jest.fn().mockResolvedValue({ id: 'customer-1', mobile: '9000000000' }),
            },
            systemUser: { findFirst: jest.fn() },
            mediaAsset: { create: mediaAssetCreate, findUnique: mediaAssetFindUnique },
            quoteRequest: { findFirst: quoteRequestFindFirst },
            servicePhoto: { findUnique: jest.fn() },
          },
        },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new ApiExceptionFilter());
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    await app.init();

    accessToken = await moduleRef.get(JwtService).signAsync(
      {
        sub: 'customer-1',
        actorType: ActorType.CUSTOMER,
        mobile: '9000000000',
        roles: [],
        tokenType: 'access',
      },
      { secret: environment().accessSecret, expiresIn: 300 },
    );
  });

  afterAll(async () => app.close());

  beforeEach(() => {
    storage.put.mockClear();
    storage.get.mockClear();
    mediaAssetCreate.mockClear();
    mediaAssetFindUnique.mockReset();
    quoteRequestFindFirst.mockReset();
  });

  it('requires an authenticated bearer token', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/media/uploads')
      .field('purpose', MediaPurpose.QUOTE)
      .attach('file', png, { filename: 'kitchen.png', contentType: 'image/png' })
      .expect(401);

    expect(response.body).toMatchObject({
      success: false,
      error: { code: 'AUTH_TOKEN_REQUIRED' },
    });
    expect(storage.put).not.toHaveBeenCalled();
  });

  it('accepts exactly one valid multipart file and returns the standard envelope', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/media/uploads')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('purpose', MediaPurpose.QUOTE)
      .attach('file', png, { filename: 'kitchen.png', contentType: 'image/png' })
      .expect(201);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        storageKey: expect.stringMatching(/^quote\/\d{4}\/\d{2}\/.+\.png$/),
        purpose: MediaPurpose.QUOTE,
        mediaType: 'IMAGE',
        mimeType: 'image/png',
        extension: 'png',
        sizeBytes: png.length,
        checksumSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
      },
      meta: {},
    });
    expect(JSON.stringify(response.body)).not.toMatch(/\/Users\/|originalname|absolutePath/);
    expect(storage.put).toHaveBeenCalledTimes(1);
    expect(mediaAssetCreate).toHaveBeenCalledTimes(1);
  });

  it('rejects multiple file parts so clients must repeat the request', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/media/uploads')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('purpose', MediaPurpose.QUOTE)
      .attach('file', png, { filename: 'one.png', contentType: 'image/png' })
      .attach('file', png, { filename: 'two.png', contentType: 'image/png' })
      .expect(400);
    expect(storage.put).not.toHaveBeenCalled();
  });

  it('rejects PDFs outside DOCUMENT with a stable error code', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/media/uploads')
      .set('Authorization', `Bearer ${accessToken}`)
      .field('purpose', MediaPurpose.SERVICE_AFTER)
      .attach('file', Buffer.from('%PDF-1.7\n%%EOF'), {
        filename: 'evidence.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: 'MEDIA_PDF_PURPOSE_INVALID' },
    });
    expect(storage.put).not.toHaveBeenCalled();
  });

  it('serves authorized evidence as private nosniff binary content', async () => {
    mediaAssetFindUnique.mockResolvedValue({
      id: 'asset-1',
      storageKey: 'quote/2026/08/photo.png',
      mimeType: 'image/png',
      extension: 'png',
      sizeBytes: png.length,
      uploaderType: ActorType.CUSTOMER,
      uploaderId: 'customer-1',
      claimedByType: MediaClaimType.QUOTE_REQUEST,
      claimedById: 'quote-1',
    });
    quoteRequestFindFirst.mockResolvedValue({ id: 'quote-1' });
    storage.get.mockResolvedValueOnce(png);

    const response = await request(app.getHttpServer())
      .get('/api/v1/media/assets/asset-1/content')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.headers['content-type']).toMatch(/^image\/png/);
    expect(response.headers['cache-control']).toBe('private, max-age=300, no-transform');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-disposition']).toBe('inline; filename="asset-1.png"');
    expect(Buffer.from(response.body)).toEqual(png);
  });
});
