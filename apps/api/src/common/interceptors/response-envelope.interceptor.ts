import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ResponsePayload<T> {
  data: T;
  meta?: Record<string, unknown>;
}

function isPayload<T>(value: unknown): value is ResponsePayload<T> {
  return Boolean(
    value &&
      typeof value === 'object' &&
      Object.prototype.hasOwnProperty.call(value, 'data'),
  );
}

@Injectable()
export class ResponseEnvelopeInterceptor<T>
  implements NestInterceptor<T, { success: true; data: T; meta: Record<string, unknown> }>
{
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<{
    success: true;
    data: T;
    meta: Record<string, unknown>;
  }> {
    return next.handle().pipe(
      map((body: unknown) => {
        if (isPayload<T>(body)) {
          return { success: true as const, data: body.data, meta: body.meta ?? {} };
        }
        return { success: true as const, data: body as T, meta: {} };
      }),
    );
  }
}
