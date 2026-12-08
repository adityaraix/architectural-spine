import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';

export interface CSVHolidayData {
  name: string;
  date: string;
  year?: number;
  isOptional?: boolean;
  description?: string;
}

export interface CSVImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: string[];
  duplicates: string[];
  summary: {
    totalRows: number;
    validRows: number;
    invalidRows: number;
  };
}

@Injectable()
export class CSVImportService {
  constructor(private readonly prisma: PrismaService) {}

  async importHolidaysFromCSV(
    userId: string,
    csvContent: string
  ): Promise<CSVImportResult> {
    try {
      // Get user's company
      const member = await this.prisma.companyMember.findFirst({
        where: { userId }
      });

      if (!member) {
        throw new BadRequestException("Member not found");
      }

      // Parse CSV content
      const holidays = this.parseCSV(csvContent);
      
      // Validate and process holidays
      const result = await this.processHolidays(member.companyId, holidays);
      
      return result;
    } catch (error) {
      throw new BadRequestException(`CSV import failed: ${error.message}`);
    }
  }

  private parseCSV(csvContent: string): CSVHolidayData[] {
    const lines = csvContent.trim().split('\n');
    
    if (lines.length < 2) {
      throw new BadRequestException('CSV must have at least a header row and one data row');
    }

    // Parse header
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    // Validate required headers
    const requiredHeaders = ['name', 'date'];
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
    
    if (missingHeaders.length > 0) {
      throw new BadRequestException(
        `Missing required CSV headers: ${missingHeaders.join(', ')}. Required: name, date`
      );
    }

    // Parse data rows
    const holidays: CSVHolidayData[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue; // Skip empty lines
      
      const values = this.parseCSVLine(line);
      
      if (values.length !== headers.length) {
        throw new BadRequestException(
          `Row ${i + 1}: Expected ${headers.length} columns, got ${values.length}`
        );
      }

      const holiday: Partial<CSVHolidayData> = {};
      
      headers.forEach((header, index) => {
        const value = values[index]?.trim();
        
        switch (header) {
          case 'name':
            holiday.name = value;
            break;
          case 'date':
            holiday.date = value;
            break;
          case 'year':
            holiday.year = value ? parseInt(value, 10) : undefined;
            break;
          case 'isoptional':
          case 'optional':
            holiday.isOptional = this.parseBoolean(value);
            break;
          case 'description':
            holiday.description = value;
            break;
        }
      });

      holidays.push(holiday as CSVHolidayData);
    }

    return holidays;
  }

  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current);
    return result;
  }

  private parseBoolean(value: string): boolean {
    if (!value) return false;
    const lower = value.toLowerCase();
    return ['true', '1', 'yes', 'y'].includes(lower);
  }

  private async processHolidays(
    companyId: string,
    holidays: CSVHolidayData[]
  ): Promise<CSVImportResult> {
    const result: CSVImportResult = {
      success: true,
      imported: 0,
      skipped: 0,
      errors: [],
      duplicates: [],
      summary: {
        totalRows: holidays.length,
        validRows: 0,
        invalidRows: 0,
      }
    };

    // Get existing holidays for duplicate detection
    const existingHolidays = await this.prisma.companyHoliday.findMany({
      where: { companyId }
    });

    const existingDates = new Set(
      existingHolidays.map(h => h.date.toISOString().split('T')[0])
    );

    // Process each holiday
    for (let i = 0; i < holidays.length; i++) {
      const holiday = holidays[i];
      const rowNumber = i + 2; // +2 because of header and 0-based index

      try {
        // Validate holiday data
        const validation = this.validateHoliday(holiday, rowNumber);
        
        if (!validation.valid) {
          result.errors.push(...validation.errors);
          result.summary.invalidRows++;
          continue;
        }

        const normalizedDate = validation.normalizedDate!;
        const dateString = normalizedDate.toISOString().split('T')[0];

        // Check for duplicates
        if (existingDates.has(dateString)) {
          result.duplicates.push(`${holiday.name} (${dateString})`);
          result.skipped++;
          continue;
        }

        // Create holiday
        await this.prisma.companyHoliday.create({
          data: {
            companyId,
            name: holiday.name,
            date: normalizedDate,
          }
        });

        result.imported++;
        result.summary.validRows++;
        existingDates.add(dateString); // Prevent duplicates within the same import

      } catch (error) {
        result.errors.push(`Row ${rowNumber}: ${error.message}`);
        result.summary.invalidRows++;
      }
    }

    // Set overall success status
    result.success = result.errors.length === 0 || result.imported > 0;

    return result;
  }

  private validateHoliday(holiday: CSVHolidayData, rowNumber: number): {
    valid: boolean;
    errors: string[];
    normalizedDate?: Date;
  } {
    const errors: string[] = [];

    // Validate name
    if (!holiday.name || holiday.name.trim().length === 0) {
      errors.push(`Row ${rowNumber}: Holiday name is required`);
    }

    // Validate and parse date
    let normalizedDate: Date | undefined;
    if (!holiday.date || holiday.date.trim().length === 0) {
      errors.push(`Row ${rowNumber}: Date is required`);
    } else {
      try {
        // Try to parse various date formats
        normalizedDate = this.parseDate(holiday.date);
        
        // Validate date is not in the past (optional - you can remove this)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (normalizedDate < today) {
          // Just a warning, not an error - you can still import past holidays
          console.warn(`Row ${rowNumber}: Holiday date ${holiday.date} is in the past`);
        }
        
      } catch (error) {
        errors.push(`Row ${rowNumber}: Invalid date format "${holiday.date}". Use YYYY-MM-DD, MM/DD/YYYY, or DD/MM/YYYY`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      normalizedDate
    };
  }

  private parseDate(dateString: string): Date {
    const trimmed = dateString.trim();
    
    // Try ISO format first (YYYY-MM-DD)
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const date = new Date(trimmed + 'T00:00:00.000Z');
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    // Try MM/DD/YYYY format
    const mmddyyyy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (mmddyyyy) {
      const [, month, day, year] = mmddyyyy;
      const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00.000Z`);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    // Try DD/MM/YYYY format
    const ddmmyyyy = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (ddmmyyyy) {
      const [, day, month, year] = ddmmyyyy;
      const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00.000Z`);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    // Try DD-MM-YYYY format
    const ddmmyyyy2 = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (ddmmyyyy2) {
      const [, day, month, year] = ddmmyyyy2;
      const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00.000Z`);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    throw new Error(`Unable to parse date: ${dateString}`);
  }

  // Generate sample CSV for download
  generateSampleCSV(): string {
    const headers = ['name', 'date', 'description'];
    const sampleData = [
      ['New Year\'s Day', '2026-01-01', 'Start of the new year'],
      ['Republic Day', '2026-01-26', 'National holiday'],
      ['Independence Day', '2026-08-15', 'National holiday'],
      ['Gandhi Jayanti', '2026-10-02', 'National holiday'],
      ['Diwali', '2026-11-01', 'Festival of lights'],
      ['Christmas Day', '2026-12-25', 'Christian holiday'],
    ];

    const csvContent = [
      headers.join(','),
      ...sampleData.map(row => 
        row.map(cell => cell.includes(',') ? `"${cell}"` : cell).join(',')
      )
    ].join('\n');

    return csvContent;
  }
}