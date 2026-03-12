package com.example.scavulnmgmt.repository;

import com.example.scavulnmgmt.model.Dependency;
import com.example.scavulnmgmt.model.Engagement;
import com.example.scavulnmgmt.model.EngagementDependency;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EngagementDependencyRepository extends JpaRepository<EngagementDependency, Long> {
    List<EngagementDependency> findByEngagement(Engagement engagement);
    Optional<EngagementDependency> findByEngagementAndDependencyAndVersion(
        Engagement engagement, Dependency dependency, String version);

    @Modifying
    @Query("DELETE FROM EngagementDependency ed WHERE ed.engagement.id = :engagementId")
    void deleteByEngagementId(@Param("engagementId") Long engagementId);
}
