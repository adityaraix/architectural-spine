import { TicketStatus, TicketCategory, TicketPriority } from "@prisma/client";

export class TicketResponseDto {
    id: string;
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    status: TicketStatus;
    tags: string[];
    dueDate?: Date;
    resolvedAt?: Date;
    closedAt?: Date;
    withdrawnAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    
    creator: {
        id: string;
        firstName?: string;
        lastName?: string;
        email: string;
        jobTitle?: string;
        department?: {
            id: string;
            name: string;
        };
    };
    
    assignedTo?: {
        id: string;
        firstName?: string;
        lastName?: string;
        email: string;
        jobTitle?: string;
        department?: {
            id: string;
            name: string;
        };
    };
    
    responses?: ResponseDto[];
    attachments?: AttachmentDto[];
    assignments?: AssignmentDto[];
}

export class ResponseDto {
    id: string;
    content: string;
    isPrivate: boolean;
    isSolution: boolean;
    createdAt: Date;
    updatedAt: Date;
    
    author: {
        id: string;
        firstName?: string;
        lastName?: string;
        email: string;
        jobTitle?: string;
    };
    
    attachments?: AttachmentDto[];
}

export class AttachmentDto {
    id: string;
    fileName: string;
    originalName: string;
    mimeType: string;
    fileSize: number;
    createdAt: Date;
}

export class AssignmentDto {
    id: string;
    assignedAt: Date;
    note?: string;
    
    assignedBy: {
        id: string;
        firstName?: string;
        lastName?: string;
        email: string;
    };
    
    assignedTo: {
        id: string;
        firstName?: string;
        lastName?: string;
        email: string;
    };
}

export class TicketListResponseDto {
    tickets: TicketResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}