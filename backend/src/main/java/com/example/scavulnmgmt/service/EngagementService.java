package com.example.scavulnmgmt.service;

import com.example.scavulnmgmt.dto.TrivyResult;
import com.example.scavulnmgmt.model.*;
import com.example.scavulnmgmt.repository.CommentRepository;
import com.example.scavulnmgmt.repository.*;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EngagementService {
    private final EngagementRepository engagementRepository;
    private final DependencyRepository dependencyRepository;
    private final VulnerabilityRepository vulnerabilityRepository;
    private final EngagementDependencyRepository engagementDependencyRepository;
    private final DependencyVulnerabilityRepository dependencyVulnerabilityRepository;
    private final FindingRepository findingRepository;
    private final TrivyService trivyService;
    private final CommentRepository commentRepository;
    private final EntityManager entityManager;
    private final EngagementStatusUpdater statusUpdater;

    @Transactional(readOnly = true)
    public List<Engagement> getProjectEngagements(Project project) {
        return engagementRepository.findByProjectOrderByStartedAtDesc(project);
    }

    @Transactional(readOnly = true)
    public Engagement getEngagementById(Long id) {
        return engagementRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Engagement not found"));
    }

    @Transactional
    public Engagement createEngagement(Project project) {
        Engagement engagement = Engagement.builder()
            .project(project)
            .status(Engagement.EngagementStatus.PENDING)
            .build();

        return engagementRepository.save(engagement);
    }

    @Transactional
    public void deleteEngagement(Long id) {
        trivyService.killIfRunning(id);
        commentRepository.deleteByEngagementId(id);
        findingRepository.deleteByEngagementId(id);
        engagementDependencyRepository.deleteByEngagementId(id);
        engagementRepository.deleteById(id);
    }

    @Async
    @Transactional
    public void runScanAsync(Long engagementId) {
        statusUpdater.setRunning(engagementId);
        try {
            Engagement engagement = getEngagementById(engagementId);
            log.info("Starting scan for engagement {}", engagementId);

            TrivyResult result = trivyService.scanProject(engagement.getProject(), engagementId);

            processTrivyResult(engagement, result);

            entityManager.flush();

            callAutoMitigateFunction(engagementId);

            callCalculateStatsFunction(engagementId);

            entityManager.clear();
            Engagement done = engagementRepository.findById(engagementId).orElseThrow();
            done.setStatus(Engagement.EngagementStatus.COMPLETED);
            done.setCompletedAt(LocalDateTime.now());
            engagementRepository.save(done);

            log.info("Scan completed for engagement {}", engagementId);

        } catch (Exception e) {
            log.error("Scan failed for engagement {}", engagementId, e);
            if (!engagementRepository.existsById(engagementId)) {
                log.info("Engagement {} was deleted, skipping setFailed", engagementId);
                return;
            }
            statusUpdater.setFailed(engagementId, e.getMessage());
        }
    }

    private void processTrivyResult(Engagement engagement, TrivyResult result) {
        if (result.getResults() == null) {
            return;
        }

        for (TrivyResult.Result scanResult : result.getResults()) {
            if (scanResult.getVulnerabilities() == null) {
                continue;
            }

            for (TrivyResult.TrivyVulnerability vuln : scanResult.getVulnerabilities()) {
                processVulnerability(engagement, vuln);
            }
        }
    }

    private void processVulnerability(Engagement engagement, TrivyResult.TrivyVulnerability vuln) {
        Dependency dependency = findOrCreateDependency(vuln.getPkgName());

        EngagementDependency engagementDependency = findOrCreateEngagementDependency(
            engagement, dependency, vuln.getInstalledVersion()
        );

        Vulnerability vulnerability = findOrCreateVulnerability(vuln);

        findOrCreateDependencyVulnerability(dependency, vulnerability, vuln.getFixedVersion());

        createFinding(engagement, engagementDependency, vulnerability, vuln.getFixedVersion());
    }

    private Dependency findOrCreateDependency(String name) {
        return dependencyRepository.findByName(name)
            .orElseGet(() -> {
                Dependency dep = Dependency.builder()
                    .name(name)
                    .ecosystem("maven")
                    .build();
                return dependencyRepository.save(dep);
            });
    }

    private EngagementDependency findOrCreateEngagementDependency(
            Engagement engagement, Dependency dependency, String version) {
        return engagementDependencyRepository
            .findByEngagementAndDependencyAndVersion(engagement, dependency, version)
            .orElseGet(() -> {
                EngagementDependency ed = EngagementDependency.builder()
                    .engagement(engagement)
                    .dependency(dependency)
                    .version(version)
                    .build();
                return engagementDependencyRepository.save(ed);
            });
    }

    private Vulnerability findOrCreateVulnerability(TrivyResult.TrivyVulnerability vuln) {
        return vulnerabilityRepository.findByCveId(vuln.getVulnerabilityId())
            .map(existing -> {
                existing.setTitle(vuln.getTitle());
                existing.setDescription(vuln.getDescription());
                existing.setSeverity(mapSeverity(vuln.getSeverity()));
                BigDecimal newScore = extractCvssScore(vuln);
                if (newScore != null) existing.setCvssScore(newScore);
                if (vuln.getReferences() != null) existing.setReferences(String.join(",", vuln.getReferences()));
                return vulnerabilityRepository.save(existing);
            })
            .orElseGet(() -> {
                Vulnerability v = Vulnerability.builder()
                    .cveId(vuln.getVulnerabilityId())
                    .title(vuln.getTitle())
                    .description(vuln.getDescription())
                    .severity(mapSeverity(vuln.getSeverity()))
                    .cvssScore(extractCvssScore(vuln))
                    .publishedDate(parseDate(vuln.getPublishedDate()))
                    .references(vuln.getReferences() != null ?
                        String.join(",", vuln.getReferences()) : null)
                    .build();
                return vulnerabilityRepository.save(v);
            });
    }

    private void findOrCreateDependencyVulnerability(
            Dependency dependency, Vulnerability vulnerability, String fixedVersion) {
        dependencyVulnerabilityRepository
            .findByDependencyAndVulnerability(dependency, vulnerability)
            .orElseGet(() -> {
                DependencyVulnerability dv = DependencyVulnerability.builder()
                    .dependency(dependency)
                    .vulnerability(vulnerability)
                    .fixedVersion(fixedVersion)
                    .build();
                return dependencyVulnerabilityRepository.save(dv);
            });
    }

    private void createFinding(Engagement engagement, EngagementDependency engagementDependency,
                              Vulnerability vulnerability, String fixedVersion) {
        List<Finding> previous = findingRepository.findPreviousByProjectAndDependencyAndCve(
            engagement.getProject(),
            engagementDependency.getDependency().getName(),
            vulnerability.getCveId()
        );

        if (!previous.isEmpty()) {
            Finding existing = previous.get(0);
            existing.setEngagement(engagement);
            existing.setEngagementDependency(engagementDependency);
            existing.setFixedVersion(fixedVersion);
            findingRepository.save(existing);
        } else {
            Finding finding = Finding.builder()
                .engagement(engagement)
                .engagementDependency(engagementDependency)
                .vulnerability(vulnerability)
                .status(Finding.FindingStatus.OPEN)
                .fixedVersion(fixedVersion)
                .build();
            findingRepository.save(finding);
        }
    }

    private Vulnerability.Severity mapSeverity(String severity) {
        if (severity == null) return Vulnerability.Severity.UNKNOWN;
        try {
            return Vulnerability.Severity.valueOf(severity.toUpperCase());
        } catch (IllegalArgumentException e) {
            return Vulnerability.Severity.UNKNOWN;
        }
    }

    private BigDecimal extractCvssScore(TrivyResult.TrivyVulnerability vuln) {
        if (vuln.getCvss() != null && vuln.getCvss().getNvd() != null) {
            Double score = vuln.getCvss().getNvd().getV3Score();
            if (score != null) {
                return BigDecimal.valueOf(score);
            }
        }
        return null;
    }

    private LocalDate parseDate(String dateStr) {
        if (dateStr == null) return null;
        try {
            return LocalDate.parse(dateStr, DateTimeFormatter.ISO_DATE_TIME);
        } catch (Exception e) {
            try {
                return LocalDate.parse(dateStr, DateTimeFormatter.ISO_DATE);
            } catch (Exception ex) {
                return null;
            }
        }
    }

    private void callAutoMitigateFunction(Long engagementId) {
        Integer mitigatedCount = (Integer) entityManager
            .createNativeQuery("SELECT auto_mitigate_findings(:engagementId)")
            .setParameter("engagementId", engagementId)
            .getSingleResult();
        log.info("Auto-mitigated {} findings for engagement {}", mitigatedCount, engagementId);
    }

    private void callCalculateStatsFunction(Long engagementId) {
        entityManager.createNativeQuery("SELECT calculate_engagement_stats(:engagementId)")
            .setParameter("engagementId", engagementId)
            .getSingleResult();
        log.info("Calculated stats for engagement {}", engagementId);
    }
}
