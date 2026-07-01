import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
  timestamp: string;
  path: string;
  requestId?: string;
}

/**
 * Wraps every successful response in a consistent envelope so clients
 * always get { success, data, meta, timestamp, path }.
 * If the handler already returned a paginated { data, meta } shape,
 * the meta is preserved at the top level.
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiEnvelope<T>> {
    const req = context.switchToHttp().getRequest<Request>();
    return next.handle().pipe(
      map((payload: any) => {
        const hasMeta =
          payload && typeof payload === 'object' && 'data' in payload && 'meta' in payload;
        return {
          success: true as const,
          data: hasMeta ? payload.data : payload,
          ...(hasMeta ? { meta: payload.meta } : {}),
          timestamp: new Date().toISOString(),
          path: req.originalUrl,
          requestId: (req as any).id,
        };
      }),
    );
  }
}
