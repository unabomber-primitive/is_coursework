package com.example.scavulnmgmt.repository;

import com.example.scavulnmgmt.model.Engagement;
import com.example.scavulnmgmt.model.Finding;
import com.example.scavulnmgmt.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FindingRepository extends JpaRepository<Finding, Long> {
    List<Finding> findByEngagement(Engagement engagement);

    @Query("SELECT f FROM Finding f " +
           "JOIN FETCH f.vulnerability " +
           "JOIN FETCH f.engagementDependency ed " +
           "JOIN FETCH ed.dependency " +
           "WHERE f.engagement = :engagement " +
           "ORDER BY f.vulnerability.severity, f.vulnerability.cvssScore DESC")
    List<Finding> findByEngagementWithDetails(Engagement engagement);

    @Query("SELECT f FROM Finding f " +
           "WHERE f.engagement = :engagement " +
           "AND f.status IN ('OPEN', 'VERIFIED')")
    List<Finding> findOpenAndVerifiedByEngagement(Engagement engagement);

    @Modifying
    @Query("DELETE FROM Finding f WHERE f.engagement.id = :engagementId")
    void deleteByEngagementId(@Param("engagementId") Long engagementId);

    @Query("SELECT f FROM Finding f " +
           "JOIN f.engagementDependency ed " +
           "JOIN ed.dependency d " +
           "JOIN f.vulnerability v " +
           "JOIN f.engagement e " +
           "WHERE e.project = :project " +
           "AND d.name = :dependencyName " +
           "AND v.cveId = :cveId " +
           "ORDER BY e.startedAt DESC")
    List<Finding> findPreviousByProjectAndDependencyAndCve(
            @Param("project") Project project,
            @Param("dependencyName") String dependencyName,
            @Param("cveId") String cveId);

    @Query("SELECT f FROM Finding f " +
           "JOIN FETCH f.vulnerability v " +
           "JOIN FETCH f.engagementDependency ed " +
           "JOIN FETCH ed.dependency d " +
           "JOIN FETCH f.engagement e " +
           "JOIN FETCH e.project p " +
           "WHERE p.id IN :projectIds " +
           "AND e.status = 'COMPLETED' " +
           "AND NOT EXISTS (" +
           "  SELECT e2 FROM Engagement e2 " +
           "  WHERE e2.project = e.project " +
           "  AND e2.status = 'COMPLETED' " +
           "  AND e2.completedAt > e.completedAt" +
           ") " +
           "ORDER BY v.cvssScore DESC NULLS LAST")
    List<Finding> findLatestByProjectIds(@Param("projectIds") List<Long> projectIds);
}
