import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { CompanyHolidaysDto } from './dto/company-holiday.dto';
import { HolidayData, getHolidaysForYear, getAvailableYears } from './data/indian-holidays';
import { CSVImportService, CSVImportResult } from './csv-import.service';

export interface BulkImportResponse {
    message: string;
    imported: number;
    skipped: number;
    duplicates: string[];
}

@Injectable()
export class CompanyHolidaysService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly csvImportService: CSVImportService
    ) {}


    async createHoliday(userId : string, dto : CompanyHolidaysDto){
        const member = await this.prisma.companyMember.findFirst({
            where : {
                userId
            }
        })

        if(!member){
            throw new BadRequestException("member not found")
        }

        const holiday = await this.prisma.companyHoliday.create({
            data : {
                name : dto.name,
                date : new Date(dto.date),
                companyId : member.companyId
            }
        })

        return {message : 'Holiday Created successfully', data : holiday};
    }


    async getAllHolidays(userId : string){
        const member = await this.prisma.companyMember.findFirst({
            where : {
                userId
            }
        })

        if(!member){
            throw new BadRequestException("member not found")
        }

        const holidays = await this.prisma.companyHoliday.findMany({
            where : {
                companyId : member.companyId
            }
        })

        return holidays

    }

    async updateHoliday(userId : string, dto: CompanyHolidaysDto, holidayId : string){
        const member = await this.prisma.companyMember.findFirst({
            where : {
                userId
            }
        })

        if(!member){
            throw new BadRequestException("member not found")
        }

        const existingHoliday = await this.prisma.companyHoliday.findFirst({
            where: {
            id: holidayId,
            companyId: member.companyId,
            },
        });

        if (!existingHoliday) {
            throw new BadRequestException('Holiday not found');
        }

        const holiday = await this.prisma.companyHoliday.update({
            where: { id: holidayId }, // ✅ only unique field
            data: {
            name: dto.name,
            date: dto.date,
            },
        });

        return {
            message: 'Holiday updated successfully',
            data: holiday,
        };

    }


    async deleteHoliday(userId : string, id : string){
        const member = await this.prisma.companyMember.findFirst({
            where : {
                userId
            }
        })

        if(!member){
            throw new BadRequestException("member not found")
        }

        const holiday = await this.prisma.companyHoliday.findFirst({
            where: {
            id,
            companyId: member.companyId,
            },
        });

        if (!holiday) {
            throw new BadRequestException('Holiday not found');
        }

        // Delete associated attendance records for this holiday
        // This ensures the holiday is removed from the attendance calendar
        await this.prisma.dailyAttendance.deleteMany({
            where: {
                companyId: member.companyId,
                date: holiday.date,
                status: 'HOLIDAY'
            }
        });

        const deleted = await this.prisma.companyHoliday.delete({
            where : {
                id,
                companyId : member.companyId,
            }
        })
        return {message : 'Holiday deleted successfully', data : deleted};
    }

    async bulkImportHolidays(userId: string, holidays: HolidayData[]): Promise<BulkImportResponse> {
        try {
            const member = await this.prisma.companyMember.findFirst({
                where: { userId }
            });

            if (!member) {
                throw new BadRequestException("Member not found");
            }

            // Get existing holidays for this company
            const existingHolidays = await this.prisma.companyHoliday.findMany({
                where: { companyId: member.companyId }
            });

            // Create a set of existing holiday dates for quick lookup
            const existingHolidayDates = new Set(
                existingHolidays.map(h => {
                    // Normalize date to YYYY-MM-DD format for comparison
                    const dateStr = h.date.toISOString().split('T')[0];
                    return dateStr;
                })
            );

            const duplicates: string[] = [];
            const toImport: HolidayData[] = [];

            // Filter out duplicates based on date only (matching the DB constraint)
            for (const holiday of holidays) {
                if (existingHolidayDates.has(holiday.date)) {
                    duplicates.push(holiday.name);
                } else {
                    toImport.push(holiday);
                }
            }

            // Bulk create new holidays
            let imported = 0;
            if (toImport.length > 0) {
                // Use individual creates to handle any remaining constraint issues
                for (const holiday of toImport) {
                    try {
                        await this.prisma.companyHoliday.create({
                            data: {
                                name: holiday.name,
                                date: new Date(holiday.date + 'T00:00:00.000Z'),
                                companyId: member.companyId
                            }
                        });
                        imported++;
                    } catch (error) {
                        // If individual create fails, add to duplicates
                        duplicates.push(holiday.name);
                    }
                }
            }

            return {
                message: `Bulk import completed. ${imported} holidays imported, ${duplicates.length} duplicates skipped.`,
                imported,
                skipped: duplicates.length,
                duplicates
            };
        } catch (error) {
            console.error('Bulk import error:', error);
            throw new BadRequestException(`Bulk import failed: ${error.message}`);
        }
    }

    async getHolidaysForYear(year: number): Promise<HolidayData[]> {
        return getHolidaysForYear(year);
    }

    async getAvailableYears(): Promise<number[]> {
        return getAvailableYears();
    }

    // Legacy method for backward compatibility
    async get2026Holidays(): Promise<HolidayData[]> {
        return this.getHolidaysForYear(2026);
    }

    // CSV Import Methods
    async importHolidaysFromCSV(userId: string, csvContent: string): Promise<CSVImportResult> {
        return this.csvImportService.importHolidaysFromCSV(userId, csvContent);
    }

    async generateSampleCSV(): Promise<string> {
        return this.csvImportService.generateSampleCSV();
    }


}
