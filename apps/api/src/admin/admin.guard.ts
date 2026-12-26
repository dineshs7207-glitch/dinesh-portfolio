import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AdminService } from './admin.service';

export const COOKIE = 'admin';
export const tokenOf = (request: Request) => request.headers.cookie?.split(/; */).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

/** Only the signed-in owner gets past this. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly admin: AdminService) {}

  async canActivate(context: ExecutionContext) {
    if (await this.admin.session(tokenOf(context.switchToHttp().getRequest<Request>()))) return true;
    throw new UnauthorizedException('Please sign in again.');
  }
}
