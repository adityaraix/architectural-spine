import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { AuthenticatedRequest } from '../types/request-context';
import { RecordStatus } from '@prisma/client';

@Injectable()
export class CompanyContextGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

 async canActivate(context: ExecutionContext): Promise<boolean> {
  const request = context.switchToHttp().getRequest();

  if (!request.user || !request.user.userID) {
    throw new ForbiddenException('User missing');
  }

  const membership = await this.prisma.companyMember.findFirst({
    where: {
      userId: request.user.userID,
      status: RecordStatus.ACTIVE,
    },
  });

  if (!membership) {
    throw new ForbiddenException('No active company membership');
  }

  request.user.companyId = membership.companyId;
  request.user.companyMemberId = membership.id;
  request.user.companyRole = membership.role;

  return true;
}
}
