import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import { mediaMaxFileSizeBytes } from './media.config';
import { UploadMediaDto } from './media.dto';
import { MediaService } from './media.service';
import { MediaPurpose, UploadedMediaFile } from './media.types';

@ApiTags('Media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('uploads')
  @ApiOperation({ summary: 'Upload one validated private media file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['purpose', 'file'],
      properties: {
        purpose: { type: 'string', enum: Object.values(MediaPurpose) },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiCreatedResponse({ description: 'A provider-neutral storage key and verified file metadata.' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { files: 1, fileSize: mediaMaxFileSizeBytes(), fields: 1 },
    }),
  )
  upload(
    @CurrentUser() principal: AuthPrincipal,
    @Body() dto: UploadMediaDto,
    @UploadedFile() file?: UploadedMediaFile,
  ) {
    return this.media.upload(principal, dto.purpose, file);
  }

  @Get('assets/:assetId/content')
  @ApiOperation({ summary: 'Read one authorized private media asset' })
  async content(
    @CurrentUser() principal: AuthPrincipal,
    @Param('assetId') assetId: string,
    @Res() response: Response,
  ): Promise<void> {
    const content = await this.media.content(principal, assetId);
    const safeFilename = `${assetId}.${content.extension}`;
    response.set({
      'Content-Type': content.mimeType,
      'Content-Length': String(content.bytes.length),
      'Content-Disposition': `inline; filename="${safeFilename}"`,
      'Cache-Control': 'private, max-age=300, no-transform',
      'X-Content-Type-Options': 'nosniff',
    });
    response.send(content.bytes);
  }
}
