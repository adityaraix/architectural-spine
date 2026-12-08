import { Module } from '@nestjs/common';
import { ProjectManagementController } from './project-management.controller';
import { ProjectManagementService } from './project-management.service';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';

@Module({
  controllers: [ProjectManagementController],
  providers: [ProjectManagementService, PrismaService]
})
export class ProjectManagementModule {}
