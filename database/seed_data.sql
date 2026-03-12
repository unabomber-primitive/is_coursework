
INSERT INTO users (username, email, password_hash, full_name, role, created_at) VALUES
('admin', 'admin@example.com', '$2a$10$q0gcYBPG/KgCw38LV7AZlO0ukpSsgJrLk7mZE/wIi3QGpDmsBDPQ2', 'System Administrator', 'ADMIN', CURRENT_TIMESTAMP),
('alice', 'alice@example.com', '$2a$10$q0gcYBPG/KgCw38LV7AZlO0ukpSsgJrLk7mZE/wIi3QGpDmsBDPQ2', 'Alice Johnson', 'USER', CURRENT_TIMESTAMP),
('bob', 'bob@example.com', '$2a$10$q0gcYBPG/KgCw38LV7AZlO0ukpSsgJrLk7mZE/wIi3QGpDmsBDPQ2', 'Bob Smith', 'USER', CURRENT_TIMESTAMP),
('carol', 'carol@example.com', '$2a$10$q0gcYBPG/KgCw38LV7AZlO0ukpSsgJrLk7mZE/wIi3QGpDmsBDPQ2', 'Carol Davis', 'USER', CURRENT_TIMESTAMP);

INSERT INTO projects (name, description, source_type, source_path, owner_id, created_at) VALUES
('Spring PetClinic', 'Sample Spring Boot application for vulnerability testing', 'GIT', 'https://github.com/spring-projects/spring-petclinic.git', 2, CURRENT_TIMESTAMP - INTERVAL '30 days'),
('E-Commerce Backend', 'Internal e-commerce REST API service', 'LOCAL', '/opt/projects/ecommerce-api', 2, CURRENT_TIMESTAMP - INTERVAL '20 days'),
('User Management Service', 'Microservice for user authentication and authorization', 'LOCAL', '/opt/projects/user-service', 3, CURRENT_TIMESTAMP - INTERVAL '15 days'),
('Payment Gateway', 'Payment processing integration service', 'GIT', 'https://github.com/example/payment-gateway.git', 3, CURRENT_TIMESTAMP - INTERVAL '10 days'),
('Analytics Dashboard', 'Real-time analytics and reporting dashboard', 'LOCAL', '/opt/projects/analytics-dashboard', 4, CURRENT_TIMESTAMP - INTERVAL '5 days');

INSERT INTO dependencies (name, ecosystem, created_at) VALUES
('org.apache.logging.log4j:log4j-core', 'maven', CURRENT_TIMESTAMP),
('org.apache.logging.log4j:log4j-api', 'maven', CURRENT_TIMESTAMP),
('org.springframework:spring-core', 'maven', CURRENT_TIMESTAMP),
('org.springframework:spring-webmvc', 'maven', CURRENT_TIMESTAMP),
('org.springframework:spring-beans', 'maven', CURRENT_TIMESTAMP),
('com.fasterxml.jackson.core:jackson-databind', 'maven', CURRENT_TIMESTAMP),
('org.apache.commons:commons-text', 'maven', CURRENT_TIMESTAMP),
('org.hibernate:hibernate-core', 'maven', CURRENT_TIMESTAMP),
('com.h2database:h2', 'maven', CURRENT_TIMESTAMP),
('org.postgresql:postgresql', 'maven', CURRENT_TIMESTAMP);

INSERT INTO vulnerabilities (cve_id, title, description, severity, cvss_score, published_date, vuln_references, created_at) VALUES
('CVE-2021-44228', 'Apache Log4j2 Remote Code Execution (Log4Shell)', 'Apache Log4j2 2.0-beta9 through 2.15.0 JNDI features used in configuration, log messages, and parameters do not protect against attacker controlled LDAP and other JNDI related endpoints.', 'CRITICAL', 10.0, '2021-12-10', 'https://nvd.nist.gov/vuln/detail/CVE-2021-44228', CURRENT_TIMESTAMP),
('CVE-2021-45046', 'Apache Log4j2 Denial of Service', 'It was found that the fix to address CVE-2021-44228 in Apache Log4j 2.15.0 was incomplete in certain non-default configurations.', 'CRITICAL', 9.0, '2021-12-14', 'https://nvd.nist.gov/vuln/detail/CVE-2021-45046', CURRENT_TIMESTAMP),
('CVE-2021-45105', 'Apache Log4j2 Denial of Service via StrSubstitutor', 'Apache Log4j2 versions 2.0-alpha1 through 2.16.0 did not protect from uncontrolled recursion from self-referential lookups.', 'HIGH', 7.5, '2021-12-18', 'https://nvd.nist.gov/vuln/detail/CVE-2021-45105', CURRENT_TIMESTAMP),
('CVE-2022-23305', 'Apache Log4j 1.2 deserialization of untrusted data', 'By design, the JDBCAppender in Log4j 1.2.x accepts an SQL statement as a configuration parameter where the values to be inserted are converters from PatternLayout.', 'CRITICAL', 9.8, '2022-01-18', 'https://nvd.nist.gov/vuln/detail/CVE-2022-23305', CURRENT_TIMESTAMP),
('CVE-2020-36518', 'Jackson Databind Denial of Service', 'Jackson-databind before 2.13.0 allows a Java StackOverflow exception and denial of service via a large depth of nested objects.', 'HIGH', 7.5, '2020-08-13', 'https://nvd.nist.gov/vuln/detail/CVE-2020-36518', CURRENT_TIMESTAMP),
('CVE-2022-42889', 'Apache Commons Text variable interpolation RCE', 'Apache Commons Text performs variable interpolation, allowing an attacker to execute arbitrary code.', 'CRITICAL', 9.8, '2022-10-13', 'https://nvd.nist.gov/vuln/detail/CVE-2022-42889', CURRENT_TIMESTAMP),
('CVE-2022-22965', 'Spring Framework RCE via Data Binding (Spring4Shell)', 'A Spring MVC or Spring WebFlux application running on JDK 9+ may be vulnerable to remote code execution via data binding.', 'CRITICAL', 9.8, '2022-03-31', 'https://nvd.nist.gov/vuln/detail/CVE-2022-22965', CURRENT_TIMESTAMP),
('CVE-2022-31692', 'Spring Security authorization bypass', 'Spring Security versions 5.6.x prior to 5.6.9 and 5.7.x prior to 5.7.5 are susceptible to authorization bypass.', 'HIGH', 8.8, '2022-10-31', 'https://nvd.nist.gov/vuln/detail/CVE-2022-31692', CURRENT_TIMESTAMP),
('CVE-2022-21724', 'PostgreSQL JDBC SQL Injection', 'pgjdbc is vulnerable to SQL injection via PreparedStatement.', 'HIGH', 8.8, '2022-02-01', 'https://nvd.nist.gov/vuln/detail/CVE-2022-21724', CURRENT_TIMESTAMP),
('CVE-2022-23221', 'H2 Database Console Remote Code Execution', 'H2 Console before 2.1.210 allows remote attackers to execute arbitrary code via JNDI.', 'CRITICAL', 9.8, '2022-01-19', 'https://nvd.nist.gov/vuln/detail/CVE-2022-23221', CURRENT_TIMESTAMP);

INSERT INTO dependency_vulnerabilities (dependency_id, vulnerability_id, affected_versions, fixed_version) VALUES
(1, 1, '>=2.0-beta9, <2.15.0', '2.15.0'),
(1, 2, '>=2.0-beta9, <2.16.0', '2.16.0'),
(1, 3, '>=2.0-alpha1, <2.17.0', '2.17.0'),
(1, 4, '>=1.2.0, <1.2.18', '1.2.18'),
(6, 5, '<2.13.0', '2.13.0'),
(7, 6, '>=1.5, <1.10.0', '1.10.0'),
(3, 7, '>=5.3.0, <5.3.18', '5.3.18'),
(3, 8, '>=5.6.0, <5.6.9', '5.6.9'),
(10, 9, '<42.3.2', '42.3.2'),
(9, 10, '<2.1.210', '2.1.210');

INSERT INTO engagements (project_id, started_at, completed_at, status, total_vulnerabilities, critical_count, high_count, medium_count, low_count) VALUES
(1, CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '25 days' + INTERVAL '2 minutes', 'COMPLETED', 8, 2, 3, 2, 1),
(1, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '10 days' + INTERVAL '2 minutes', 'COMPLETED', 3, 0, 2, 1, 0),
(2, CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '15 days' + INTERVAL '3 minutes', 'COMPLETED', 5, 1, 2, 2, 0),
(3, CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '2 minutes', 'COMPLETED', 4, 1, 1, 2, 0),
(4, CURRENT_TIMESTAMP - INTERVAL '8 days', CURRENT_TIMESTAMP - INTERVAL '8 days' + INTERVAL '2 minutes', 'COMPLETED', 6, 2, 2, 2, 0),
(5, CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP - INTERVAL '3 days' + INTERVAL '2 minutes', 'COMPLETED', 2, 0, 1, 1, 0);

INSERT INTO engagement_dependencies (engagement_id, dependency_id, version, created_at) VALUES
(1, 1, '2.14.0', CURRENT_TIMESTAMP - INTERVAL '25 days'),
(1, 3, '5.3.10', CURRENT_TIMESTAMP - INTERVAL '25 days'),
(1, 6, '2.12.3', CURRENT_TIMESTAMP - INTERVAL '25 days'),
(1, 7, '1.9', CURRENT_TIMESTAMP - INTERVAL '25 days'),
(1, 9, '2.1.200', CURRENT_TIMESTAMP - INTERVAL '25 days'),
(2, 1, '2.17.1', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(2, 3, '5.3.20', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(2, 6, '2.13.0', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(2, 9, '2.1.214', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(3, 1, '2.14.1', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(3, 6, '2.12.0', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(3, 10, '42.2.20', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(4, 1, '2.14.0', CURRENT_TIMESTAMP - INTERVAL '12 days'),
(4, 3, '5.3.15', CURRENT_TIMESTAMP - INTERVAL '12 days'),
(4, 6, '2.12.5', CURRENT_TIMESTAMP - INTERVAL '12 days'),
(5, 7, '1.9', CURRENT_TIMESTAMP - INTERVAL '8 days'),
(5, 9, '2.1.200', CURRENT_TIMESTAMP - INTERVAL '8 days'),
(5, 10, '42.3.0', CURRENT_TIMESTAMP - INTERVAL '8 days'),
(6, 3, '5.3.20', CURRENT_TIMESTAMP - INTERVAL '3 days'),
(6, 6, '2.13.2', CURRENT_TIMESTAMP - INTERVAL '3 days');

INSERT INTO findings (engagement_id, engagement_dependency_id, vulnerability_id, status, fixed_version, created_at, updated_at, updated_by) VALUES
(1, 1, 1, 'MITIGATED', '2.15.0', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '10 days', NULL),
(1, 1, 2, 'MITIGATED', '2.16.0', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '10 days', NULL),
(1, 2, 7, 'MITIGATED', '5.3.18', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '10 days', NULL),
(1, 3, 5, 'MITIGATED', '2.13.0', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '10 days', NULL),
(1, 4, 6, 'FALSE_POSITIVE', '1.10.0', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '24 days', 2),
(1, 5, 10, 'MITIGATED', '2.1.210', CURRENT_TIMESTAMP - INTERVAL '25 days', CURRENT_TIMESTAMP - INTERVAL '10 days', NULL),
(2, 9, 10, 'OPEN', '2.1.210', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '10 days', NULL),
(3, 10, 1, 'VERIFIED', '2.15.0', CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '14 days', 2),
(3, 10, 2, 'VERIFIED', '2.16.0', CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '14 days', 2),
(3, 11, 5, 'OPEN', '2.13.0', CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '15 days', NULL),
(3, 12, 9, 'UNDER_REVIEW', '42.3.2', CURRENT_TIMESTAMP - INTERVAL '15 days', CURRENT_TIMESTAMP - INTERVAL '13 days', 2),
(4, 13, 1, 'VERIFIED', '2.15.0', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '11 days', 3),
(4, 14, 7, 'OPEN', '5.3.18', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '12 days', NULL),
(4, 15, 5, 'OPEN', '2.13.0', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '12 days', NULL),
(5, 16, 6, 'OUT_OF_SCOPE', '1.10.0', CURRENT_TIMESTAMP - INTERVAL '8 days', CURRENT_TIMESTAMP - INTERVAL '7 days', 3),
(5, 17, 10, 'VERIFIED', '2.1.210', CURRENT_TIMESTAMP - INTERVAL '8 days', CURRENT_TIMESTAMP - INTERVAL '7 days', 3),
(5, 18, 9, 'OPEN', '42.3.2', CURRENT_TIMESTAMP - INTERVAL '8 days', CURRENT_TIMESTAMP - INTERVAL '8 days', NULL),
(6, 19, 8, 'OPEN', '5.6.9', CURRENT_TIMESTAMP - INTERVAL '3 days', CURRENT_TIMESTAMP - INTERVAL '3 days', NULL);

INSERT INTO comments (finding_id, user_id, text, created_at) VALUES
(5, 2, 'This dependency is only used in development environment, not in production. Marking as false positive.', CURRENT_TIMESTAMP - INTERVAL '24 days'),
(8, 2, 'Critical vulnerability found in Log4j. Need to update to 2.17.0 ASAP.', CURRENT_TIMESTAMP - INTERVAL '14 days'),
(9, 2, 'Same as previous finding. Scheduling update for next sprint.', CURRENT_TIMESTAMP - INTERVAL '14 days'),
(11, 2, 'Investigating whether this affects our deployment. PostgreSQL driver update required.', CURRENT_TIMESTAMP - INTERVAL '13 days'),
(12, 3, 'Log4Shell vulnerability detected. High priority fix needed.', CURRENT_TIMESTAMP - INTERVAL '11 days'),
(15, 3, 'This library is only used for non-critical logging in dev tools, not exposed to production traffic.', CURRENT_TIMESTAMP - INTERVAL '7 days'),
(16, 3, 'H2 console is disabled in production. Need to verify test environments.', CURRENT_TIMESTAMP - INTERVAL '7 days'),
(1, NULL, 'Auto-mitigated: dependency updated to version 2.17.1', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(2, NULL, 'Auto-mitigated: dependency updated to version 2.17.1', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(3, NULL, 'Auto-mitigated: dependency updated to version 5.3.20', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(4, NULL, 'Auto-mitigated: dependency updated to version 2.13.0', CURRENT_TIMESTAMP - INTERVAL '10 days'),
(6, NULL, 'Auto-mitigated: dependency updated to version 2.1.214', CURRENT_TIMESTAMP - INTERVAL '10 days');
