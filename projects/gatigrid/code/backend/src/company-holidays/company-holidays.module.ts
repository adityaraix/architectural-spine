import { Module } from '@nestjs/common';
import { CompanyHolidaysController } from './company-holidays.controller';
import { CompanyHolidaysService } from './company-holidays.service';
import { CSVImportService } from './csv-import.service';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';

@Module({
  controllers: [CompanyHolidaysController],
  providers: [CompanyHolidaysService, CSVImportService, PrismaService]
})
export class CompanyHolidaysModule {}
