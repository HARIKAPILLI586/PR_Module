# TracknOW Purchase Requisition System - Windows Setup Guide

## Prerequisites for Windows Users

### 1. Required Software Installation

#### Node.js (Required)
```bash
# Download and install Node.js LTS (18.x or higher)
# Visit: https://nodejs.org/en/download/
# Verify installation:
node --version  # Should show v18.x.x or higher
npm --version   # Should show 9.x.x or higher
```

#### Git (Required)
```bash
# Download and install Git for Windows
# Visit: https://git-scm.com/download/win
# Verify installation:
git --version
```

#### PostgreSQL (Required for Database)
```bash
# Download and install PostgreSQL 14+
# Visit: https://www.postgresql.org/download/windows/
# During installation, remember the postgres user password
# Default port: 5432
```

#### Code Editor (Recommended)
```bash
# Visual Studio Code
# Visit: https://code.visualstudio.com/download
```

### 2. Windows-Specific Configuration

#### PowerShell Execution Policy
```powershell
# Run PowerShell as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

#### Environment Variables Setup
Create `.env` file in `tracknow-backend/` directory:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=tracknow_pr_system
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_DIALECT=postgres

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production

# Server Configuration
PORT=5001
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:4201
```

## Installation Steps

### Step 1: Clone Repository
```bash
git clone git@gitlab.com:TMNOW/pr_module.git
cd pr_module
```

### Step 2: Frontend Setup
```bash
# Install frontend dependencies
npm install

# Install cross-env for Windows compatibility (already included)
npm install --save-dev cross-env
```

### Step 3: Backend Setup
```bash
# Navigate to backend directory
cd tracknow-backend

# Install backend dependencies
npm install

# Create environment file
# Copy the .env example above and save as .env
```

### Step 4: Database Setup
```sql
-- Connect to PostgreSQL as postgres user
-- Create database
CREATE DATABASE tracknow_pr_system;

-- Create users table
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

-- Create sample users with demo passwords
INSERT INTO users (employee_id, email, name, role, department, location, subsidiary) VALUES
('EMP001', 'john.doe@company.com', 'John Doe', 'EMPLOYEE', 'Engineering', 'San Francisco', 'Parent Company : US - 1'),
('MGR001', 'jane.manager@company.com', 'Jane Manager', 'APPROVER', 'Management', 'New York', 'Parent Company : US - 1'),
('ADM001', 'admin.user@company.com', 'Admin User', 'ADMIN', 'IT', 'Austin', 'Parent Company : US - 1');
```

## Running the Application

### Terminal 1: Start Backend
```bash
cd tracknow-backend
npm run dev
```
Expected output:
```
🚀 TrackNow PR Smart Hub running on port 5001
✅ Database connection established successfully
```

### Terminal 2: Start Frontend
```bash
# From project root
npm start
```
Expected output:
```
Compiled successfully!
Local: http://localhost:4201
```

## Testing Login Credentials

Use these demo credentials to test the application:

**Employee Login:**
- Email: `john.doe@company.com`
- Password: `employee123`

**Approver Login:**
- Email: `jane.manager@company.com`
- Password: `approver123`

**Admin Login:**
- Email: `admin.user@company.com`
- Password: `admin123`

## Windows-Specific Troubleshooting

### 1. Script Execution Issues
If you get "cannot be loaded because running scripts is disabled":
```powershell
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
```

### 2. Port Conflicts
If ports 4201 or 5001 are in use:
```bash
# Check what's using the port
netstat -ano | findstr :4201
netstat -ano | findstr :5001

# Kill process if needed
taskkill /PID <process_id> /F
```

### 3. Database Connection Issues
```bash
# Test PostgreSQL connection
psql -h localhost -p 5432 -U postgres -d tracknow_pr_system
```

### 4. Node Module Issues
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rmdir /s node_modules
del package-lock.json
npm install
```


## Security Notes

1. Change default JWT secret in production
2. Use environment-specific database credentials
3. Enable Windows Firewall rules for development ports
4. Keep Node.js and npm updated to latest versions

## Production Deployment Notes

For production deployment on Windows Server:
1. Use PM2 for process management
2. Configure IIS as reverse proxy
3. Set up Windows Service for auto-start
4. Configure SQL Server or managed PostgreSQL
5. Use environment-specific configuration files
