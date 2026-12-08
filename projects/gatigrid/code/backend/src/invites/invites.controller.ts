import { Body, Controller, Post, Req, UseGuards, Param, Get, Delete } from '@nestjs/common';
import { InvitesService } from './invites.services';
import { CreateInviteDto } from './dto/create-invite.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('invites')
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  // HR / ADMIN send invite
  @Post()
  @UseGuards(JwtAuthGuard)
  createInvite(@CurrentUser('sub') userId: string, @Body() dto: CreateInviteDto) {
    return this.invitesService.createInvite(userId, dto);
  }

  // Get all invites for the company
  @Get()
  @UseGuards(JwtAuthGuard)
  getInvites(@CurrentUser('sub') userId: string) {
    return this.invitesService.getInvites(userId);
  }

  // Resend invite
  @Post(':id/resend')
  @UseGuards(JwtAuthGuard)
  resendInvite(@CurrentUser('sub') userId: string, @Param('id') inviteId: string) {
    return this.invitesService.resendInvite(userId, inviteId);
  }

  // Cancel invite
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  cancelInvite(@CurrentUser('sub') userId: string, @Param('id') inviteId: string) {
    return this.invitesService.cancelInvite(userId, inviteId);
  }

  // New user accepts invite
  @Post('accept/:token')
  acceptInvite(@Param('token') token: string) {
    return this.invitesService.acceptInvite(token);
  }

  // Get invite details by token (for acceptance page)
  @Get('details/:token')
  getInviteDetails(@Param('token') token: string) {
    return this.invitesService.getInviteDetails(token);
  }
}
