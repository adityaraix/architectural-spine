import { 
    Body, 
    Controller, 
    Get, 
    Param, 
    Post, 
    Put, 
    Patch,
    Delete,
    Query,
    Req, 
    UseGuards 
} from '@nestjs/common';
import { TicketService } from './ticket.service';
import { CreateTicketDto } from './dto/createTicket.dto';
import { UpdateTicketDto } from './dto/updateTicket.dto';
import { CreateResponseDto } from './dto/createResponse.dto';
import { AssignTicketDto } from './dto/assignTicket.dto';
import { SearchTicketsDto } from './dto/searchTickets.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.gaurd';
import { Roles } from 'src/common/decorators/roles.decorators';
import { CompanyRole } from '@prisma/client';

@Controller('tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TicketController {
    constructor(private readonly ticketService: TicketService) {}

    /**
     * Create a new ticket
     * POST /tickets
     */
    @Post()
    createTicket(@Req() req: any, @Body() dto: CreateTicketDto) {
        return this.ticketService.createTicket(req.user.userId, dto);
    }

    /**
     * Get tickets with filtering and pagination
     * GET /tickets
     */
    @Get()
    getTickets(@Req() req: any, @Query() filters: SearchTicketsDto) {
        return this.ticketService.getTickets(req.user.userId, filters);
    }

    /**
     * Search tickets by query
     * GET /tickets/search
     */
    @Get('search')
    searchTickets(@Req() req: any, @Query('q') query: string) {
        return this.ticketService.searchTickets(req.user.userId, query);
    }

    /**
     * Get ticket by ID
     * GET /tickets/:id
     */
    @Get(':id')
    getTicketById(@Req() req: any, @Param('id') id: string) {
        return this.ticketService.getTicketById(req.user.userId, id);
    }

    /**
     * Update ticket
     * PATCH /tickets/:id
     */
    @Patch(':id')
    updateTicket(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateTicketDto) {
        return this.ticketService.updateTicket(req.user.userId, id, dto);
    }

    /**
     * Assign ticket to a user (HR/Admin only)
     * POST /tickets/:id/assign
     */
    @Post(':id/assign')
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    assignTicket(@Req() req: any, @Param('id') id: string, @Body() dto: AssignTicketDto) {
        return this.ticketService.assignTicket(req.user.userId, id, dto);
    }

    /**
     * Withdraw ticket (Employee only - creator)
     * POST /tickets/:id/withdraw
     */
    @Post(':id/withdraw')
    withdrawTicket(@Req() req: any, @Param('id') id: string) {
        return this.ticketService.withdrawTicket(req.user.userId, id);
    }

    /**
     * Add response to ticket
     * POST /tickets/:id/responses
     */
    @Post(':id/responses')
    addResponse(@Req() req: any, @Param('id') id: string, @Body() dto: CreateResponseDto) {
        return this.ticketService.addResponse(req.user.userId, id, dto);
    }

    // Legacy endpoints for backward compatibility
    /**
     * Get my tickets (legacy)
     * GET /tickets/my
     */
    @Get('my/tickets')
    getMyTickets(@Req() req: any) {
        const filters: SearchTicketsDto = { createdById: req.user.userId };
        return this.ticketService.getTickets(req.user.userId, filters);
    }

    /**
     * Get all tickets for HR/Admin (legacy)
     * GET /tickets/all
     */
    @Get('all/tickets')
    @Roles(CompanyRole.HR, CompanyRole.ADMIN)
    getAllTickets(@Req() req: any) {
        const filters: SearchTicketsDto = {};
        return this.ticketService.getTickets(req.user.userId, filters);
    }
}
