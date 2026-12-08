import { BadRequestException, ForbiddenException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { AssignMembersDto } from './dto/assign-members.dto';
import { ResponseDto } from './dto/response.dto';
import { CreateDailyUpdateDto } from './dto/create-daily-update.dto';
import { UpdateDailyUpdateDto } from './dto/update-daily-update.dto';
import { CreateProjectResourcesDto } from './dto/create-project-resources.dto';
import { UpdateProjectResourcesDto } from './dto/update-project-resources.dto';
import { ProjectStatus } from '@prisma/client';
import { Cron } from '@nestjs/schedule';
import { RemoveMemberDto } from './dto/reomove-member.dto';


@Injectable()
export class ProjectManagementService {

    constructor(private readonly prisma : PrismaService){}

    @Cron('*/2 * * * *')
    async expireProjects() {
        const now = new Date();

        const result = await this.prisma.project.updateMany({
        where: {
            status: ProjectStatus.ACTIVE,
            deadline: {
            lte: now, 
            },
        },
        data: {
            status: ProjectStatus.EXPIRED,
        },
        })
    }

    private getWeekRange(date: Date) {
        const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        const dayOfWeek = start.getUTCDay();
        const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Monday
        start.setUTCDate(start.getUTCDate() - daysToSubtract);

        const end = new Date(start);
        end.setUTCDate(start.getUTCDate() + 6);
        end.setUTCHours(23, 59, 59, 999);

        return { start, end };
    }

    private getCurrentWeekBoundaries(): { start: Date; end: Date } {
        const now = new Date();
        const dayOfWeek = now.getUTCDay(); // 0 = Sunday, 1 = Monday, ... (use UTC)
        const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        monday.setUTCDate(monday.getUTCDate() - daysToSubtract);
        
        const sunday = new Date(monday);
        sunday.setUTCDate(monday.getUTCDate() + 6);
        sunday.setUTCHours(23, 59, 59, 999);
        
        return { start: monday, end: sunday };
    }

    private isInCurrentWeek(date: Date): boolean {
        const { start, end } = this.getCurrentWeekBoundaries();
        return date >= start && date <= end;
    }

    private isUpdateFrozen(updateDate: Date): boolean {
        return !this.isInCurrentWeek(updateDate);
    }

    private async isWorkingDay(date: Date, companyId: string): Promise<{ isWorking: boolean; holidayName?: string }> {
        // Check if it's a weekend (Saturday = 6, Sunday = 0)
        // Use getUTCDay() to avoid timezone issues
        const dayOfWeek = date.getUTCDay();
        
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            return { isWorking: false };
        }

        // Check if it's a company holiday
        const holiday = await this.prisma.companyHoliday.findFirst({
            where: {
                companyId,
                date: {
                    gte: new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0),
                    lt: new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0),
                },
            },
        });

        if (holiday) {
            return { isWorking: false, holidayName: holiday.name };
        }

        return { isWorking: true };
    }

//--------------------------------------------------------------

    async createProject(userId: string, dto : CreateProjectDto){
        const manager = await this.prisma.companyMember.findFirst({
            where: {
            userId,
            status: 'ACTIVE',
            },
        });

        if (!manager) {
            throw new BadRequestException('Manager not found or unauthorized');
        }

        const projectManager = await this.prisma.companyMember.findFirst({
            where: {
            id: dto.projectManagerId,          
            companyId: manager.companyId,
            status: 'ACTIVE',
            },
        });

        if (!projectManager) {
            throw new BadRequestException('Project Manager not found in this company');
        }

        const project = await this.prisma.project.create({
            data: {
            name: dto.title,
            title: dto.title,
            description: dto.description,
            maxMembers: dto.teamSize,
            companyId: manager.companyId,

            deadline: new Date(dto.deadline),  
            reportingManagerId: manager.id,

            projectManagerId: projectManager.id,
            },
    });

    return project;
    }

    async getAllProject(userId : string){
        const member = await this.prisma.companyMember.findFirst({
            where:{
                userId
            }
        })

        if(!member){
            throw new BadRequestException('member not found')
        }

        // Admins can see all projects in the company
        // Managers can see projects where they are the reporting manager OR project manager
        const whereClause = member.role === 'ADMIN' 
            ? { companyId: member.companyId }
            : { 
                companyId: member.companyId,
                OR: [
                    { reportingManagerId: member.id },
                    { projectManagerId: member.id }
                ]
            };

        const projects = await this.prisma.project.findMany({
            where: whereClause,
            include : {
                members : {
                    include: {
                        member: {
                            include: {
                                user: { select: { email: true, firstName: true, lastName: true } }
                            }
                        }
                    }
                }
            }
        })

        return projects;
    }
    
    async getProjectById(userId : string, projectId : string){
        try {
            // 1️⃣ Validate company member
            const member = await this.prisma.companyMember.findFirst({
            where: { userId },
            });

            if (!member) {
            throw new BadRequestException('User is not part of any company');
            }

            // 2️⃣ Fetch project - check if user has access
            const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            companyId: member.companyId,
            },
            include: {
            members: {
                include: {
                member: {
                    include: {
                    user: { select: { email: true } },
                    },
                },
                },
            },
            responses: {
                include: {
                responder: {
                    include: {
                    user: { select: { email: true } },
                    },
                },
                },
            },
            },
        });

            if (!project) {
            throw new NotFoundException('Project not found');
            }

            // 3️⃣ Check if user has access to this project
            const isReportingManager = project.reportingManagerId === member.id;
            const isProjectManager = project.projectManagerId === member.id;
            const isProjectMember = project.members.some(m => m.companyMemberId === member.id);
            const isManagerOrAdmin = member.role === 'MANAGER' || member.role === 'ADMIN';

            if (!isReportingManager && !isProjectManager && !isProjectMember && !isManagerOrAdmin) {
            throw new NotFoundException('Project not found or you do not have access');
            }

            // 4️⃣ Fetch Reporting Manager
            const reportingManager = await this.prisma.companyMember.findUnique({
            where: { id: project.reportingManagerId },
            include: {
                user: { select: { email: true } },
            },
            });

            if (!reportingManager) {
            throw new InternalServerErrorException(
                'Reporting manager record missing',
            );
            }

            // 5️⃣ Fetch Project Manager (optional)
            const projectManager = project.projectManagerId
            ? await this.prisma.companyMember.findUnique({
                where: { id: project.projectManagerId },
                include: {
                    user: { select: { email: true } },
                },
                })
            : null;

            // 6️⃣ Fetch members
            const members = await this.prisma.projectMember.findMany({
            where: { projectId: project.id },
            include: {
                member: {
                include: {
                    user: { select: { email: true } },
                },
                },
            },
            });

            // 7️⃣ Success response
            return {
            id: project.id,
            title: project.title,
            description: project.description,
            deadline: project.deadline,
            status: project.status,

            reportingManager: {
                id: reportingManager.id,
                email: reportingManager.user.email,
            },

            projectManager: projectManager
                ? {
                    id: projectManager.id,
                    email: projectManager.user.email,
                }
                : null,

            members: members.map(m => ({
                id: m.member.id,
                email: m.member.user.email,
                isProjectManager: m.isProjectManager,
            })),
            };
        } catch (error) {
            // 7️⃣ Re-throw known NestJS exceptions
            if (
            error instanceof BadRequestException ||
            error instanceof NotFoundException ||
            error instanceof ForbiddenException
            ) {
            throw error;
            }

            // 8️⃣ Prisma / Unknown errors
            console.error('getProjectById error:', error);
            throw new InternalServerErrorException(
            'Something went wrong while fetching project details',
            );
        }
    }

    async updateProject(userId : string, projectId : string, dto : UpdateProjectDto){

        const member = await this.prisma.companyMember.findFirst({
            where: {
            userId,
            status: 'ACTIVE',
            },
        });

        if (!member) {
            throw new BadRequestException('Unauthorized user');
        }

        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        if(project.reportingManagerId !== member.id){
            throw new BadRequestException("you are not allowed to perform this task")
        }

        if (project.status === ProjectStatus.EXPIRED ||project.status === ProjectStatus.COMPLETED) {
            throw new BadRequestException('Project is not active');
        }  

        const updated = await this.prisma.project.update({
            where: { id: projectId },
            data: {
            ...dto,
            deadline: dto.deadline? new Date(dto.deadline): undefined,
            },
            include : {
                members : {
                    include: {
                        member: {
                            include: {
                                user: { select: { email: true, firstName: true, lastName: true } }
                            }
                        }
                    }
                }
            }
        });

        return updated
    }

    async deleteProject(userId : string, projectId : string){
        const member = await this.prisma.companyMember.findFirst({
            where :{
                userId
            }
        })

        if(!member){
            throw new BadRequestException("member not found")
        }

        const project = await this.prisma.project.findFirst({
            where : {
                id : projectId
            }
        })

        if (!project){
            throw new NotFoundException("project not found")
        }

        if(project.reportingManagerId !== member.id){
            throw new BadRequestException("you are not allowed to perform this task")
        }

        if (project.status === 'EXPIRED') {
            throw new BadRequestException('Expired project cannot be deleted');
        }

        const deleted = await this.prisma.project.delete({
            where : {
                id: projectId,
                companyId : member.companyId,
            },
            include : {
                members : {
                    include: {
                        member: {
                            include: {
                                user: { select: { email: true, firstName: true, lastName: true } }
                            }
                        }
                    }
                }
            }
        })
        return deleted
    }

    async assignMembers(userId : string, projectId : string, dto : AssignMembersDto){
        const member = await this.prisma.companyMember.findFirst({
            where: {
            userId,
            status: 'ACTIVE',
            },
        });

        if (!member) {
            throw new BadRequestException('Unauthorized member');
        }

        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        if (project.status === ProjectStatus.EXPIRED ||project.status === ProjectStatus.COMPLETED) {
            throw new BadRequestException('Project is not active');
        }  

        // Allow reporting manager, project manager, or admin to assign members
        const isReportingManager = project.reportingManagerId === member.id;
        const isProjectManager = project.projectManagerId === member.id;
        const isAdmin = member.role === 'ADMIN';

        if (!isReportingManager && !isProjectManager && !isAdmin) {
            throw new ForbiddenException('You are not allowed to assign members to this project');
        }

        const validMembers = await this.prisma.companyMember.findMany({
            where: {
            id: { in: dto.members },
            companyId: member.companyId,
            status: 'ACTIVE',
            },
            select: { id: true },
        });

        if (validMembers.length !== dto.members.length) {
            throw new BadRequestException('One or more members are invalid or from another company');
        }

        if (project.teamSize + dto.members.length > project.maxMembers) {
            throw new ForbiddenException('Team size exceeded');
        }

        const result = await this.prisma.projectMember.createMany({
                data: dto.members.map((id) => ({
                    projectId,
                    companyMemberId: id,
                    isProjectManager: false,
            })),
            skipDuplicates: true,
        });

        // update teamSize based on actually inserted rows
        await this.prisma.project.update({
        where: { id: projectId },
        data: {
            teamSize: {
            increment: result.count,
            },
        },
        });

        return result;
    }

    async removeMembers(userId : string, projectId : string, dto : RemoveMemberDto){
        const requester = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!requester) {
            throw new NotFoundException('Member not found');
        }

        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            companyId: requester.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        if (project.status === ProjectStatus.EXPIRED ||project.status === ProjectStatus.COMPLETED) {
            throw new BadRequestException('Project is not active');
        }  

        // Allow reporting manager, project manager, or admin to remove members
        const isReportingManager = project.reportingManagerId === requester.id;
        const isProjectManager = project.projectManagerId === requester.id;
        const isAdmin = requester.role === 'ADMIN';

        if (!isReportingManager && !isProjectManager && !isAdmin) {
            throw new ForbiddenException('You are not allowed to remove project members');
        }

        const projectMember = await this.prisma.projectMember.findFirst({
            where: {
            projectId,
            companyMemberId: dto.id,
            },
        });

        if (!projectMember) {
            throw new NotFoundException('Member not assigned to this project');
        }

        await this.prisma.projectMember.delete({
        where: {
            id: projectMember.id,
        },
        });

        await this.prisma.project.update({
        where: { id: projectMember.projectId },
        data: {
            teamSize: {
            decrement: 1,
            },
        },
        });

        return {message: 'Member removed from project successfully',};
    }


//---------------------------------------------------------------------------------

    async pmProjects(userId:string){
        const member = await this.prisma.companyMember.findFirst({
            where: {
            userId,
            status: 'ACTIVE',
            },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        const projects = await this.prisma.project.findMany({
            where: {
            projectManagerId: member.id,
            companyId: member.companyId,
            }
        });
        

        return projects;
    }

    async pmResponse(userId : string,projectId : string, dto : ResponseDto){
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Member not found');
        }

        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            projectManagerId: member.id,
            companyId: member.companyId,
            },
        });

        if (!project) {
            throw new ForbiddenException('Project not found or access denied');
        }

        if (project.status === ProjectStatus.EXPIRED || project.status === ProjectStatus.COMPLETED) {
            throw new BadRequestException('Project is not active');
        }

        // ---------- DATE ----------
        const responseDate = dto.date ? new Date(dto.date + 'T00:00:00.000Z') : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

        const { start, end } = this.getWeekRange(new Date());

        if (responseDate < start || responseDate > end) {
            throw new BadRequestException('You can only submit responses for the current week');
        }

        // ---------- DUPLICATE CHECK ----------
        const existing = await this.prisma.projectResponse.findFirst({
            where: {
            projectId,
            responderId: member.id,
            responseDate,
            },
        });

        if (existing) {
            throw new BadRequestException('You have already submitted a response for this day');
        }

        // ---------- CREATE ----------
        return this.prisma.projectResponse.create({
            data: {
            projectId,
            responderId: member.id,
            message: dto.message,
            responseDate,
            },
        });
    }

    async pmProjectById(userId : string, projectId : string){
        const member = await this.prisma.companyMember.findFirst({
            where: {
            userId,
            status: 'ACTIVE',
            },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2️⃣ Project access check (PM only)
        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            projectManagerId: member.id,
            companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found or access denied');
        }

        // 3️⃣ Reporting Manager email
        const reportingManager = await this.prisma.companyMember.findUnique({
            where: { id: project.reportingManagerId },
            include: {
            user: {
                select: { email: true },
            },
            },
        });

        if (!reportingManager) {
            throw new InternalServerErrorException(
            'Reporting manager record not found',
            );
        }

        // 4️⃣ Project members with emails
        const members = await this.prisma.projectMember.findMany({
            where: { projectId: project.id },
            include: {
            member: {
                include: {
                user: {
                    select: { email: true },
                },
                },
            },
            },
        });

        // 5️⃣ Final response
        return {
            id: project.id,
            title: project.title,
            description: project.description,
            deadline: project.deadline,
            status: project.status,

            reportingManager: {
            id: reportingManager.id,
            email: reportingManager.user.email,
            },

            members: members.map(m => ({
            id: m.member.id,
            email: m.member.user.email,
            isProjectManager: m.isProjectManager,
            })),
        };
    }

    async getProjectResponses(userId: string, projectId: string) {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
            include: {
            user: { select: { email: true } },
            },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            companyId: member.companyId,
            },
            include: {
            responses: {
                include: {
                responder: {
                    include: {
                    user: { select: { email: true } },
                    },
                },
                },
                orderBy: { responseDate: 'desc' },
            },
            members: {
                include: {
                member: {
                    include: {
                    user: { select: { email: true } },
                    },
                },
                },
            },
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        const isManager = project.reportingManagerId === member.id;
        const isPM = project.projectManagerId === member.id;
        const isMember = project.members.some(
            (m) => m.companyMemberId === member.id,
        );

        if (!isManager && !isPM && !isMember) {
            throw new ForbiddenException('Access denied');
        }

        // ================= ROLE BASED RESPONSE =================

        /** MANAGER → everything */
        if (isManager) {
            return {
            role: 'MANAGER',
            projectId: project.id,
            projectManagerId: project.projectManagerId,
            members: project.members.map((m) => ({
                id: m.member.id,
                email: m.member.user.email,
            })),
            responses: project.responses.map((r) => ({
                responderId: r.responderId,
                responderEmail: r.responder.user.email,
                message: r.message,
                date: r.responseDate,
            })),
            };
        }

        /** PM → his + members responses */
        if (isPM) {
            return {
            role: 'PROJECT_MANAGER',
            responses: project.responses.map((r) => ({
                responderId: r.responderId,
                responderEmail: r.responder.user.email,
                message: r.message,
                date: r.responseDate,
            })),
            };
        }

        /** EMPLOYEE → only his responses */
        return {
            role: 'EMPLOYEE',
            responses: project.responses
            .filter((r) => r.responderId === member.id)
            .map((r) => ({
                message: r.message,
                date: r.responseDate,
            })),
        };
    }


//---------------------------------------------------------------------------------
    
    async employeeProjects(userId : string){
        
        const member = await this.prisma.companyMember.findFirst({
            where: { userId },
        });

        if (!member) {
            throw new NotFoundException('Member not found');
        }

        const projects = await this.prisma.project.findMany({
            where: {
            members: {
                some: {
                companyMemberId: member.id,
                },
            },
            },
            orderBy: { deadline: 'asc' },
        });

        return projects;
    }

    async employeeProjectById(userId : string, projectId : string){
        const member = await this.prisma.companyMember.findFirst({
            where :{
                userId
            }
        })

        if(!member){
            throw new NotFoundException('member not found')
        }

        const project = await this.prisma.project.findFirst({
            where : {
                id : projectId,
                members: {
                some: {
                companyMemberId: member.id,
                },
           },
        }
        })
        if (!project){
            throw new NotFoundException('project not found')
        }
        return project
    }

    async employeeResponse(userId: string, projectId: string, dto: ResponseDto) {
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        /* ───────────── 2. Project assignment check ───────────── */
        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            members: {
                some: { companyMemberId: member.id },
            },
            },
        });

        if (!project) {
            throw new ForbiddenException(
            'Project not found or you are not assigned to this project',
            );
        }

        /* ───────────── 3. Project status check ───────────── */
        if (
            project.status === ProjectStatus.EXPIRED ||
            project.status === ProjectStatus.COMPLETED
        ) {
            throw new BadRequestException('Project is not active');
        }

        /* ───────────── 4. Parse response date ───────────── */
        const responseDate = dto.date
            ? new Date(dto.date + 'T00:00:00.000Z')
            : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

        if (isNaN(responseDate.getTime())) {
            throw new BadRequestException('Invalid date format');
        }

        /* ───────────── 5. Current week validation ───────────── */
        const today = new Date();
        const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

        const { start, end } = this.getWeekRange(today);

        if (responseDate < start || responseDate > end) {
            throw new BadRequestException(
            'You can only submit responses for the current week',
            );
        }

        /* ───────────── 6. Prevent future dates (optional but recommended) ───────────── */
        if (responseDate > todayUTC) {
            throw new BadRequestException(
            'Future dates are not allowed',
            );
        }

        /* ───────────── 7. One response per day check ───────────── */
        const existingResponse = await this.prisma.projectResponse.findFirst({
            where: {
            projectId,
            responderId: member.id,
            responseDate,
            },
        });

        if (existingResponse) {
            throw new BadRequestException(
            'You have already submitted a response for this date',
            );
        }

        /* ───────────── 8. Create response ───────────── */
        return this.prisma.projectResponse.create({
            data: {
            projectId,
            responderId: member.id,
            message: dto.message,
            responseDate,
            },
        });
    }

    async getMemberResponses(userId: string,projectId: string,targetMemberId: string) {
        /** 1️⃣ Logged-in member */
        const requester = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
            include: { user: { select: { email: true } } },
        });

        if (!requester) {
            throw new NotFoundException('Active member not found');
        }

        /** 2️⃣ Project */
        const project = await this.prisma.project.findFirst({
            where: {
            id: projectId,
            companyId: requester.companyId,
            },
            include: {
            members: true,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        /** 3️⃣ Target member must belong to project */
        const isTargetInProject =
            project.projectManagerId === targetMemberId ||
            project.members.some((m) => m.companyMemberId === targetMemberId);

        if (!isTargetInProject) {
            throw new ForbiddenException(
            'Target member is not part of this project',
            );
        }

        /** 4️⃣ Role checks */
        const isManager = project.reportingManagerId === requester.id;
        const isPM = project.projectManagerId === requester.id;
        const isSelf = requester.id === targetMemberId;

        if (!isManager && !isPM && !isSelf) {
            throw new ForbiddenException('Access denied');
        }

        /** PM cannot view reporting manager responses */
        if (isPM && targetMemberId === project.reportingManagerId) {
            throw new ForbiddenException(
            'PM cannot view reporting manager responses',
            );
        }

        /** 5️⃣ Fetch responses */
        const responses = await this.prisma.projectResponse.findMany({
            where: {
            projectId,
            responderId: targetMemberId,
            },
            orderBy: {
            responseDate: 'desc',
            },
        });

        return {
            projectId,
            targetMemberId,
            responses,
        };
    }

    //---------------------------------------------------------------------------------
    // DAILY UPDATES API
    //---------------------------------------------------------------------------------

    async createOrUpdateDailyUpdate(userId: string, projectId: string, dto: CreateDailyUpdateDto) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project exists in company
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check if user is a member OR is a manager/admin
        const isMember = await this.prisma.projectMember.findFirst({
            where: {
                projectId,
                companyMemberId: member.id,
            },
        });

        const isManagerOrAdmin = member.role === 'MANAGER' || member.role === 'ADMIN';

        if (!isMember && !isManagerOrAdmin) {
            throw new ForbiddenException('You are not a member of this project');
        }

        // 4. Validate project status
        if (project.status === ProjectStatus.EXPIRED || project.status === ProjectStatus.COMPLETED) {
            throw new BadRequestException('Project is not active');
        }

        // 5. Parse and validate date
        const updateDate = new Date(dto.date + 'T00:00:00.000Z'); // Parse as UTC midnight

        if (isNaN(updateDate.getTime())) {
            throw new BadRequestException('Invalid date format');
        }

        // 6. Check if date is in current week
        if (!this.isInCurrentWeek(updateDate)) {
            throw new BadRequestException('You can only submit updates for the current week');
        }

        // 7. Prevent future dates
        const today = new Date();
        const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
        
        if (updateDate > todayUTC) {
            throw new BadRequestException('Future dates are not allowed');
        }

        // 8. Check if it's a working day (not weekend or holiday)
        const workingDayCheck = await this.isWorkingDay(updateDate, member.companyId);
        
        if (!workingDayCheck.isWorking) {
            const errorMessage = workingDayCheck.holidayName 
                ? `Updates cannot be submitted on holidays. Today is ${workingDayCheck.holidayName}.`
                : 'Updates can only be submitted for working days (Monday-Friday, excluding holidays)';
            throw new BadRequestException(errorMessage);
        }

        // 9. Check for existing update
        const existing = await this.prisma.dailyUpdate.findUnique({
            where: {
                projectId_companyMemberId_date: {
                    projectId,
                    companyMemberId: member.id,
                    date: updateDate,
                },
            },
        });

        // 10. Create or update
        if (existing) {
            // Update existing
            return this.prisma.dailyUpdate.update({
                where: { id: existing.id },
                data: { message: dto.message },
                include: {
                    member: {
                        include: {
                            user: { select: { firstName: true, lastName: true, email: true } },
                        },
                    },
                },
            });
        } else {
            // Create new
            return this.prisma.dailyUpdate.create({
                data: {
                    projectId,
                    companyMemberId: member.id,
                    date: updateDate,
                    message: dto.message,
                },
                include: {
                    member: {
                        include: {
                            user: { select: { firstName: true, lastName: true, email: true } },
                        },
                    },
                },
            });
        }
    }

    async getMyDailyUpdates(userId: string, projectId: string, startDate?: string, endDate?: string) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project access
        // Check if project exists in user's company
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check if user is a member OR is a manager/admin
        const isMember = await this.prisma.projectMember.findFirst({
            where: {
                projectId,
                companyMemberId: member.id,
            },
        });

        const isManagerOrAdmin = member.role === 'MANAGER' || member.role === 'ADMIN';

        if (!isMember && !isManagerOrAdmin) {
            throw new ForbiddenException('You are not a member of this project');
        }

        // 4. Build date filter
        const dateFilter: any = {};
        if (startDate) {
            dateFilter.gte = new Date(startDate);
        }
        if (endDate) {
            dateFilter.lte = new Date(endDate);
        }

        // 5. Fetch updates
        const updates = await this.prisma.dailyUpdate.findMany({
            where: {
                projectId,
                companyMemberId: member.id,
                ...(Object.keys(dateFilter).length > 0 && { date: dateFilter }),
            },
            orderBy: { date: 'desc' },
            include: {
                member: {
                    include: {
                        user: { select: { firstName: true, lastName: true, email: true } },
                    },
                },
            },
        });

        // 6. Add frozen status to each update
        return updates.map(update => ({
            ...update,
            isEditable: this.isInCurrentWeek(new Date(update.date)),
            isFrozen: this.isUpdateFrozen(new Date(update.date)),
        }));
    }

    async getAllTeamUpdates(userId: string, projectId: string, memberId?: string, startDate?: string, endDate?: string) {
        // 1. Validate member
        const requester = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!requester) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project and manager access
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: requester.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check if user is manager or project manager
        const isManager = project.reportingManagerId === requester.id;
        const isPM = project.projectManagerId === requester.id;

        if (!isManager && !isPM) {
            throw new ForbiddenException('Only managers and project managers can view all team updates');
        }

        // 4. Build filters
        const whereClause: any = { projectId };
        
        if (memberId) {
            whereClause.companyMemberId = memberId;
        }

        const dateFilter: any = {};
        if (startDate) {
            dateFilter.gte = new Date(startDate);
        }
        if (endDate) {
            dateFilter.lte = new Date(endDate);
        }
        if (Object.keys(dateFilter).length > 0) {
            whereClause.date = dateFilter;
        }

        // 5. Fetch updates
        const updates = await this.prisma.dailyUpdate.findMany({
            where: whereClause,
            orderBy: [
                { date: 'desc' },
                { member: { user: { firstName: 'asc' } } },
            ],
            include: {
                member: {
                    include: {
                        user: { select: { firstName: true, lastName: true, email: true } },
                    },
                },
            },
        });

        // 6. Add frozen status
        return updates.map(update => ({
            ...update,
            isEditable: false, // Managers can't edit team member updates
            isFrozen: this.isUpdateFrozen(new Date(update.date)),
        }));
    }

    async getMemberUpdates(userId: string, projectId: string, memberId: string, startDate?: string, endDate?: string) {
        // 1. Validate requester
        const requester = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!requester) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: requester.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check permissions
        const isManager = project.reportingManagerId === requester.id;
        const isPM = project.projectManagerId === requester.id;
        const isSelf = requester.id === memberId;

        if (!isManager && !isPM && !isSelf) {
            throw new ForbiddenException('Access denied');
        }

        // 4. Validate target member is in project
        const targetMember = await this.prisma.projectMember.findFirst({
            where: {
                projectId,
                companyMemberId: memberId,
            },
        });

        if (!targetMember) {
            throw new NotFoundException('Member not found in this project');
        }

        // 5. Build date filter
        const dateFilter: any = {};
        if (startDate) {
            dateFilter.gte = new Date(startDate);
        }
        if (endDate) {
            dateFilter.lte = new Date(endDate);
        }

        // 6. Fetch updates
        const updates = await this.prisma.dailyUpdate.findMany({
            where: {
                projectId,
                companyMemberId: memberId,
                ...(Object.keys(dateFilter).length > 0 && { date: dateFilter }),
            },
            orderBy: { date: 'desc' },
            include: {
                member: {
                    include: {
                        user: { select: { firstName: true, lastName: true, email: true } },
                    },
                },
            },
        });

        // 7. Add frozen status
        return updates.map(update => ({
            ...update,
            isEditable: isSelf && this.isInCurrentWeek(new Date(update.date)),
            isFrozen: this.isUpdateFrozen(new Date(update.date)),
        }));
    }

    async updateDailyUpdate(userId: string, projectId: string, updateId: string, dto: UpdateDailyUpdateDto) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Find the update
        const update = await this.prisma.dailyUpdate.findUnique({
            where: { id: updateId },
        });

        if (!update) {
            throw new NotFoundException('Update not found');
        }

        // 3. Verify ownership
        if (update.companyMemberId !== member.id) {
            throw new ForbiddenException('You can only edit your own updates');
        }

        // 4. Verify project
        if (update.projectId !== projectId) {
            throw new BadRequestException('Update does not belong to this project');
        }

        // 5. Check if update is frozen
        if (this.isUpdateFrozen(new Date(update.date))) {
            throw new ForbiddenException('Cannot edit updates from previous weeks');
        }

        // 6. Update
        return this.prisma.dailyUpdate.update({
            where: { id: updateId },
            data: { message: dto.message },
            include: {
                member: {
                    include: {
                        user: { select: { firstName: true, lastName: true, email: true } },
                    },
                },
            },
        });
    }

    async deleteDailyUpdate(userId: string, projectId: string, updateId: string) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Find the update
        const update = await this.prisma.dailyUpdate.findUnique({
            where: { id: updateId },
        });

        if (!update) {
            throw new NotFoundException('Update not found');
        }

        // 3. Verify ownership
        if (update.companyMemberId !== member.id) {
            throw new ForbiddenException('You can only delete your own updates');
        }

        // 4. Verify project
        if (update.projectId !== projectId) {
            throw new BadRequestException('Update does not belong to this project');
        }

        // 5. Check if update is frozen
        if (this.isUpdateFrozen(new Date(update.date))) {
            throw new ForbiddenException('Cannot delete updates from previous weeks');
        }

        // 6. Delete
        await this.prisma.dailyUpdate.delete({
            where: { id: updateId },
        });

        return { message: 'Update deleted successfully' };
    }

    //---------------------------------------------------------------------------------
    // PROJECT RESOURCES API
    //---------------------------------------------------------------------------------

    async getProjectResources(userId: string, projectId: string) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project exists in company
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check if user is a member OR is a manager/admin
        const isMember = await this.prisma.projectMember.findFirst({
            where: {
                projectId,
                companyMemberId: member.id,
            },
        });

        const isManagerOrAdmin = member.role === 'MANAGER' || member.role === 'ADMIN';

        if (!isMember && !isManagerOrAdmin) {
            throw new ForbiddenException('You are not a member of this project');
        }

        // 4. Get resources
        const resources = await this.prisma.projectResources.findUnique({
            where: { projectId },
            include: {
                updater: {
                    include: {
                        user: { select: { firstName: true, lastName: true } },
                    },
                },
            },
        });

        return resources;
    }

    async createOrUpdateProjectResources(userId: string, projectId: string, dto: CreateProjectResourcesDto | UpdateProjectResourcesDto) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project and permissions (Manager or PM only)
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: member.companyId,
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check if user is manager or project manager
        const isManager = project.reportingManagerId === member.id;
        const isProjectManager = project.projectManagerId === member.id;

        if (!isManager && !isProjectManager) {
            throw new ForbiddenException('Only managers and project managers can update resources');
        }

        // 4. Check if resources exist
        const existing = await this.prisma.projectResources.findUnique({
            where: { projectId },
        });

        // 5. Create or update
        if (existing) {
            // Update existing
            return this.prisma.projectResources.update({
                where: { projectId },
                data: {
                    content: dto.content,
                    links: dto.links ? (dto.links as any) : undefined,
                    updatedBy: member.id,
                },
                include: {
                    updater: {
                        include: {
                            user: { select: { firstName: true, lastName: true } },
                        },
                    },
                },
            });
        } else {
            // Create new
            return this.prisma.projectResources.create({
                data: {
                    projectId,
                    content: dto.content,
                    links: dto.links ? (dto.links as any) : undefined,
                    updatedBy: member.id,
                },
                include: {
                    updater: {
                        include: {
                            user: { select: { firstName: true, lastName: true } },
                        },
                    },
                },
            });
        }
    }

    //---------------------------------------------------------------------------------
    // LEAVE CALENDAR INTEGRATION
    //---------------------------------------------------------------------------------

    async getTeamLeaveCalendar(userId: string, projectId: string, startDate?: string, endDate?: string) {
        // 1. Validate member
        const member = await this.prisma.companyMember.findFirst({
            where: { userId, status: 'ACTIVE' },
        });

        if (!member) {
            throw new NotFoundException('Active member not found');
        }

        // 2. Validate project and permissions (Manager or PM only)
        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                companyId: member.companyId,
            },
            include: {
                members: {
                    include: {
                        member: {
                            include: {
                                user: { select: { firstName: true, lastName: true, email: true } },
                            },
                        },
                    },
                },
            },
        });

        if (!project) {
            throw new NotFoundException('Project not found');
        }

        // 3. Check if user is manager or project manager
        const isManager = project.reportingManagerId === member.id;
        const isProjectManager = project.projectManagerId === member.id;

        if (!isManager && !isProjectManager) {
            throw new ForbiddenException('Only managers and project managers can view leave calendar');
        }

        // 4. Parse date range (default to current month if not provided)
        const now = new Date();
        const start = startDate 
            ? new Date(startDate + 'T00:00:00.000Z') 
            : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const end = endDate 
            ? new Date(endDate + 'T23:59:59.999Z')
            : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

        // 5. Get all project member IDs
        const memberIds = project.members.map(m => m.companyMemberId);

        // 6. Query approved leave requests for these members in date range
        const leaveRequests = await this.prisma.leaveRequest.findMany({
            where: {
                companyMemberId: { in: memberIds },
                status: 'APPROVED',
                OR: [
                    // Leave starts within range
                    {
                        fromDate: { gte: start, lte: end },
                    },
                    // Leave ends within range
                    {
                        toDate: { gte: start, lte: end },
                    },
                    // Leave spans the entire range
                    {
                        fromDate: { lte: start },
                        toDate: { gte: end },
                    },
                ],
            },
            include: {
                member: {
                    include: {
                        user: { select: { firstName: true, lastName: true, email: true } },
                    },
                },
                leaveType: {
                    select: { name: true, code: true, colorCode: true },
                },
            },
            orderBy: [
                { fromDate: 'asc' },
            ],
        });

        // 7. Expand leave requests to individual dates
        const leaveCalendar: Array<{
            memberId: string;
            memberName: string;
            memberEmail: string;
            leaveDate: string;
            leaveType: string;
            leaveTypeCode: string;
            leaveTypeColor: string | null;
            status: string;
            halfDayType: string;
            leaveRequestId: string;
        }> = [];

        for (const leave of leaveRequests) {
            const leaveStart = new Date(leave.fromDate);
            const leaveEnd = new Date(leave.toDate);

            // Clamp to requested range
            const effectiveStart = leaveStart < start ? start : leaveStart;
            const effectiveEnd = leaveEnd > end ? end : leaveEnd;

            // Generate entries for each day
            const currentDate = new Date(effectiveStart);
            while (currentDate <= effectiveEnd) {
                leaveCalendar.push({
                    memberId: leave.companyMemberId,
                    memberName: `${leave.member.user.firstName} ${leave.member.user.lastName}`,
                    memberEmail: leave.member.user.email,
                    leaveDate: new Date(currentDate).toISOString().split('T')[0],
                    leaveType: leave.leaveType.name,
                    leaveTypeCode: leave.leaveType.code,
                    leaveTypeColor: leave.leaveType.colorCode,
                    status: leave.status,
                    halfDayType: leave.halfDayType,
                    leaveRequestId: leave.id,
                });

                currentDate.setDate(currentDate.getDate() + 1);
            }
        }

        return {
            projectId,
            startDate: start.toISOString().split('T')[0],
            endDate: end.toISOString().split('T')[0],
            teamMembers: project.members.map(m => ({
                id: m.companyMemberId,
                name: `${m.member.user.firstName} ${m.member.user.lastName}`,
                email: m.member.user.email,
            })),
            leaveCalendar,
        };
    }

}

