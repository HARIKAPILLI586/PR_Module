-- TrackNow PR System Database Schema
-- This script creates all necessary tables for the hybrid NetSuite architecture

-- Create ENUM types first
CREATE TYPE enum_users_role AS ENUM ('EMPLOYEE', 'APPROVER', 'ADMIN');
CREATE TYPE enum_netsuite_id_pool_status AS ENUM ('AVAILABLE', 'ALLOCATED', 'EXPIRED', 'INVALID');
CREATE TYPE enum_purchase_requisitions_status AS ENUM ('DRAFT', 'PENDING_SYNC', 'SYNCING', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE enum_purchase_requisitions_localStatus AS ENUM ('CREATED', 'PROCESSING', 'CONFIRMED', 'FAILED');
CREATE TYPE enum_purchase_requisitions_syncStatus AS ENUM ('PENDING', 'SYNCING', 'SYNCED', 'ERROR', 'RETRY');

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    "employeeId" VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    "departmentId" INTEGER NOT NULL,
    role enum_users_role NOT NULL DEFAULT 'EMPLOYEE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "managerId" INTEGER,
    "subsidiaryId" INTEGER,
    "subsidiaryName" VARCHAR(100),
    "locationId" INTEGER,
    "locationName" VARCHAR(100),
    "passwordHash" VARCHAR(255),
    "lastLoginAt" TIMESTAMP WITH TIME ZONE,
    "loginAttempts" INTEGER DEFAULT 0,
    "lockedAt" TIMESTAMP WITH TIME ZONE,
    timezone VARCHAR(50) NOT NULL DEFAULT 'America/New_York',
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    notifications BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "createdBy" INTEGER,
    "lastModifiedBy" INTEGER
);

-- Create indexes for users table
CREATE INDEX IF NOT EXISTS users_department_id ON users ("departmentId");
CREATE INDEX IF NOT EXISTS users_role ON users (role);
CREATE INDEX IF NOT EXISTS users_is_active ON users ("isActive");
CREATE INDEX IF NOT EXISTS users_subsidiary_id ON users ("subsidiaryId");
CREATE INDEX IF NOT EXISTS users_manager_id ON users ("managerId");

-- NetSuite ID Pool table
CREATE TABLE IF NOT EXISTS netsuite_id_pool (
    id SERIAL PRIMARY KEY,
    "netsuiteJobId" VARCHAR(50) NOT NULL UNIQUE,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "reservedAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "allocatedAt" TIMESTAMP WITH TIME ZONE,
    "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
    "prId" INTEGER,
    "sessionId" VARCHAR(100),
    "batchId" VARCHAR(50) NOT NULL,
    "netsuiteSequenceNumber" INTEGER NOT NULL,
    status enum_netsuite_id_pool_status NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for netsuite_id_pool table
CREATE INDEX IF NOT EXISTS netsuite_id_pool_is_used_status ON netsuite_id_pool ("isUsed", status);
CREATE INDEX IF NOT EXISTS netsuite_id_pool_expires_at ON netsuite_id_pool ("expiresAt");
CREATE INDEX IF NOT EXISTS netsuite_id_pool_reserved_at ON netsuite_id_pool ("reservedAt");
CREATE INDEX IF NOT EXISTS netsuite_id_pool_batch_id ON netsuite_id_pool ("batchId");
CREATE INDEX IF NOT EXISTS netsuite_id_pool_netsuite_sequence_number ON netsuite_id_pool ("netsuiteSequenceNumber");

-- Purchase Requisitions table
CREATE TABLE IF NOT EXISTS purchase_requisitions (
    id SERIAL PRIMARY KEY,
    "prNumber" VARCHAR(50) NOT NULL UNIQUE,
    "netsuiteJobId" VARCHAR(50) NOT NULL UNIQUE,
    "netsuiteInternalId" VARCHAR(50) UNIQUE,
    "employeeId" INTEGER NOT NULL,
    "employeeNetsuiteId" VARCHAR(50) NOT NULL,
    "employeeName" VARCHAR(200) NOT NULL,
    "employeeEmail" VARCHAR(255) NOT NULL,
    department VARCHAR(100) NOT NULL,
    "prTitle" VARCHAR(500) NOT NULL,
    "businessJustification" TEXT NOT NULL,
    "requestedDate" TIMESTAMP WITH TIME ZONE NOT NULL,
    "totalAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    status enum_purchase_requisitions_status NOT NULL DEFAULT 'DRAFT',
    "localStatus" enum_purchase_requisitions_localStatus NOT NULL DEFAULT 'CREATED',
    "approverId" INTEGER,
    "approverName" VARCHAR(200),
    "approvalDate" TIMESTAMP WITH TIME ZONE,
    "approvalComments" TEXT,
    "subsidiaryId" INTEGER NOT NULL,
    "subsidiaryName" VARCHAR(100) NOT NULL,
    "locationId" INTEGER,
    "locationName" VARCHAR(100),
    "idPoolRecordId" INTEGER NOT NULL,
    "syncStatus" enum_purchase_requisitions_syncStatus NOT NULL DEFAULT 'PENDING',
    "syncAttempts" INTEGER NOT NULL DEFAULT 0,
    "lastSyncAt" TIMESTAMP WITH TIME ZONE,
    "syncError" TEXT,
    "queueMessageId" VARCHAR(100),
    "userVisibleStatus" VARCHAR(200) NOT NULL DEFAULT 'Creating...',
    "progressPercentage" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "createdBy" INTEGER NOT NULL,
    "lastModifiedBy" INTEGER
);

-- Create indexes for purchase_requisitions table
CREATE INDEX IF NOT EXISTS purchase_requisitions_employee_id ON purchase_requisitions ("employeeId");
CREATE INDEX IF NOT EXISTS purchase_requisitions_status ON purchase_requisitions (status);
CREATE INDEX IF NOT EXISTS purchase_requisitions_sync_status ON purchase_requisitions ("syncStatus");
--CREATE INDEX IF NOT EXISTS purchase_requisitions_id_pool_record_id ON purchase_requisitions ("idPoolRecordId");
CREATE INDEX IF NOT EXISTS purchase_requisitions_created_at ON purchase_requisitions ("createdAt");

-- Insert sample users for testing
INSERT INTO users ("employeeId", email, "firstName", "lastName", department, "departmentId", role, "subsidiaryId", "subsidiaryName", "createdBy") 
VALUES 
    ('1', 'employee1', 'John', 'Doe', 'Engineering', 1, 'EMPLOYEE', 1, 'Parent Company : US - 1', 1),
    ('2', 'approver1', 'Jane', 'Smith', 'Management', 2, 'APPROVER', 1, 'Parent Company : US - 1', 1)
ON CONFLICT ("employeeId") DO NOTHING;

-- Insert some sample NetSuite IDs for testing
INSERT INTO netsuite_id_pool ("netsuiteJobId", "reservedAt", "expiresAt", "batchId", "netsuiteSequenceNumber", status)
VALUES 
    ('PR-10001', NOW(), NOW() + INTERVAL '72 hours', 'INITIAL_BATCH', 10001, 'AVAILABLE'),
    ('PR-10002', NOW(), NOW() + INTERVAL '72 hours', 'INITIAL_BATCH', 10002, 'AVAILABLE'),
    ('PR-10003', NOW(), NOW() + INTERVAL '72 hours', 'INITIAL_BATCH', 10003, 'AVAILABLE'),
    ('PR-10004', NOW(), NOW() + INTERVAL '72 hours', 'INITIAL_BATCH', 10004, 'AVAILABLE'),
    ('PR-10005', NOW(), NOW() + INTERVAL '72 hours', 'INITIAL_BATCH', 10005, 'AVAILABLE')
ON CONFLICT ("netsuiteJobId") DO NOTHING;

-- Update timestamps trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_netsuite_id_pool_updated_at BEFORE UPDATE ON netsuite_id_pool FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_purchase_requisitions_updated_at BEFORE UPDATE ON purchase_requisitions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO satwik;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO satwik;