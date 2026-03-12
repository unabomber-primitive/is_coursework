package com.example.scavulnmgmt.service;

import com.example.scavulnmgmt.model.Comment;
import com.example.scavulnmgmt.model.Engagement;
import com.example.scavulnmgmt.model.Finding;
import com.example.scavulnmgmt.model.User;
import com.example.scavulnmgmt.model.Vulnerability;
import com.example.scavulnmgmt.repository.CommentRepository;
import com.example.scavulnmgmt.repository.FindingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FindingService {
    private final FindingRepository findingRepository;
    private final CommentRepository commentRepository;

    @Transactional(readOnly = true)
    public List<Finding> getEngagementFindings(Engagement engagement) {
        return findingRepository.findByEngagementWithDetails(engagement);
    }

    @Transactional(readOnly = true)
    public Finding getFindingById(Long id) {
        return findingRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Finding not found"));
    }

    @Transactional
    public Finding updateFindingStatus(Long findingId, Finding.FindingStatus newStatus,
                                      User updatedBy, String comment) {
        Finding finding = getFindingById(findingId);

        if ((newStatus == Finding.FindingStatus.FALSE_POSITIVE ||
             newStatus == Finding.FindingStatus.OUT_OF_SCOPE) &&
            (comment == null || comment.trim().isEmpty())) {
            throw new RuntimeException("Comment is required for FALSE_POSITIVE and OUT_OF_SCOPE statuses");
        }

        finding.setStatus(newStatus);
        finding.setUpdatedBy(updatedBy);
        finding = findingRepository.save(finding);

        if (comment != null && !comment.trim().isEmpty()) {
            addComment(findingId, updatedBy, comment);
        }

        return finding;
    }

    @Transactional
    public Comment addComment(Long findingId, User user, String text) {
        Finding finding = getFindingById(findingId);

        Comment comment = Comment.builder()
            .finding(finding)
            .user(user)
            .text(text)
            .build();

        return commentRepository.save(comment);
    }

    @Transactional(readOnly = true)
    public List<Finding> searchFindings(List<Long> projectIds,
                                        List<Vulnerability.Severity> severities,
                                        List<Finding.FindingStatus> statuses) {
        List<Finding> findings = findingRepository.findLatestByProjectIds(projectIds);
        return findings.stream()
            .filter(f -> severities == null || severities.isEmpty() ||
                         severities.contains(f.getVulnerability().getSeverity()))
            .filter(f -> statuses == null || statuses.isEmpty() ||
                         statuses.contains(f.getStatus()))
            .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<Comment> getFindingComments(Long findingId) {
        Finding finding = getFindingById(findingId);
        return commentRepository.findByFindingOrderByCreatedAtAsc(finding);
    }
}
