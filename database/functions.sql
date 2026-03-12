
CREATE OR REPLACE FUNCTION compare_versions(v1 TEXT, v2 TEXT)
RETURNS INTEGER AS $$
DECLARE
    v1_parts TEXT[];
    v2_parts TEXT[];
    v1_major INTEGER;
    v1_minor INTEGER;
    v1_patch INTEGER;
    v2_major INTEGER;
    v2_minor INTEGER;
    v2_patch INTEGER;
BEGIN
    v1_parts := string_to_array(regexp_replace(v1, '[^0-9.]', '', 'g'), '.');
    v2_parts := string_to_array(regexp_replace(v2, '[^0-9.]', '', 'g'), '.');

    v1_major := COALESCE(v1_parts[1]::INTEGER, 0);
    v1_minor := COALESCE(v1_parts[2]::INTEGER, 0);
    v1_patch := COALESCE(v1_parts[3]::INTEGER, 0);

    v2_major := COALESCE(v2_parts[1]::INTEGER, 0);
    v2_minor := COALESCE(v2_parts[2]::INTEGER, 0);
    v2_patch := COALESCE(v2_parts[3]::INTEGER, 0);

    IF v1_major > v2_major THEN
        RETURN 1;
    ELSIF v1_major < v2_major THEN
        RETURN -1;
    END IF;

    IF v1_minor > v2_minor THEN
        RETURN 1;
    ELSIF v1_minor < v2_minor THEN
        RETURN -1;
    END IF;

    IF v1_patch > v2_patch THEN
        RETURN 1;
    ELSIF v1_patch < v2_patch THEN
        RETURN -1;
    END IF;

    RETURN 0;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION calculate_engagement_stats(p_engagement_id BIGINT)
RETURNS VOID AS $$
DECLARE
    v_critical INTEGER;
    v_high INTEGER;
    v_medium INTEGER;
    v_low INTEGER;
    v_total INTEGER;
BEGIN
    SELECT
        COUNT(*) FILTER (WHERE v.severity = 'CRITICAL'),
        COUNT(*) FILTER (WHERE v.severity = 'HIGH'),
        COUNT(*) FILTER (WHERE v.severity = 'MEDIUM'),
        COUNT(*) FILTER (WHERE v.severity = 'LOW'),
        COUNT(*)
    INTO v_critical, v_high, v_medium, v_low, v_total
    FROM findings f
    JOIN vulnerabilities v ON f.vulnerability_id = v.id
    WHERE f.engagement_id = p_engagement_id;

    UPDATE engagements
    SET
        critical_count = v_critical,
        high_count = v_high,
        medium_count = v_medium,
        low_count = v_low,
        total_vulnerabilities = v_total
    WHERE id = p_engagement_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION auto_mitigate_findings(p_new_engagement_id BIGINT)
RETURNS INTEGER AS $$
DECLARE
    v_project_id INTEGER;
    v_prev_engagement_id INTEGER;
    v_mitigated_count INTEGER := 0;
    r_finding RECORD;
    v_new_version TEXT;
BEGIN
    SELECT project_id INTO v_project_id
    FROM engagements
    WHERE id = p_new_engagement_id;

    SELECT id INTO v_prev_engagement_id
    FROM engagements
    WHERE project_id = v_project_id
        AND id != p_new_engagement_id
        AND status = 'COMPLETED'
    ORDER BY completed_at DESC
    LIMIT 1;

    IF v_prev_engagement_id IS NULL THEN
        RETURN 0;
    END IF;

    FOR r_finding IN
        SELECT
            f.id as finding_id,
            f.fixed_version,
            d.id as dependency_id
        FROM findings f
        JOIN engagement_dependencies ed ON f.engagement_dependency_id = ed.id
        JOIN dependencies d ON ed.dependency_id = d.id
        WHERE f.engagement_id = v_prev_engagement_id
            AND f.status IN ('OPEN', 'VERIFIED')
    LOOP
        SELECT ed.version INTO v_new_version
        FROM engagement_dependencies ed
        WHERE ed.engagement_id = p_new_engagement_id
            AND ed.dependency_id = r_finding.dependency_id
        LIMIT 1;

        IF v_new_version IS NOT NULL AND r_finding.fixed_version IS NOT NULL THEN
            IF compare_versions(v_new_version, r_finding.fixed_version) >= 0 THEN
                UPDATE findings
                SET
                    status = 'MITIGATED',
                    updated_at = CURRENT_TIMESTAMP,
                    updated_by = NULL
                WHERE id = r_finding.finding_id;

                INSERT INTO comments (finding_id, user_id, text, created_at)
                VALUES (
                    r_finding.finding_id,
                    NULL,
                    'Auto-mitigated: dependency updated to version ' || v_new_version,
                    CURRENT_TIMESTAMP
                );

                v_mitigated_count := v_mitigated_count + 1;
            END IF;
        END IF;
    END LOOP;

    RETURN v_mitigated_count;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_project_active_vulnerabilities(p_project_id INTEGER)
RETURNS TABLE (
    cve_id VARCHAR,
    severity VARCHAR,
    cvss_score DECIMAL,
    dependency_name VARCHAR,
    installed_version VARCHAR,
    fixed_version VARCHAR,
    finding_status VARCHAR,
    engagement_date TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        v.cve_id,
        v.severity,
        v.cvss_score,
        d.name,
        ed.version,
        f.fixed_version,
        f.status,
        e.completed_at
    FROM findings f
    JOIN engagements e ON f.engagement_id = e.id
    JOIN engagement_dependencies ed ON f.engagement_dependency_id = ed.id
    JOIN dependencies d ON ed.dependency_id = d.id
    JOIN vulnerabilities v ON f.vulnerability_id = v.id
    WHERE e.project_id = p_project_id
        AND e.status = 'COMPLETED'
        AND f.status IN ('OPEN', 'UNDER_REVIEW', 'VERIFIED')
        AND e.id = (
            SELECT id FROM engagements
            WHERE project_id = p_project_id AND status = 'COMPLETED'
            ORDER BY completed_at DESC LIMIT 1
        )
    ORDER BY
        CASE v.severity
            WHEN 'CRITICAL' THEN 1
            WHEN 'HIGH' THEN 2
            WHEN 'MEDIUM' THEN 3
            WHEN 'LOW' THEN 4
            ELSE 5
        END,
        v.cvss_score DESC NULLS LAST;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_vulnerability_projects(p_cve_id VARCHAR)
RETURNS TABLE (
    project_id INTEGER,
    project_name VARCHAR,
    finding_count BIGINT,
    latest_engagement_date TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.name,
        COUNT(DISTINCT f.id),
        MAX(e.completed_at)
    FROM projects p
    JOIN engagements e ON p.id = e.project_id
    JOIN findings f ON e.id = f.engagement_id
    JOIN vulnerabilities v ON f.vulnerability_id = v.id
    WHERE v.cve_id = p_cve_id
        AND e.status = 'COMPLETED'
    GROUP BY p.id, p.name
    ORDER BY MAX(e.completed_at) DESC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_user_projects_summary(p_user_id INTEGER)
RETURNS TABLE (
    project_id INTEGER,
    project_name VARCHAR,
    last_scan TIMESTAMP,
    total_vulnerabilities INTEGER,
    critical_count INTEGER,
    high_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.name,
        e.completed_at,
        e.total_vulnerabilities,
        e.critical_count,
        e.high_count
    FROM projects p
    LEFT JOIN LATERAL (
        SELECT *
        FROM engagements
        WHERE project_id = p.id AND status = 'COMPLETED'
        ORDER BY completed_at DESC
        LIMIT 1
    ) e ON true
    WHERE p.owner_id = p_user_id
    ORDER BY e.completed_at DESC NULLS LAST;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_risk_score(p_engagement_id INTEGER)
RETURNS DECIMAL AS $$
DECLARE
    v_score DECIMAL;
BEGIN
    SELECT
        SUM(
            CASE v.severity
                WHEN 'CRITICAL' THEN 10.0
                WHEN 'HIGH' THEN 7.0
                WHEN 'MEDIUM' THEN 4.0
                WHEN 'LOW' THEN 1.0
                ELSE 0.0
            END
        )
    INTO v_score
    FROM findings f
    JOIN vulnerabilities v ON f.vulnerability_id = v.id
    WHERE f.engagement_id = p_engagement_id
        AND f.status IN ('OPEN', 'VERIFIED');

    RETURN COALESCE(v_score, 0.0);
END;
$$ LANGUAGE plpgsql;
