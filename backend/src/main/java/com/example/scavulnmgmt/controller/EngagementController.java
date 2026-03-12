package com.example.scavulnmgmt.controller;

import com.example.scavulnmgmt.model.Engagement;
import com.example.scavulnmgmt.model.Finding;
import com.example.scavulnmgmt.model.Project;
import com.example.scavulnmgmt.service.EngagementService;
import com.example.scavulnmgmt.service.FindingService;
import com.example.scavulnmgmt.service.ProjectService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/engagements")
@RequiredArgsConstructor
public class EngagementController {
    private final EngagementService engagementService;
    private final ProjectService projectService;
    private final FindingService findingService;

    @GetMapping("/{id}")
    public ResponseEntity<Engagement> getEngagement(@PathVariable Long id) {
        Engagement engagement = engagementService.getEngagementById(id);
        return ResponseEntity.ok(engagement);
    }

    @GetMapping("/{id}/findings")
    public ResponseEntity<List<Finding>> getEngagementFindings(@PathVariable Long id) {
        Engagement engagement = engagementService.getEngagementById(id);
        List<Finding> findings = findingService.getEngagementFindings(engagement);
        return ResponseEntity.ok(findings);
    }

    @PostMapping("/projects/{projectId}")
    public ResponseEntity<?> createEngagement(@PathVariable Long projectId) {
        Project project = projectService.getProjectById(projectId);
        Engagement engagement = engagementService.createEngagement(project);
        engagementService.runScanAsync(engagement.getId());
        return ResponseEntity.accepted().body(Map.of(
            "message", "Scan started",
            "engagementId", engagement.getId()
        ));
    }

    @GetMapping("/projects/{projectId}")
    public ResponseEntity<List<Engagement>> getProjectEngagements(@PathVariable Long projectId) {
        Project project = projectService.getProjectById(projectId);
        List<Engagement> engagements = engagementService.getProjectEngagements(project);
        return ResponseEntity.ok(engagements);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteEngagement(@PathVariable Long id) {
        engagementService.deleteEngagement(id);
        return ResponseEntity.ok().build();
    }
}
