# TracknOW Purchase Requisition System

## Prerequisites

### Required Software
- Node.js 18.x or higher
- PostgreSQL 14.x or higher  
- Git

### Windows Users
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## Installation

### 1. Clone Repository
```bash
git clone git@gitlab.com:TMNOW/pr_module.git
cd pr_module
```

### 2. Frontend Setup
```bash
npm install
```

### 3. Backend Setup
```bash
cd tracknow-backend
npm install
```

### 4. Database Configuration

Create `tracknow-backend/.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=tracknow_pr_system
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_minimum_32_characters
PORT=5001
NODE_ENV=development
FRONTEND_URL=http://localhost:4201
```

### 5. Database Setup
```sql
CREATE DATABASE tracknow_pr_system;

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('EMPLOYEE', 'APPROVER', 'ADMIN')),
    department VARCHAR(255),
    location VARCHAR(255),
    subsidiary VARCHAR(255),
    password_hash VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    is_locked BOOLEAN DEFAULT false,
    failed_login_attempts INTEGER DEFAULT 0,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (employee_id, email, name, role, department, location, subsidiary) VALUES
('EMP001', 'john.doe@company.com', 'John Doe', 'EMPLOYEE', 'Engineering', 'San Francisco', 'Parent Company : US - 1'),
('MGR001', 'jane.manager@company.com', 'Jane Manager', 'APPROVER', 'Management', 'New York', 'Parent Company : US - 1'),
('ADM001', 'admin.user@company.com', 'Admin User', 'ADMIN', 'IT', 'Austin', 'Parent Company : US - 1');
```

## Running the Application

### Backend
```bash
cd tracknow-backend
npm run dev
```

### Frontend
```bash
npm start
```

Access: http://localhost:4201

## Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Employee | john.doe@company.com | employee123 |
| Approver | jane.manager@company.com | approver123 |
| Admin | admin.user@company.com | admin123 |

## Tech Stack

- Frontend: React 19, TypeScript, Material-UI
- Backend: Node.js, Express, PostgreSQL, JWT
- Database: PostgreSQL with Sequelize ORM

