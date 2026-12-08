import { BadRequestException, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { CreateTicketDto } from './dto/createTicket.dto';
import { UpdateTicketStatusDto, UpdateTicketDto } from './dto/updateTicket.dto';
import { CreateResponseDto } from './dto/createResponse.dto';
import { AssignTicketDto } from './dto/assignTicket.dto';
import { SearchTicketsDto } from './dto/searchTickets.dto';
import { TicketResponseDto, TicketListResponseDto } from './dto/ticketResponse.dto';
import { TicketStatus, CompanyRole } from '@prisma/client';

@Injectable()
export class TicketService {
    constructor(private readonly prisma: PrismaService) {}

    async createTicket(userId: string, dto: CreateTicketDto): Promise<{ message: string; data: TicketResponseDto }> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
            include: {
                user: true,
                department: true,
            },
        });

        if (!member) {
            throw new BadRequestException('No member found');
        }

        // Check for existing open tickets (business rule)
        // Users can only have one active ticket at a time
       const existingTicket = await this.prisma.ticket.findFirst({
            where: {
                createdById: member.id,
                withdrawnAt: null, // ✅ ignore withdrawn tickets
                status: {
                notIn: [TicketStatus.CLOSED, TicketStatus.CANCELLED,TicketStatus.WAITING_FOR_RESPONSE,TicketStatus.RESOLVED],
                },
            },
        });


        if (existingTicket) {
            throw new BadRequestException('You cannot create a new ticket until your previous ticket is closed or cancelled');
        }

        const ticket = await this.prisma.ticket.create({
            data: {
                title: dto.title,
                description: dto.description,
                category: dto.category,
                priority: dto.priority,
                tags: dto.tags || [],
                dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
                companyId: member.companyId,
                createdById: member.id,
            },
            include: {
                createdBy: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                assignedTo: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                responses: {
                    include: {
                        author: {
                            include: {
                                user: true,
                            },
                        },
                        attachments: true,
                    },
                },
                attachments: true,
                assignments: {
                    include: {
                        assignedBy: {
                            include: {
                                user: true,
                            },
                        },
                        assignedTo: {
                            include: {
                                user: true,
                            },
                        },
                    },
                },
            },
        });

        return {
            message: 'Ticket created successfully',
            data: this.formatTicketResponse(ticket),
        };
    }

    async getTickets(userId: string, filters: SearchTicketsDto): Promise<TicketListResponseDto> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        const isHROrAdmin = ['ADMIN', 'HR'].includes(member.role);
        const page = filters.page || 1;
        const limit = filters.limit || 20;
        const skip = (page - 1) * limit;

        // Build where clause based on role and filters
        const whereClause: any = {
            companyId: member.companyId,
        };

        // Role-based access control - employees only see their own tickets
        if (!isHROrAdmin) {
            // Regular employees can only see tickets they created
            whereClause.createdById = member.id;
            // Employees see their own tickets including withdrawn ones
        } else {
            // HR/Admin should NOT see withdrawn tickets
            whereClause.withdrawnAt = null;
        }

        // Apply filters
        if (filters.search) {
            whereClause.OR = [
                {
                    title: {
                        contains: filters.search,
                        mode: 'insensitive',
                    },
                },
                {
                    description: {
                        contains: filters.search,
                        mode: 'insensitive',
                    },
                },
            ];
        }

        if (filters.status) {
            whereClause.status = filters.status;
        }

        if (filters.category) {
            whereClause.category = filters.category;
        }

        if (filters.priority) {
            whereClause.priority = filters.priority;
        }

        if (filters.assignedToId) {
            whereClause.assignedToId = filters.assignedToId;
        }

        if (filters.createdById) {
            whereClause.createdById = filters.createdById;
        }

        if (filters.tags && filters.tags.length > 0) {
            whereClause.tags = {
                hasSome: filters.tags,
            };
        }

        if (filters.fromDate || filters.toDate) {
            whereClause.createdAt = {};
            if (filters.fromDate) {
                whereClause.createdAt.gte = new Date(filters.fromDate);
            }
            if (filters.toDate) {
                whereClause.createdAt.lte = new Date(filters.toDate);
            }
        }

        // Build order by clause
        const orderBy: any = {};
        orderBy[filters.sortBy || 'createdAt'] = filters.sortOrder || 'desc';

        const [tickets, total] = await Promise.all([
            this.prisma.ticket.findMany({
                where: whereClause,
                include: {
                    createdBy: {
                        include: {
                            user: true,
                            department: true,
                        },
                    },
                    assignedTo: {
                        include: {
                            user: true,
                            department: true,
                        },
                    },
                    responses: {
                        include: {
                            author: {
                                include: {
                                    user: true,
                                },
                            },
                            attachments: true,
                        },
                    },
                    attachments: true,
                    assignments: {
                        include: {
                            assignedBy: {
                                include: {
                                    user: true,
                                },
                            },
                            assignedTo: {
                                include: {
                                    user: true,
                                },
                            },
                        },
                    },
                },
                orderBy,
                skip,
                take: limit,
            }),
            this.prisma.ticket.count({ where: whereClause }),
        ]);

        return {
            tickets: tickets.map(ticket => this.formatTicketResponse(ticket)),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    async getTicketById(userId: string, ticketId: string): Promise<TicketResponseDto> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        const ticket = await this.prisma.ticket.findFirst({
            where: {
                id: ticketId,
                companyId: member.companyId,
            },
            include: {
                createdBy: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                assignedTo: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                responses: {
                    include: {
                        author: {
                            include: {
                                user: true,
                            },
                        },
                        attachments: true,
                    },
                    orderBy: {
                        createdAt: 'asc',
                    },
                },
                attachments: true,
                assignments: {
                    include: {
                        assignedBy: {
                            include: {
                                user: true,
                            },
                        },
                        assignedTo: {
                            include: {
                                user: true,
                            },
                        },
                    },
                    orderBy: {
                        assignedAt: 'desc',
                    },
                },
            },
        });

        if (!ticket) {
            throw new NotFoundException('Ticket not found');
        }

        // Check access permissions
        const isHROrAdmin = ['ADMIN', 'HR'].includes(member.role);
        const isCreator = ticket.createdById === member.id;
        const isAssignee = ticket.assignedToId === member.id;

        if (!isHROrAdmin && !isCreator && !isAssignee) {
            throw new ForbiddenException('You do not have permission to view this ticket');
        }

        return this.formatTicketResponse(ticket);
    }

    async updateTicket(userId: string, ticketId: string, dto: UpdateTicketDto): Promise<{ message: string; data: TicketResponseDto }> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        const ticket = await this.prisma.ticket.findUnique({
            where: { id: ticketId },
            include: {
                responses: true,
            },
        });

        if (!ticket) {
            throw new NotFoundException('Ticket not found');
        }

        if (ticket.companyId !== member.companyId) {
            throw new ForbiddenException('You do not have permission to update this ticket');
        }

        // Check permissions for updates
        const isHROrAdmin = ['ADMIN', 'HR'].includes(member.role);
        const isCreator = ticket.createdById === member.id;

        if (!isHROrAdmin && !isCreator) {
            throw new ForbiddenException('You do not have permission to update this ticket');
        }

        // Check if ticket is withdrawn
        if (ticket.withdrawnAt) {
            throw new BadRequestException('Withdrawn tickets cannot be updated');
        }

        // Creator restrictions: can only edit if no responses and not closed/cancelled
        if (isCreator && !isHROrAdmin) {
            if (ticket.responses && ticket.responses.length > 0) {
                throw new BadRequestException('Cannot edit ticket after responses have been added');
            }
            if (ticket.status === TicketStatus.CLOSED || ticket.status === TicketStatus.CANCELLED) {
                throw new BadRequestException('Cannot edit closed or cancelled tickets');
            }
            // Creators can only edit title and description
            if (dto.status || dto.priority || dto.category || dto.tags || dto.dueDate || dto.assignedToId) {
                throw new ForbiddenException('You can only edit title and description');
            }
        }

        // HR/Admin can edit closed tickets (for corrections)
        // No restriction for HR/Admin

        // Validate status transitions
        if (dto.status) {
            this.validateStatusTransition(ticket.status, dto.status);
        }

        const updateData: any = {};
        if (dto.title) updateData.title = dto.title;
        if (dto.description) updateData.description = dto.description;
        if (dto.priority) updateData.priority = dto.priority;
        if (dto.category) updateData.category = dto.category;
        if (dto.tags) updateData.tags = dto.tags;
        if (dto.dueDate) updateData.dueDate = new Date(dto.dueDate);
        if (dto.assignedToId) updateData.assignedToId = dto.assignedToId;

        if (dto.status) {
            updateData.status = dto.status;
            if (dto.status === TicketStatus.RESOLVED) {
                updateData.resolvedAt = new Date();
            }
            if (dto.status === TicketStatus.CLOSED) {
                updateData.closedAt = new Date();
            }
        }

        const updatedTicket = await this.prisma.ticket.update({
            where: { id: ticketId },
            data: updateData,
            include: {
                createdBy: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                assignedTo: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                responses: {
                    include: {
                        author: {
                            include: {
                                user: true,
                            },
                        },
                        attachments: true,
                    },
                },
                attachments: true,
                assignments: {
                    include: {
                        assignedBy: {
                            include: {
                                user: true,
                            },
                        },
                        assignedTo: {
                            include: {
                                user: true,
                            },
                        },
                    },
                },
            },
        });

        return {
            message: 'Ticket updated successfully',
            data: this.formatTicketResponse(updatedTicket),
        };
    }

    async withdrawTicket(userId: string, ticketId: string): Promise<{ message: string }> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        const ticket = await this.prisma.ticket.findUnique({
            where: { id: ticketId },
        });

        if (!ticket) {
            throw new NotFoundException('Ticket not found');
        }

        if (ticket.companyId !== member.companyId) {
            throw new ForbiddenException('You do not have permission to withdraw this ticket');
        }

        // Only ticket creator can withdraw
        if (ticket.createdById !== member.id) {
            throw new ForbiddenException('Only the ticket creator can withdraw this ticket');
        }

        // Check if already withdrawn
        if (ticket.withdrawnAt) {
            throw new BadRequestException('This ticket has already been withdrawn');
        }

        // Withdraw the ticket
      await this.prisma.ticket.update({
        where: { id: ticketId },
        data: {
            withdrawnAt: new Date(),
            status: TicketStatus.CANCELLED,
        },
    });


        return {
            message: 'Ticket withdrawn successfully',
        };
    }

    async assignTicket(userId: string, ticketId: string, dto: AssignTicketDto): Promise<{ message: string; data: TicketResponseDto }> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        // Only HR and Admin can assign tickets
        if (!['ADMIN', 'HR'].includes(member.role)) {
            throw new ForbiddenException('You do not have permission to assign tickets');
        }

        const ticket = await this.prisma.ticket.findUnique({
            where: { id: ticketId },
        });

        if (!ticket) {
            throw new NotFoundException('Ticket not found');
        }

        if (ticket.companyId !== member.companyId) {
            throw new ForbiddenException('You do not have permission to assign this ticket');
        }

        // Verify assignee exists and is in the same company
        const assignee = await this.prisma.companyMember.findFirst({
            where: {
                id: dto.assignedToId,
                companyId: member.companyId,
            },
        });

        if (!assignee) {
            throw new BadRequestException('Assignee not found or not in the same company');
        }

        // Create assignment record
        await this.prisma.ticketAssignment.create({
            data: {
                ticketId,
                assignedById: member.id,
                assignedToId: dto.assignedToId,
                note: dto.note,
            },
        });

        // Update ticket
        const updatedTicket = await this.prisma.ticket.update({
            where: { id: ticketId },
            data: {
                assignedToId: dto.assignedToId,
                status: ticket.status === TicketStatus.OPEN ? TicketStatus.IN_PROGRESS : ticket.status,
            },
            include: {
                createdBy: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                assignedTo: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                responses: {
                    include: {
                        author: {
                            include: {
                                user: true,
                            },
                        },
                        attachments: true,
                    },
                },
                attachments: true,
                assignments: {
                    include: {
                        assignedBy: {
                            include: {
                                user: true,
                            },
                        },
                        assignedTo: {
                            include: {
                                user: true,
                            },
                        },
                    },
                },
            },
        });

        return {
            message: 'Ticket assigned successfully',
            data: this.formatTicketResponse(updatedTicket),
        };
    }

    async addResponse(
        userId: string,
        ticketId: string,
        dto: CreateResponseDto,
        ): Promise<{ message: string; data: any }> {

        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        const ticket = await this.prisma.ticket.findUnique({
            where: { id: ticketId },
        });

        if (!ticket) {
            throw new NotFoundException('Ticket not found');
        }

        if (ticket.companyId !== member.companyId) {
            throw new ForbiddenException('You do not have permission to respond to this ticket');
        }

        // ❌ Withdrawn tickets are NEVER allowed
        if (ticket.withdrawnAt) {
            throw new BadRequestException('Cannot respond to withdrawn tickets');
        }

        const isHROrAdmin = ['ADMIN', 'HR'].includes(member.role);
        const isCreator = ticket.createdById === member.id;
        const isAssignee = ticket.assignedToId === member.id;

        // ❌ Closed ticket rule
        if (ticket.status === TicketStatus.CLOSED && !isHROrAdmin) {
            throw new BadRequestException('Cannot respond to a closed ticket');
        }

        // ❌ Permission check
        if (!isHROrAdmin && !isCreator && !isAssignee) {
            throw new ForbiddenException('You do not have permission to respond to this ticket');
        }

        // ❌ Private responses only for HR/Admin
        if (dto.isPrivate && !isHROrAdmin) {
            throw new ForbiddenException('You do not have permission to create private responses');
        }

        // ✅ Create response
        const response = await this.prisma.ticketResponse.create({
            data: {
            ticketId,
            authorId: member.id,
            content: dto.content,
            isPrivate: dto.isPrivate ?? false,
            isSolution: dto.isSolution ?? false,
            },
            include: {
            author: {
                include: { user: true },
            },
            attachments: true,
            },
        });

            // ✅ Update ticket status if sent by HR/Admin
        if (dto.status && isHROrAdmin) {

        // ❌ Do not allow reopening CLOSED tickets
        if (ticket.status === TicketStatus.CLOSED) {
            throw new BadRequestException('Cannot change status of a closed ticket');
        }

        await this.prisma.ticket.update({
            where: { id: ticketId },
            data: { status: dto.status },
        });
        }


        return {
            message: 'Response added successfully',
            data: response,
        };
   }


    async searchTickets(userId: string, query: string): Promise<TicketResponseDto[]> {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new BadRequestException('Member not found');
        }

        const isHROrAdmin = ['ADMIN', 'HR'].includes(member.role);

        const whereClause: any = {
            companyId: member.companyId,
            OR: [
                {
                    title: {
                        contains: query,
                        mode: 'insensitive',
                    },
                },
                {
                    description: {
                        contains: query,
                        mode: 'insensitive',
                    },
                },
                {
                    responses: {
                        some: {
                            content: {
                                contains: query,
                                mode: 'insensitive',
                            },
                        },
                    },
                },
            ],
        };

        // Role-based access control
        if (!isHROrAdmin) {
            whereClause.AND = [
                {
                    OR: [
                        { createdById: member.id },
                        { assignedToId: member.id },
                    ],
                },
            ];
        }

        const tickets = await this.prisma.ticket.findMany({
            where: whereClause,
            include: {
                createdBy: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                assignedTo: {
                    include: {
                        user: true,
                        department: true,
                    },
                },
                responses: {
                    include: {
                        author: {
                            include: {
                                user: true,
                            },
                        },
                        attachments: true,
                    },
                },
                attachments: true,
                assignments: {
                    include: {
                        assignedBy: {
                            include: {
                                user: true,
                            },
                        },
                        assignedTo: {
                            include: {
                                user: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 50, // Limit search results
        });

        return tickets.map(ticket => this.formatTicketResponse(ticket));
    }

    private validateStatusTransition(currentStatus: TicketStatus, newStatus: TicketStatus): void {
        const validTransitions: Record<TicketStatus, TicketStatus[]> = {
            [TicketStatus.OPEN]: [TicketStatus.IN_PROGRESS, TicketStatus.CANCELLED],
            [TicketStatus.IN_PROGRESS]: [TicketStatus.WAITING_FOR_RESPONSE, TicketStatus.RESOLVED, TicketStatus.CANCELLED],
            [TicketStatus.WAITING_FOR_RESPONSE]: [TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED],
            [TicketStatus.RESOLVED]: [TicketStatus.CLOSED, TicketStatus.IN_PROGRESS], // Can reopen
            [TicketStatus.CLOSED]: [], // Cannot transition from closed
            [TicketStatus.CANCELLED]: [], // Cannot transition from cancelled
        };

        if (!validTransitions[currentStatus].includes(newStatus)) {
            throw new BadRequestException(`Invalid status transition from ${currentStatus} to ${newStatus}`);
        }
    }

    private formatTicketResponse(ticket: any): TicketResponseDto {
        return {
            id: ticket.id,
            title: ticket.title,
            description: ticket.description,
            category: ticket.category,
            priority: ticket.priority,
            status: ticket.status,
            tags: ticket.tags,
            dueDate: ticket.dueDate,
            resolvedAt: ticket.resolvedAt,
            closedAt: ticket.closedAt,
            withdrawnAt: ticket.withdrawnAt,
            createdAt: ticket.createdAt,
            updatedAt: ticket.updatedAt,
            creator: {
                id: ticket.createdBy.id,
                firstName: ticket.createdBy.user.firstName,
                lastName: ticket.createdBy.user.lastName,
                email: ticket.createdBy.user.email,
                jobTitle: ticket.createdBy.jobTitle,
                department: ticket.createdBy.department ? {
                    id: ticket.createdBy.department.id,
                    name: ticket.createdBy.department.name,
                } : undefined,
            },
            assignedTo: ticket.assignedTo ? {
                id: ticket.assignedTo.id,
                firstName: ticket.assignedTo.user.firstName,
                lastName: ticket.assignedTo.user.lastName,
                email: ticket.assignedTo.user.email,
                jobTitle: ticket.assignedTo.jobTitle,
                department: ticket.assignedTo.department ? {
                    id: ticket.assignedTo.department.id,
                    name: ticket.assignedTo.department.name,
                } : undefined,
            } : undefined,
            responses: ticket.responses?.map((response: any) => ({
                id: response.id,
                content: response.content,
                isPrivate: response.isPrivate,
                isSolution: response.isSolution,
                createdAt: response.createdAt,
                updatedAt: response.updatedAt,
                author: {
                    id: response.author.id,
                    firstName: response.author.user.firstName,
                    lastName: response.author.user.lastName,
                    email: response.author.user.email,
                    jobTitle: response.author.jobTitle,
                },
                attachments: response.attachments?.map((attachment: any) => ({
                    id: attachment.id,
                    fileName: attachment.fileName,
                    originalName: attachment.originalName,
                    mimeType: attachment.mimeType,
                    fileSize: attachment.fileSize,
                    createdAt: attachment.createdAt,
                })),
            })),
            attachments: ticket.attachments?.map((attachment: any) => ({
                id: attachment.id,
                fileName: attachment.fileName,
                originalName: attachment.originalName,
                mimeType: attachment.mimeType,
                fileSize: attachment.fileSize,
                createdAt: attachment.createdAt,
            })),
            assignments: ticket.assignments?.map((assignment: any) => ({
                id: assignment.id,
                assignedAt: assignment.assignedAt,
                note: assignment.note,
                assignedBy: {
                    id: assignment.assignedBy.id,
                    firstName: assignment.assignedBy.user.firstName,
                    lastName: assignment.assignedBy.user.lastName,
                    email: assignment.assignedBy.user.email,
                },
                assignedTo: {
                    id: assignment.assignedTo.id,
                    firstName: assignment.assignedTo.user.firstName,
                    lastName: assignment.assignedTo.user.lastName,
                    email: assignment.assignedTo.user.email,
                },
            })),
        };
    }
}
