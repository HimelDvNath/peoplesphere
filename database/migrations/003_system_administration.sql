
-- =====================================================
-- Migration: 003_system_administration
-- Module: System Administration
-- Database: PostgreSQL
-- =====================================================

-- 1. Users
-- One employee can have only one user account.
-- Username will be generated from employee_code.
-- Password hash remains NULL until password setup.

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    employee_id UUID NOT NULL UNIQUE
        REFERENCES employees(id) ON DELETE RESTRICT,

    username VARCHAR(100) NOT NULL,

    password_hash TEXT,

    account_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (
            account_status IN (
                'PENDING',
                'ACTIVE',
                'LOCKED',
                'DISABLED'
            )
        ),

    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,

    last_login_at TIMESTAMPTZ,

    password_changed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_users_username_lower
    ON users (LOWER(username));

CREATE INDEX idx_users_account_status
    ON users (account_status);


-- 2. Roles

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(50) NOT NULL UNIQUE,

    description TEXT,

    is_system_role BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_roles_name_not_empty
        CHECK (LENGTH(TRIM(name)) > 0)
);


-- 3. Permissions

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL UNIQUE,

    module VARCHAR(50) NOT NULL,

    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_permissions_name_not_empty
        CHECK (LENGTH(TRIM(name)) > 0),

    CONSTRAINT chk_permissions_module_not_empty
        CHECK (LENGTH(TRIM(module)) > 0)
);

CREATE INDEX idx_permissions_module
    ON permissions (module);


-- 4. User Roles
-- A user can have multiple roles.

CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    role_id UUID NOT NULL
        REFERENCES roles(id) ON DELETE RESTRICT,

    assigned_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_user_roles_user_role
        UNIQUE (user_id, role_id)
);

CREATE INDEX idx_user_roles_role_id
    ON user_roles (role_id);


-- 5. Role Permissions
-- A role can have multiple permissions.

CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    role_id UUID NOT NULL
        REFERENCES roles(id) ON DELETE RESTRICT,

    permission_id UUID NOT NULL
        REFERENCES permissions(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_role_permissions_role_permission
        UNIQUE (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_permission_id
    ON role_permissions (permission_id);


-- 6. User Sessions
-- Only hashed refresh tokens will be stored.

CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    refresh_token_hash TEXT NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    ip_address INET,

    user_agent TEXT,

    CONSTRAINT chk_user_sessions_expiry
        CHECK (expires_at > created_at)
);

CREATE INDEX idx_user_sessions_user_id
    ON user_sessions (user_id);

CREATE INDEX idx_user_sessions_active
    ON user_sessions (user_id, expires_at)
    WHERE revoked_at IS NULL;


-- =====================================================
-- END OF MIGRATION
-- =====================================================
