import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '../../../generated/prisma';

interface StructuredHttpError {
  code?: string;
  message?: string | string[];
  details?: Record<string, unknown> | unknown[];
  error?: string;
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const mapped = this.mapException(exception);

    if (mapped.status >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl} failed`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(mapped.status).json({
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
        details: mapped.details,
      },
    });
  }

  private mapException(exception: unknown): {
    status: number;
    code: string;
    message: string;
    details: Record<string, unknown> | unknown[];
  } {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return {
          status: HttpStatus.CONFLICT,
          code: 'RESOURCE_CONFLICT',
          message: 'A resource with the supplied unique value already exists.',
          details: { target: exception.meta?.target ?? [] },
        };
      }
      if (exception.code === 'P2025') {
        return {
          status: HttpStatus.NOT_FOUND,
          code: 'RESOURCE_NOT_FOUND',
          message: 'The requested resource was not found.',
          details: {},
        };
      }
      if (exception.code === 'P2022') {
        return {
          status: HttpStatus.SERVICE_UNAVAILABLE,
          code: 'DATABASE_SCHEMA_OUT_OF_DATE',
          message: 'The database schema is out of date. Run the latest migrations and retry.',
          details: { column: exception.meta?.column ?? null },
        };
      }
    }

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const structured: StructuredHttpError =
        typeof body === 'string' ? { message: body } : (body as StructuredHttpError);
      const rawMessage = structured.message ?? exception.message;
      const validationMessages = Array.isArray(rawMessage) ? rawMessage : undefined;
      return {
        status: exception.getStatus(),
        code:
          structured.code ??
          (validationMessages ? 'VALIDATION_FAILED' : this.defaultCode(exception.getStatus())),
        message:
          validationMessages
            ? 'Request validation failed.'
            : typeof rawMessage === 'string'
              ? rawMessage
              : 'Request failed.',
        details: structured.details ?? (validationMessages ? { violations: validationMessages } : {}),
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
      details: {},
    };
  }

  private defaultCode(status: number): string {
    const code = HttpStatus[status];
    return typeof code === 'string' ? code : 'HTTP_ERROR';
  }
}
