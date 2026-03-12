package com.example.scavulnmgmt.repository;

import com.example.scavulnmgmt.model.Comment;
import com.example.scavulnmgmt.model.Finding;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByFindingOrderByCreatedAtAsc(Finding finding);

    @Modifying
    @Query("DELETE FROM Comment c WHERE c.finding.engagement.id = :engagementId")
    void deleteByEngagementId(@Param("engagementId") Long engagementId);
}
