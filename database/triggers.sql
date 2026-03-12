
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_projects_updated_at
BEFORE UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_findings_updated_at
BEFORE UPDATE ON findings
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE FUNCTION log_finding_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
        VALUES (
            NEW.updated_by,
            'FINDING',
            NEW.id,
            'STATUS_CHANGE',
            json_build_object('status', OLD.status)::TEXT,
            json_build_object('status', NEW.status)::TEXT,
            CURRENT_TIMESTAMP
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER finding_status_change_audit
AFTER UPDATE ON findings
FOR EACH ROW
EXECUTE FUNCTION log_finding_status_change();

CREATE OR REPLACE FUNCTION log_project_changes()
RETURNS TRIGGER AS $$
DECLARE
    v_action VARCHAR(50);
    v_old_value TEXT;
    v_new_value TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_action := 'CREATE';
        v_new_value := json_build_object(
            'name', NEW.name,
            'source_type', NEW.source_type,
            'source_path', NEW.source_path
        )::TEXT;

        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
        VALUES (NEW.owner_id, 'PROJECT', NEW.id, v_action, NULL, v_new_value, CURRENT_TIMESTAMP);

    ELSIF TG_OP = 'UPDATE' THEN
        v_action := 'UPDATE';
        v_old_value := json_build_object(
            'name', OLD.name,
            'source_type', OLD.source_type,
            'source_path', OLD.source_path
        )::TEXT;
        v_new_value := json_build_object(
            'name', NEW.name,
            'source_type', NEW.source_type,
            'source_path', NEW.source_path
        )::TEXT;

        IF v_old_value IS DISTINCT FROM v_new_value THEN
            INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
            VALUES (NEW.owner_id, 'PROJECT', NEW.id, v_action, v_old_value, v_new_value, CURRENT_TIMESTAMP);
        END IF;

    ELSIF TG_OP = 'DELETE' THEN
        v_action := 'DELETE';
        v_old_value := json_build_object(
            'name', OLD.name,
            'source_type', OLD.source_type,
            'source_path', OLD.source_path
        )::TEXT;

        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
        VALUES (OLD.owner_id, 'PROJECT', OLD.id, v_action, v_old_value, NULL, CURRENT_TIMESTAMP);
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER project_changes_audit
AFTER INSERT OR UPDATE OR DELETE ON projects
FOR EACH ROW
EXECUTE FUNCTION log_project_changes();

CREATE OR REPLACE FUNCTION log_engagement_creation()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'COMPLETED' THEN
        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
        VALUES (
            NULL,
            'ENGAGEMENT',
            NEW.id,
            'COMPLETED',
            NULL,
            json_build_object(
                'project_id', NEW.project_id,
                'total_vulnerabilities', NEW.total_vulnerabilities,
                'critical_count', NEW.critical_count
            )::TEXT,
            CURRENT_TIMESTAMP
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER engagement_completion_audit
AFTER UPDATE ON engagements
FOR EACH ROW
WHEN (OLD.status != 'COMPLETED' AND NEW.status = 'COMPLETED')
EXECUTE FUNCTION log_engagement_creation();

CREATE OR REPLACE FUNCTION log_user_changes()
RETURNS TRIGGER AS $$
DECLARE
    v_action VARCHAR(50);
    v_old_value TEXT;
    v_new_value TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_action := 'CREATE';
        v_new_value := json_build_object(
            'username', NEW.username,
            'email', NEW.email,
            'role', NEW.role
        )::TEXT;

        INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
        VALUES (NULL, 'USER', NEW.id, v_action, NULL, v_new_value, CURRENT_TIMESTAMP);

    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.role IS DISTINCT FROM NEW.role THEN
            v_action := 'ROLE_CHANGE';
            v_old_value := json_build_object('role', OLD.role)::TEXT;
            v_new_value := json_build_object('role', NEW.role)::TEXT;

            INSERT INTO audit_logs (user_id, entity_type, entity_id, action, old_value, new_value, created_at)
            VALUES (NULL, 'USER', NEW.id, v_action, v_old_value, v_new_value, CURRENT_TIMESTAMP);
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_changes_audit
AFTER INSERT OR UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION log_user_changes();
