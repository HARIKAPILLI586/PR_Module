# TracknOW Purchase Requisition System

Enterprise purchase requisition management system with role-based workflows.

## Quick Start

```bash
git clone git@gitlab.com:TMNOW/pr_module.git
cd pr_module
npm install
cd tracknow-backend && npm install
```

See [SETUP.md](SETUP.md) for detailed installation instructions.

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  React Frontend │    │  Express API    │    │   PostgreSQL    │
│  (Port 4201)    │◄──►│  (Port 5001)    │◄──►│   Database      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Features

- **Employee Dashboard**: Create and track purchase requisitions
- **Approver Dashboard**: Review and approve/reject requests  
- **Authentication**: JWT-based with role-based access control
- **Real-time Updates**: Live status tracking
- **NetSuite Integration**: Job ID generation and sync
- **Responsive Design**: Mobile and desktop support

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/profile` - Get user profile

### Purchase Requisitions
- `POST /api/v1/pr/create` - Create new PR
- `GET /api/v1/pr/employee/:id` - Get employee PRs
- `GET /api/v1/pr/pending` - Get pending approvals
- `POST /api/v1/pr/:id/approve` - Approve PR
- `POST /api/v1/pr/:id/reject` - Reject PR

## Development

### Requirements
- Node.js 18+
- PostgreSQL 14+
- Git

### Build
```bash
npm run build
cd tracknow-backend && npm run build
```

### Test
```bash
npm test
cd tracknow-backend && npm test
```

## Deployment

### Environment Variables
Configure production environment variables in `.env` files.

### Database
Run migrations and seed data for production deployment.

### Application
Use PM2 or similar process manager for production deployment.

## License

Internal use only.