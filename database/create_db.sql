CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    username        VARCHAR(50) UNIQUE NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(255),
    role            VARCHAR(20) DEFAULT 'USER' CHECK (role IN ('ADMIN', 'USER')),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login      TIMESTAMP
);

CREATE TABLE projects (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    source_type     VARCHAR(20) NOT NULL CHECK (source_type IN ('GIT', 'LOCAL', 'SBOM')),
    source_path     TEXT NOT NULL,
    owner_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_public       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE engagements (
    id                      SERIAL PRIMARY KEY,
    project_id              INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    started_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at            TIMESTAMP,
    status                  VARCHAR(20) DEFAULT 'PENDING'
                            CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')),
    trivy_output            TEXT,
    total_vulnerabilities   INTEGER DEFAULT 0,
    critical_count          INTEGER DEFAULT 0,
    high_count              INTEGER DEFAULT 0,
    medium_count            INTEGER DEFAULT 0,
    low_count               INTEGER DEFAULT 0,
    error_message           TEXT
);

CREATE TABLE dependencies (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(500) UNIQUE NOT NULL,
    ecosystem   VARCHAR(50) DEFAULT 'maven',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vulnerabilities (
    id              SERIAL PRIMARY KEY,
    cve_id          VARCHAR(50) UNIQUE NOT NULL,
    title           VARCHAR(500),
    description     TEXT,
    severity        VARCHAR(20) CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN')),
    cvss_score      DECIMAL(3,1),
    published_date  DATE,
    vuln_references TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE engagement_dependencies (
    id              SERIAL PRIMARY KEY,
    engagement_id   INTEGER REFERENCES engagements(id) ON DELETE CASCADE,
    dependency_id   INTEGER REFERENCES dependencies(id),
    version         VARCHAR(50) NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(engagement_id, dependency_id, version)
);

CREATE TABLE dependency_vulnerabilities (
    id                  SERIAL PRIMARY KEY,
    dependency_id       INTEGER REFERENCES dependencies(id) ON DELETE CASCADE,
    vulnerability_id    INTEGER REFERENCES vulnerabilities(id) ON DELETE CASCADE,
    affected_versions   VARCHAR(255),
    fixed_version       VARCHAR(50),
    UNIQUE(dependency_id, vulnerability_id)
);

CREATE TABLE findings (
    id                          SERIAL PRIMARY KEY,
    engagement_id               INTEGER REFERENCES engagements(id) ON DELETE CASCADE,
    engagement_dependency_id    INTEGER REFERENCES engagement_dependencies(id) ON DELETE CASCADE,
    vulnerability_id            INTEGER REFERENCES vulnerabilities(id),
    status                      VARCHAR(20) DEFAULT 'OPEN'
                                CHECK (status IN ('OPEN', 'UNDER_REVIEW', 'VERIFIED',
                                                  'FALSE_POSITIVE', 'OUT_OF_SCOPE', 'MITIGATED')),
    fixed_version               VARCHAR(50),
    created_at                  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at                  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by                  INTEGER REFERENCES users(id),
    UNIQUE(engagement_id, engagement_dependency_id, vulnerability_id)
);

CREATE TABLE comments (
    id          SERIAL PRIMARY KEY,
    finding_id  INTEGER REFERENCES findings(id) ON DELETE CASCADE,
    user_id     INTEGER REFERENCES users(id),
    text        TEXT NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES users(id),
    entity_type     VARCHAR(50),
    entity_id       INTEGER,
    action          VARCHAR(50),
    old_value       TEXT,
    new_value       TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_projects_owner ON projects(owner_id);
CREATE INDEX idx_engagements_project ON engagements(project_id);
CREATE INDEX idx_engagements_status ON engagements(status);
CREATE INDEX idx_findings_engagement ON findings(engagement_id);
CREATE INDEX idx_findings_status ON findings(status);
CREATE INDEX idx_findings_vulnerability ON findings(vulnerability_id);
CREATE INDEX idx_vulnerabilities_cve ON vulnerabilities(cve_id);
CREATE INDEX idx_vulnerabilities_severity ON vulnerabilities(severity);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX idx_comments_finding ON comments(finding_id);
CREATE INDEX idx_engagement_dependencies_engagement ON engagement_dependencies(engagement_id);
CREATE INDEX idx_engagement_dependencies_dependency ON engagement_dependencies(dependency_id);
CREATE INDEX idx_dependency_vulnerabilities_dependency ON dependency_vulnerabilities(dependency_id);
CREATE INDEX idx_dependency_vulnerabilities_vulnerability ON dependency_vulnerabilities(vulnerability_id);
