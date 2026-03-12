
\echo 'Testing compare_versions function...'
SELECT compare_versions('2.14.0', '2.17.0') as result;
SELECT compare_versions('2.17.0', '2.14.0') as result;
SELECT compare_versions('2.14.0', '2.14.0') as result;
SELECT compare_versions('1.9', '1.10.0') as result;

\echo ''
\echo 'Testing calculate_engagement_stats function...'
SELECT
    id,
    total_vulnerabilities,
    critical_count,
    high_count,
    medium_count,
    low_count
FROM engagements WHERE id = 1;

SELECT calculate_engagement_stats(1);

SELECT
    id,
    total_vulnerabilities,
    critical_count,
    high_count,
    medium_count,
    low_count
FROM engagements WHERE id = 1;

\echo ''
\echo 'Testing get_project_active_vulnerabilities function...'
SELECT * FROM get_project_active_vulnerabilities(1);

\echo ''
\echo 'Testing get_vulnerability_projects function...'
SELECT * FROM get_vulnerability_projects('CVE-2021-44228');

\echo ''
\echo 'Testing get_user_projects_summary function...'
SELECT * FROM get_user_projects_summary(2);

\echo ''
\echo 'Testing calculate_risk_score function...'
SELECT
    e.id,
    e.project_id,
    p.name,
    calculate_risk_score(e.id) as risk_score
FROM engagements e
JOIN projects p ON e.project_id = p.id
WHERE e.status = 'COMPLETED'
ORDER BY calculate_risk_score(e.id) DESC;

\echo ''
\echo 'Testing auto_mitigate_findings function...'
\echo 'Creating new engagement for project 1...'

INSERT INTO engagements (project_id, started_at, completed_at, status)
VALUES (1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '2 minutes', 'COMPLETED')
RETURNING id;

\echo 'Adding updated dependencies...'
INSERT INTO engagement_dependencies (engagement_id, dependency_id, version)
SELECT
    (SELECT MAX(id) FROM engagements WHERE project_id = 1),
    id,
    CASE
        WHEN name LIKE '%log4j%' THEN '2.20.0'
        WHEN name LIKE '%spring%' THEN '5.3.25'
        WHEN name LIKE '%jackson%' THEN '2.14.0'
        ELSE '999.0.0'
    END
FROM dependencies
WHERE id IN (1, 3, 6);

\echo 'Running auto-mitigation...'
SELECT auto_mitigate_findings((SELECT MAX(id) FROM engagements WHERE project_id = 1)) as mitigated_count;

\echo 'Checking mitigated findings...'
SELECT
    f.id,
    f.status,
    v.cve_id,
    d.name,
    ed.version
FROM findings f
JOIN vulnerabilities v ON f.vulnerability_id = v.id
JOIN engagement_dependencies ed ON f.engagement_dependency_id = ed.id
JOIN dependencies d ON ed.dependency_id = d.id
WHERE f.engagement_id IN (
    SELECT id FROM engagements WHERE project_id = 1
)
ORDER BY f.created_at DESC
LIMIT 10;

\echo ''
\echo 'All tests completed!'
