CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- CORE MASTER TABLES
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    industry VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    contact_email TEXT,
    contact_email_hash VARCHAR(64),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    employee_code VARCHAR(60),
    full_name VARCHAR(120),
    designation VARCHAR(120),
    department VARCHAR(120),
    employment_type VARCHAR(50),
    cost_per_hour DECIMAL,
    aadhar_card TEXT,
    join_date DATE,
    highest_qualification VARCHAR(150),
    previous_organization VARCHAR(150),
    skills TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    employee_id VARCHAR(60),
    first_name VARCHAR(80),
    last_name VARCHAR(80),
    full_name VARCHAR(120),
    email TEXT,
    email_hash VARCHAR(64),
    password_hash TEXT,
    department VARCHAR(120),
    role VARCHAR(20) DEFAULT 'Employee',
    phone VARCHAR(50),
    profile_picture TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    account_status VARCHAR(30) DEFAULT 'Pending Approval',
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP,
    last_login TIMESTAMP,
    password_changed_at TIMESTAMP,
    must_change_password BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS login_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    identifier VARCHAR(255),
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    logout_time TIMESTAMP,
    ip_address VARCHAR(80),
    browser TEXT,
    success BOOLEAN NOT NULL,
    failure_reason VARCHAR(120),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(120) NOT NULL,
    entity_type VARCHAR(120) NOT NULL,
    entity_id UUID,
    old_values JSONB DEFAULT '{}'::jsonb,
    new_values JSONB DEFAULT '{}'::jsonb,
    ip_address VARCHAR(80),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    category VARCHAR(120),
    status VARCHAR(20) DEFAULT 'Active',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    category VARCHAR(120),
    contact_email TEXT,
    contact_email_hash VARCHAR(64),
    phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS item_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(60),
    name VARCHAR(150) NOT NULL,
    category VARCHAR(120),
    unit VARCHAR(50),
    default_cost DECIMAL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS service_master (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(60),
    name VARCHAR(150) NOT NULL,
    category VARCHAR(120),
    billing_type VARCHAR(80),
    default_rate DECIMAL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PROJECTS
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    project_code VARCHAR(50),
    name VARCHAR(200),
    description TEXT,
    start_date DATE,
    end_date DATE,
    budget DECIMAL,
    rag_status VARCHAR(50),
    project_status VARCHAR(40) DEFAULT 'Active',
    progress INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profile_change_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    requested_values JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(30) DEFAULT 'Pending',
    admin_comment TEXT,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_definitions (
    project_id UUID PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
    project_manager VARCHAR(150),
    industry_vertical VARCHAR(120),
    priority_level VARCHAR(80),
    executive_summary TEXT,
    planned_start DATE,
    planned_end DATE,
    definition_status VARCHAR(50) DEFAULT 'Draft',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_scope_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    item VARCHAR(255) NOT NULL,
    complexity VARCHAR(50),
    owner VARCHAR(150),
    notes TEXT,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    target_date DATE,
    status VARCHAR(50) DEFAULT 'Planned',
    owner VARCHAR(150),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_risks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    impact VARCHAR(50),
    probability VARCHAR(50),
    mitigation TEXT,
    owner VARCHAR(150),
    status VARCHAR(50) DEFAULT 'Open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_stakeholders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    role VARCHAR(120),
    influence VARCHAR(50),
    contact_email TEXT,
    contact_email_hash VARCHAR(64),
    organization VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_bom_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    item_name VARCHAR(150) NOT NULL,
    category VARCHAR(120),
    quantity DECIMAL DEFAULT 1,
    unit_cost DECIMAL DEFAULT 0,
    vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- EXECUTION / DELIVERY
CREATE TABLE IF NOT EXISTS sprints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(100),
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    sprint_id UUID REFERENCES sprints(id) ON DELETE SET NULL,
    activity VARCHAR(255),
    assignee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    due_date DATE,
    priority VARCHAR(50),
    status VARCHAR(50),
    blocker TEXT,
    blocker_owner VARCHAR(120),
    task_type VARCHAR(50),
    position INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS task_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    changed_by UUID
);

CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    file_name VARCHAR(255),
    file_path TEXT,
    current_version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    version_number INTEGER,
    file_path TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS call_recordings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    meeting_date DATE,
    title VARCHAR(255),
    recording_path TEXT,
    transcript TEXT,
    summary TEXT,
    attendees TEXT,
    participants_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255),
    content TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- WORKFLOW / AUTOMATION SUPPORT
CREATE TABLE IF NOT EXISTS workflow_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    command TEXT NOT NULL,
    intent VARCHAR(120),
    status VARCHAR(30) DEFAULT 'pending',
    plan JSONB DEFAULT '[]'::jsonb,
    final_output JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workflow_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_run_id UUID REFERENCES workflow_runs(id) ON DELETE CASCADE,
    step_order INTEGER NOT NULL,
    tool_name VARCHAR(120) NOT NULL,
    status VARCHAR(30) DEFAULT 'pending',
    worker_name VARCHAR(120) DEFAULT 'api-worker',
    step_input JSONB DEFAULT '{}'::jsonb,
    step_output JSONB DEFAULT '{}'::jsonb,
    error_message TEXT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workflow_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_run_id UUID REFERENCES workflow_runs(id) ON DELETE CASCADE,
    workflow_step_id UUID REFERENCES workflow_steps(id) ON DELETE CASCADE,
    log_level VARCHAR(20) DEFAULT 'info',
    message TEXT NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workflow_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    original_name TEXT NOT NULL,
    stored_path TEXT NOT NULL,
    mime_type VARCHAR(255),
    size_bytes BIGINT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scheduled_meetings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_run_id UUID REFERENCES workflow_runs(id) ON DELETE SET NULL,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    agenda TEXT,
    scheduled_for TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workflow_deliveries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_run_id UUID REFERENCES workflow_runs(id) ON DELETE CASCADE,
    recipient_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    delivery_type VARCHAR(50) DEFAULT 'inbox',
    subject VARCHAR(255),
    content TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SAFETY / COMPATIBILITY ALTERATIONS
ALTER TABLE users
ADD COLUMN IF NOT EXISTS employee_id VARCHAR(60);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS first_name VARCHAR(80);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS last_name VARCHAR(80);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS email_hash VARCHAR(64);

ALTER TABLE users
ALTER COLUMN email TYPE TEXT;

ALTER TABLE clients
ALTER COLUMN contact_email TYPE TEXT;

ALTER TABLE vendors
ALTER COLUMN contact_email TYPE TEXT;

ALTER TABLE project_stakeholders
ALTER COLUMN contact_email TYPE TEXT;

ALTER TABLE employees
ALTER COLUMN aadhar_card TYPE TEXT;

ALTER TABLE clients
ADD COLUMN IF NOT EXISTS contact_email_hash VARCHAR(64);

ALTER TABLE vendors
ADD COLUMN IF NOT EXISTS contact_email_hash VARCHAR(64);

ALTER TABLE project_stakeholders
ADD COLUMN IF NOT EXISTS contact_email_hash VARCHAR(64);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS department VARCHAR(120);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'Employee';

ALTER TABLE users
ADD COLUMN IF NOT EXISTS phone VARCHAR(50);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS profile_picture TEXT;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS account_status VARCHAR(30) DEFAULT 'Pending Approval';

ALTER TABLE users
ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT FALSE;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES users(id) ON DELETE SET NULL;

UPDATE users
SET role = CASE
    WHEN role = 'admin' THEN 'Admin'
    WHEN role = 'general_user' THEN 'Employee'
    ELSE COALESCE(role, 'Employee')
END;

ALTER TABLE users
ALTER COLUMN role SET DEFAULT 'Employee';

UPDATE users
SET account_status = CASE
    WHEN is_active = FALSE THEN 'Inactive'
    ELSE COALESCE(account_status, 'Active')
END;

ALTER TABLE call_recordings
ADD COLUMN IF NOT EXISTS attendees TEXT;

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS project_status VARCHAR(40) DEFAULT 'Active';

ALTER TABLE roles
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Active';

UPDATE roles
SET status = 'Active'
WHERE status IS NULL OR TRIM(status) = '';

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS employee_code VARCHAR(60);

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS role_id UUID;

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS aadhar_card VARCHAR(20);

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS join_date DATE;

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS highest_qualification VARCHAR(150);

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS previous_organization VARCHAR(150);

ALTER TABLE employees
ADD COLUMN IF NOT EXISTS skills TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE table_name = 'employees'
          AND constraint_name = 'employees_role_id_fkey'
    ) THEN
        ALTER TABLE employees
        ADD CONSTRAINT employees_role_id_fkey
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE SET NULL;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE table_name = 'task_status_history'
          AND constraint_name = 'task_status_history_task_id_fkey'
    ) THEN
        ALTER TABLE task_status_history
        DROP CONSTRAINT task_status_history_task_id_fkey;
    END IF;
END $$;

ALTER TABLE task_status_history
ADD CONSTRAINT task_status_history_task_id_fkey
FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE;

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_users_email_hash
ON users (email_hash);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_hash_unique
ON users (email_hash)
WHERE email_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_employee_id_unique
ON users (LOWER(employee_id))
WHERE employee_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_login_audit_logs_user_time
ON login_audit_logs (user_id, login_time DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_time
ON audit_logs (entity_type, entity_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_time
ON audit_logs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_clients_contact_email_hash
ON clients (contact_email_hash);

CREATE INDEX IF NOT EXISTS idx_vendors_contact_email_hash
ON vendors (contact_email_hash);

CREATE INDEX IF NOT EXISTS idx_project_stakeholders_contact_email_hash
ON project_stakeholders (contact_email_hash);

CREATE INDEX IF NOT EXISTS idx_clients_organization_id
ON clients (organization_id);

CREATE INDEX IF NOT EXISTS idx_employees_organization_id
ON employees (organization_id);

CREATE INDEX IF NOT EXISTS idx_employees_role_id
ON employees (role_id);

CREATE INDEX IF NOT EXISTS idx_employees_employee_code
ON employees (employee_code);

CREATE INDEX IF NOT EXISTS idx_projects_organization_id
ON projects (organization_id);

CREATE INDEX IF NOT EXISTS idx_projects_client_id
ON projects (client_id);

CREATE INDEX IF NOT EXISTS idx_projects_created_at
ON projects (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_scope_items_project_id
ON project_scope_items (project_id);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project_id
ON project_milestones (project_id);

CREATE INDEX IF NOT EXISTS idx_project_milestones_target_date
ON project_milestones (target_date);

CREATE INDEX IF NOT EXISTS idx_project_risks_project_id
ON project_risks (project_id);

CREATE INDEX IF NOT EXISTS idx_project_stakeholders_project_id
ON project_stakeholders (project_id);

CREATE INDEX IF NOT EXISTS idx_project_bom_items_project_id
ON project_bom_items (project_id);

CREATE INDEX IF NOT EXISTS idx_sprints_project_id
ON sprints (project_id);

CREATE INDEX IF NOT EXISTS idx_tasks_project_id
ON tasks (project_id);

CREATE INDEX IF NOT EXISTS idx_tasks_sprint_id
ON tasks (sprint_id);

CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id
ON tasks (assignee_id);

CREATE INDEX IF NOT EXISTS idx_tasks_due_date
ON tasks (due_date);

CREATE INDEX IF NOT EXISTS idx_task_status_history_task_id
ON task_status_history (task_id);

CREATE INDEX IF NOT EXISTS idx_documents_project_id
ON documents (project_id);

CREATE INDEX IF NOT EXISTS idx_document_versions_document_id
ON document_versions (document_id);

CREATE INDEX IF NOT EXISTS idx_call_recordings_project_id
ON call_recordings (project_id);

CREATE INDEX IF NOT EXISTS idx_project_notes_project_id
ON project_notes (project_id);

CREATE INDEX IF NOT EXISTS idx_profile_change_requests_user_status
ON profile_change_requests (user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_workflow_runs_created_at
ON workflow_runs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_workflow_steps_run_order
ON workflow_steps (workflow_run_id, step_order);

CREATE INDEX IF NOT EXISTS idx_workflow_logs_run_created_at
ON workflow_logs (workflow_run_id, created_at DESC);

-- DATA CONSISTENCY UPDATE
UPDATE projects p
SET
    start_date = COALESCE(p.start_date, pd.planned_start),
    end_date = COALESCE(p.end_date, pd.planned_end)
FROM project_definitions pd
WHERE pd.project_id = p.id
  AND (
      (p.start_date IS NULL AND pd.planned_start IS NOT NULL) OR
      (p.end_date IS NULL AND pd.planned_end IS NOT NULL)
  );
