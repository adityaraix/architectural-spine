# GatiGrid HRMS - Human Resource Management System

A comprehensive HRMS solution built with modern technologies for efficient workforce management.

## 🚀 Tech Stack

### Backend
- **NestJS** - Scalable Node.js framework with TypeScript
- **Prisma** - Type-safe database ORM
- **PostgreSQL** - Robust relational database
- **JWT** - Secure authentication
- **Swagger** - API documentation
- **NodeMailer** - Email service integration

### Frontend
- **React 18** - Modern UI library with hooks
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **TailwindCSS** - Utility-first CSS framework
- **Shadcn/ui** - Beautiful component library
- **TanStack Query** - Server state management
- **React Hook Form** - Form handling with validation
- **Framer Motion** - Smooth animations

## 🏗️ Architecture

### State Management Strategy
- **TanStack Query** - Server state, caching, and synchronization
- **React Context** - Global client state (auth, theme)
- **React Hook Form** - Form state and validation
- **Local State (useState)** - Component-specific state
- **URL State (React Router)** - Navigation and routing state

### Security Features
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Rate limiting on sensitive endpoints
- Email verification system
- Password reset functionality
- CORS configuration for cross-origin requests

## 📋 Features

### Core Modules
- **Authentication & Authorization** - Secure login, registration, role management
- **Employee Management** - Complete employee lifecycle management
- **Attendance Tracking** - Session-based attendance with multiple session types
- **Leave Management** - Comprehensive leave policies and approval workflows
- **Department Management** - Organizational structure management
- **Project Management** - Project tracking with daily updates
- **Ticket System** - Internal support and issue tracking
- **Company Settings** - Configurable company policies and preferences

### Advanced Features
- **Dashboard Analytics** - Role-based dashboards with insights
- **Holiday Management** - Company holiday calendar with bulk import
- **Invitation System** - Employee invitation and onboarding
- **Audit Logging** - Complete activity tracking
- **Email Notifications** - Automated email workflows
- **CSV Import/Export** - Bulk data operations
- **Multi-role Support** - Admin, HR, Manager, Employee roles

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ and npm/yarn
- PostgreSQL 12+
- Git

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Configure your database and email settings in .env
npx prisma migrate dev
npx prisma generate
npm run start:dev
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Configure API base URL in .env
npm run dev
```

### Environment Variables

#### Backend (.env)
```env
DATABASE_URL="postgresql://username:password@localhost:5432/hrms"
JWT_SECRET=your-jwt-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@company.com
SMTP_PASS=your-app-password
FRONTEND_URL=http://localhost:8080
```

#### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:3000
```

## 📚 API Documentation

Once the backend is running, access the Swagger documentation at:
```
http://localhost:3000/api/docs
```

## 🔐 Default Access

After setup, create your first admin user through the company registration flow. The system supports:
- **Super Admin** - Platform-level access
- **Admin** - Company-level full access
- **HR** - Human resources management
- **Manager** - Team management capabilities
- **Employee** - Self-service features

## 🏢 Company Onboarding

1. Register your company with admin credentials
2. Complete company profile setup
3. Configure departments and organizational structure
4. Set up leave policies and company holidays
5. Invite employees to join the platform
6. Configure notification preferences and integrations

## 📱 Key Workflows

### Employee Lifecycle
1. **Invitation** - HR/Admin invites employee via email
2. **Onboarding** - Employee accepts invitation and completes profile
3. **Daily Operations** - Attendance, leave requests, project updates
4. **Performance** - Regular reviews and feedback cycles
5. **Offboarding** - Structured exit process

### Attendance Management
- **Session-based tracking** - Work, Break, Lunch sessions
- **Flexible timing** - Multiple check-ins/check-outs per day
- **Holiday integration** - Automatic holiday marking
- **Team visibility** - Manager dashboard for team attendance

### Leave Management
- **Policy-driven** - Configurable leave types and quotas
- **Approval workflows** - Multi-level approval processes
- **Balance tracking** - Real-time leave balance calculations
- **Calendar integration** - Visual leave calendar for planning

## 🔧 Development

### Code Quality
- ESLint and Prettier for code formatting
- TypeScript for type safety
- Comprehensive error handling
- Structured logging (production-ready)

### Testing
```bash
# Backend tests
cd backend && npm run test

# Frontend tests
cd frontend && npm run test
```

### Building for Production
```bash
# Backend
cd backend && npm run build

# Frontend
cd frontend && npm run build
```

## 🚀 Deployment

The application is designed for easy deployment on cloud platforms:
- **Backend** - Can be deployed on Heroku, AWS, DigitalOcean
- **Frontend** - Can be deployed on Vercel, Netlify, AWS S3
- **Database** - PostgreSQL on AWS RDS, Google Cloud SQL, or similar

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with proper testing
4. Submit a pull request with detailed description

## 📄 License

This project is proprietary software developed for internal use.

## 🆘 Support

For technical support or questions:
- Check the API documentation at `/api/docs`
- Review the codebase documentation
- Contact the development team

---

**Built with ❤️ for modern workforce management**