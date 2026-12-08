import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards, Query, UseInterceptors, UploadedFile, Res } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CompanyRole } from '@prisma/client';
import { Roles } from 'src/common/decorators/roles.decorators';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.gaurd';
import { CompanyHolidaysDto } from './dto/company-holiday.dto';
import { CompanyHolidaysService } from './company-holidays.service';
import { HolidayData } from './data/indian-holidays';

@Controller('company-holidays')
@UseGuards(JwtAuthGuard,RolesGuard)
export class CompanyHolidaysController {

    constructor(private readonly companyHolidaysService : CompanyHolidaysService){}

    @Post()
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    createHoliday(@Req() req: any,@Body() dto : CompanyHolidaysDto){
        const userId = req.user.userId;
        return this.companyHolidaysService.createHoliday(userId,dto)
    }

    @Get()
    getHolidays(@Req() req : any){
        const userId = req.user.userId;
        return this.companyHolidaysService.getAllHolidays(userId)
    }

    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    @Put("/:id")
    updateHoliday(@Req() req : any, @Body() dto : CompanyHolidaysDto, @Param('id') id :string){
        const userId = req.user.userId;
        return this.companyHolidaysService.updateHoliday(userId,dto,id)
    }

    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    @Delete("/:id")
    deleteHoliday(@Req() req: any, @Param('id') id : string){
        const userId = req.user.userId;
        return this.companyHolidaysService.deleteHoliday(userId,id)
    }

    @Post('bulk-import')
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    bulkImportHolidays(@Req() req: any, @Body() body: { holidays: HolidayData[] }) {
        const userId = req.user.userId;
        return this.companyHolidaysService.bulkImportHolidays(userId, body.holidays);
    }

    // Get holidays for a specific year
    @Get('holidays/:year')
    getHolidaysForYear(@Param('year') year: string) {
        const yearNum = parseInt(year, 10);
        if (isNaN(yearNum)) {
            throw new Error('Invalid year parameter');
        }
        return this.companyHolidaysService.getHolidaysForYear(yearNum);
    }

    // Get all available years
    @Get('available-years')
    getAvailableYears() {
        return this.companyHolidaysService.getAvailableYears();
    }

    // Legacy endpoint for backward compatibility
    @Get('2026-holidays')
    get2026Holidays() {
        return this.companyHolidaysService.get2026Holidays();
    }

    // CSV Import/Export endpoints
    @Post('csv-import')
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    @UseInterceptors(FileInterceptor('file'))
    async importHolidaysFromCSV(
        @Req() req: any,
        @UploadedFile() file: any
    ) {
        if (!file) {
            throw new Error('No file uploaded');
        }

        const csvContent = file.buffer.toString('utf-8');
        const userId = req.user.userId;
        
        return this.companyHolidaysService.importHolidaysFromCSV(userId, csvContent);
    }

    @Get('sample-csv')
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    async downloadSampleCSV(@Res() res: Response) {
        const csvContent = await this.companyHolidaysService.generateSampleCSV();
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="holiday-template.csv"');
        res.send(csvContent);
    }
}
