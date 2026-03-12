package com.example.scavulnmgmt.repository;

import com.example.scavulnmgmt.model.Engagement;
import com.example.scavulnmgmt.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EngagementRepository extends JpaRepository<Engagement, Long> {
    List<Engagement> findByProjectOrderByStartedAtDesc(Project project);

    @Query("SELECT e FROM Engagement e WHERE e.project = :project AND e.status = 'COMPLETED' ORDER BY e.completedAt DESC LIMIT 1")
    Optional<Engagement> findLatestCompletedByProject(Project project);

    @Query("SELECT e FROM Engagement e WHERE e.project.id = :projectId AND e.status = 'COMPLETED' AND e.id < :currentEngagementId ORDER BY e.completedAt DESC LIMIT 1")
    Optional<Engagement> findPreviousCompletedEngagement(Long projectId, Long currentEngagementId);
}
