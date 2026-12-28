import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { catchError, from, mergeMap, throwError } from 'rxjs';
import { Request } from 'express';
import { audit, session } from './access';

@Injectable()
export class AuditFailureInterceptor implements NestInterceptor {
  intercept(context:ExecutionContext, next:CallHandler) {
    const req=context.switchToHttp().getRequest<Request>();
    return next.handle().pipe(catchError(error=>{
      if (!req.originalUrl.startsWith('/api/v1/admin/')) return throwError(()=>error);
      const module=(req.originalUrl.split('/')[4] || 'admin').replace(/[^a-z]/g,'').slice(0,30);
      return from((async()=>{let actor:number|null=null; try{actor=(await session(req)).id;}catch{} try{await audit(actor,'operation.failed',module,null,'failed',req,{status:Number(error?.status)||500,method:req.method});}catch{} })()).pipe(mergeMap(()=>throwError(()=>error)));
    }));
  }
}
