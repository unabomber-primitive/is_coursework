package com.example.scavulnmgmt.controller;

import com.example.scavulnmgmt.model.Comment;
import com.example.scavulnmgmt.model.Finding;
import com.example.scavulnmgmt.model.User;
import com.example.scavulnmgmt.model.Vulnerability;
import com.example.scavulnmgmt.service.FindingService;
import com.example.scavulnmgmt.service.UserService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/findings")
@RequiredArgsConstructor
public class FindingController {
    private final FindingService findingService;
    private final UserService userService;

    @GetMapping("/{id}")
    public ResponseEntity<Finding> getFinding(@PathVariable Long id) {
        Finding finding = findingService.getFindingById(id);
        return ResponseEntity.ok(finding);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Finding> updateFindingStatus(
            @PathVariable Long id,
            @RequestBody UpdateStatusRequest request,
            Authentication authentication) {
        User user = userService.getUserByUsername(authentication.getName());
        Finding finding = findingService.updateFindingStatus(
            id,
            request.getStatus(),
            user,
            request.getComment()
        );
        return ResponseEntity.ok(finding);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<Comment> addComment(
            @PathVariable Long id,
            @RequestBody AddCommentRequest request,
            Authentication authentication) {
        User user = userService.getUserByUsername(authentication.getName());
        Comment comment = findingService.addComment(id, user, request.getText());
        return ResponseEntity.ok(comment);
    }

    @GetMapping("/{id}/comments")
    public ResponseEntity<List<Comment>> getFindingComments(@PathVariable Long id) {
        List<Comment> comments = findingService.getFindingComments(id);
        return ResponseEntity.ok(comments);
    }

    @GetMapping("/search")
    public ResponseEntity<List<Finding>> searchFindings(
            @RequestParam List<Long> projectIds,
            @RequestParam(required = false) List<String> severities,
            @RequestParam(required = false) List<String> statuses) {
        List<Vulnerability.Severity> severityList = severities != null
            ? severities.stream().map(Vulnerability.Severity::valueOf).collect(Collectors.toList())
            : null;
        List<Finding.FindingStatus> statusList = statuses != null
            ? statuses.stream().map(Finding.FindingStatus::valueOf).collect(Collectors.toList())
            : null;
        List<Finding> findings = findingService.searchFindings(projectIds, severityList, statusList);
        return ResponseEntity.ok(findings);
    }

    @Data
    static class UpdateStatusRequest {
        private Finding.FindingStatus status;
        private String comment;
    }

    @Data
    static class AddCommentRequest {
        private String text;
    }
}
