import { Body, Controller, Post, Get, Put, UseGuards } from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { RegisterCompanyDto } from './dto/register-company.dto';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post('register')
  registerCompany(@Body() dto: RegisterCompanyDto) {
    return this.companiesService.registerCompany(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getCompanyProfile(@CurrentUser('sub') userId: string) {
    return this.companiesService.getCompanyProfile(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Put('profile')
  updateCompanyProfile(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateCompanyProfileDto,
  ) {
    return this.companiesService.updateCompanyProfile(userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('onboarding-status')
  getOnboardingStatus(@CurrentUser('sub') userId: string) {
    return this.companiesService.getOnboardingStatus(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('complete-onboarding')
  completeOnboarding(@CurrentUser('sub') userId: string) {
    return this.companiesService.completeOnboarding(userId);
  }
}
