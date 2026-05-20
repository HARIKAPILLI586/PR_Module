-- ==========================================
-- TrackNow PR System - Database Schema
-- Phase 2: Convert TypeScript models to actual tables
-- ==========================================

-- Create Users table (Employee/Approver management)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    name VARCHAR(100) NOT NULL,
    department_id INTEGER NOT NULL,
    role VARCHAR(20) DEFAULT 'BUYER' CHECK (role IN ('EMPLOYEE','Department Head','BUYER','Financial Manager','CFO','CEO')),
    is_active BOOLEAN DEFAULT true,
    manager_id INTEGER REFERENCES users(id),
    subsidiary_id INTEGER,
    subsidiary_name VARCHAR(100),
    location_id INTEGER,
    location_name VARCHAR(100),
    password_hash VARCHAR(255),
    last_login_at TIMESTAMP,
    login_attempts INTEGER DEFAULT 0,
    locked_at TIMESTAMP,
    timezone VARCHAR(50) DEFAULT 'America/New_York',
    currency VARCHAR(3) DEFAULT 'USD',
    notifications BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER REFERENCES users(id),
    last_modified_by INTEGER REFERENCES users(id)
);

ALTER TABLE users
ADD COLUMN is_approver BOOLEAN DEFAULT false; 

-- Create Purchase Requisitions table (Core PR Management)
CREATE TABLE purchase_requisitions (
    id SERIAL PRIMARY KEY,
    pr_number VARCHAR(50) UNIQUE NOT NULL,
    netsuite_job_id VARCHAR(50) UNIQUE NOT NULL,
    netsuite_internal_id VARCHAR(50) UNIQUE,
    
    -- Employee Information
    employee_id INTEGER NOT NULL REFERENCES users(id),
    employee_netsuite_id VARCHAR(50) NOT NULL,
    employee_name VARCHAR(200) NOT NULL,
    employee_email VARCHAR(255) NOT NULL,
    department VARCHAR(100) NOT NULL,
    
    -- PR Content
    pr_title VARCHAR(500) NOT NULL,
    business_justification TEXT NOT NULL,
    requested_date DATE NOT NULL,
    total_amount DECIMAL(15,2) DEFAULT 0.00,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Status and Workflow
    status VARCHAR(30) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PENDING_SYNC', 'SYNCING', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED')),
    local_status VARCHAR(20) DEFAULT 'CREATED' CHECK (local_status IN ('CREATED', 'PROCESSING', 'CONFIRMED', 'FAILED')),
    
    -- Approval Information
    approver_id INTEGER REFERENCES users(id),
    approver_name VARCHAR(200),
    approval_date TIMESTAMP,
    approval_comments TEXT,
    
    -- NetSuite Integration
    subsidiary_id INTEGER NOT NULL,
    subsidiary_name VARCHAR(100) NOT NULL,
    location_id INTEGER,
    location_name VARCHAR(100),
    
    -- Hybrid Architecture Tracking
    /*id_pool_record_id INTEGER NOT NULL REFERENCES netsuite_id_pool(id),*/
    sync_status VARCHAR(20) DEFAULT 'PENDING' CHECK (sync_status IN ('PENDING', 'SYNCING', 'SYNCED', 'ERROR', 'RETRY')),
    sync_attempts INTEGER DEFAULT 0,
    last_sync_at TIMESTAMP,
    sync_error TEXT,
    queue_message_id VARCHAR(100),
    
    -- User Experience
    user_visible_status VARCHAR(200) DEFAULT 'Creating...',
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    
    -- Audit Trail
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    created_by INTEGER NOT NULL REFERENCES users(id),
    last_modified_by INTEGER REFERENCES users(id)
);

ALTER TABLE purchase_requisitions
ADD COLUMN approval_level INTEGER DEFAULT 1 CHECK (approval_level >= 1),
ADD COLUMN approval_status VARCHAR(30) DEFAULT 'PENDING' CHECK (
    approval_status IN ('PENDING', 'APPROVED', 'REJECTED', 'SKIPPED')
),
ADD COLUMN next_approver VARCHAR(100);


CREATE TABLE approval_process (
    id SERIAL PRIMARY KEY,

    role VARCHAR(20) NOT NULL,
    min_amount NUMERIC(15,2) DEFAULT 0.00,
    max_amount NUMERIC(15,2) NOT NULL,
    approval_level INTEGER NOT NULL CHECK (approval_level >0  AND approval_level <= 5),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT approval_process_role_check CHECK (
        role IN ('Department Head','BUYER','Financial Manager','CFO','CEO')
    )
);
CREATE TABLE purchase_requisitions_lines (
    id SERIAL PRIMARY KEY,
    purchase_requisition_id INTEGER NOT NULL,
    line_number INTEGER NOT NULL,
    item_code VARCHAR(100) NOT NULL,
    item_name VARCHAR(200) NOT NULL,
    item_description VARCHAR(500),
    account_code VARCHAR(100),
    account_name VARCHAR(200),
    vendor VARCHAR(200) NOT NULL,
    quantity NUMERIC(12,2) NOT NULL DEFAULT 1,
    unit_price NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    location VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Foreign key constraint
    CONSTRAINT purchase_requisitions_lines_prid_fkey FOREIGN KEY (purchase_requisition_id)
        REFERENCES purchase_requisitions(id) ON DELETE CASCADE
);

-- Optional: Index for faster lookups by PR
CREATE INDEX idx_purchase_requisitions_lines_prid ON purchase_requisitions_lines(purchase_requisition_id);

-- Add foreign key constraints
ALTER TABLE netsuite_id_pool ADD CONSTRAINT fk_netsuite_pool_pr 
    FOREIGN KEY (pr_id) REFERENCES purchase_requisitions(id);

-- Create Performance Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_employee_id ON users(employee_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department ON users(department_id);

CREATE INDEX idx_pool_available ON netsuite_id_pool(is_used, status) WHERE status = 'AVAILABLE';
CREATE INDEX idx_pool_sequence ON netsuite_id_pool(netsuite_sequence_number);
CREATE INDEX idx_pool_expires ON netsuite_id_pool(expires_at);
CREATE INDEX idx_pool_batch ON netsuite_id_pool(batch_id);

CREATE INDEX idx_pr_employee ON purchase_requisitions(employee_id);
CREATE INDEX idx_pr_status ON purchase_requisitions(status);
CREATE INDEX idx_pr_sync_status ON purchase_requisitions(sync_status);
CREATE INDEX idx_pr_netsuite_job ON purchase_requisitions(netsuite_job_id);
CREATE INDEX idx_pr_created_at ON purchase_requisitions(created_at);

-- Insert Test Data for Development
INSERT INTO users (employee_id, email, first_name, last_name, department, department_id, role, subsidiary_id, subsidiary_name) VALUES
('EMP001', 'john.doe@company.com', 'John', 'Doe', 'Engineering', 1, 'EMPLOYEE', 1, 'Main Company'),
('EMP002', 'jane.manager@company.com', 'Jane', 'Manager', 'Engineering', 2, 'APPROVER', 1, 'Main Company'),
('EMP003', 'admin.user@company.com', 'Admin', 'User', 'IT', 3, 'ADMIN', 1, 'Main Company');

INSERT INTO approval_process (role, min_amount, max_amount, approval_level)
VALUES
('Department Head', 0.0, 0, 1),
('Buyer', 0.0, 1000.00, 2),
('Financial Manager', 1001.00, 5000.00, 3),
('CFO', 5001.00, 50000.00, 4),
('CEO', 50001.00, 5000000.00, 5);

CREATE TABLE subsidiary (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    country VARCHAR(50) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    state VARCHAR(50),

    parent_subsidiary_id INTEGER,  -- Self-referencing FK
    CONSTRAINT fk_parent_subsidiary FOREIGN KEY (parent_subsidiary_id) REFERENCES subsidiary(id),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO subsidiary (name, country, currency, state)
VALUES ('VDUra', 'USA', 'USD', 'San Jones');

CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    
    name TEXT NOT NULL UNIQUE,                          -- Department name
    internal_id VARCHAR(50) UNIQUE,                     -- External system reference
    
    department_head_id INTEGER NOT NULL,                -- FK to users(id)
    buyer_id INTEGER,                                   -- Optional FK to users(id)
    
    subsidiary_id INTEGER NOT NULL,                     -- FK to subsidiary(id)
    parent_department_id INTEGER,                       -- FK to departments(id) for hierarchy
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key Constraints
    CONSTRAINT fk_department_head FOREIGN KEY (department_head_id) REFERENCES users(id),
    CONSTRAINT fk_buyer FOREIGN KEY (buyer_id) REFERENCES users(id),
    CONSTRAINT fk_subsidiary FOREIGN KEY (subsidiary_id) REFERENCES subsidiary(id),
    CONSTRAINT fk_parent_department FOREIGN KEY (parent_department_id) REFERENCES departments(id)
);

INSERT INTO departments (
internal_id,
  name,
  department_head_id,
  buyer_id,
  subsidiary_id
) VALUES
  ('1','R&D', 2, 2, 1),
  ('3','Sales & Marketing', 3, 2, 1),
  ('2','Engineering', 3, 6, 1);

CREATE TABLE vendors (
    id SERIAL PRIMARY KEY,
    netsuite_internal_id TEXT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Verify table creation
SELECT 'Tables created successfully!' as status;
