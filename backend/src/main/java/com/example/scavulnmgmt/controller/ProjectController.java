package com.example.scavulnmgmt.controller;

import com.example.scavulnmgmt.model.Project;
import com.example.scavulnmgmt.model.User;
import com.example.scavulnmgmt.service.FileStorageService;
import com.example.scavulnmgmt.service.ProjectService;
import com.example.scavulnmgmt.service.UserService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {
    private final ProjectService projectService;
    private final UserService userService;
    private final FileStorageService fileStorageService;

    @GetMapping
    public ResponseEntity<List<Project>> getUserProjects(Authentication authentication) {
        User user = userService.getUserByUsername(authentication.getName());
        boolean isAdmin = authentication.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        List<Project> projects = projectService.getVisibleProjects(user, isAdmin);
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Project> getProject(@PathVariable Long id) {
        Project project = projectService.getProjectById(id);
        return ResponseEntity.ok(project);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Project> createProject(
            @RequestParam String name,
            @RequestParam(required = false) String description,
            @RequestParam Project.SourceType sourceType,
            @RequestParam(required = false) String gitUrl,
            @RequestParam(required = false) MultipartFile file,
            Authentication authentication) throws IOException {

        User user = userService.getUserByUsername(authentication.getName());

        String sourcePath;
        if (sourceType == Project.SourceType.GIT) {
            if (gitUrl == null || gitUrl.isBlank()) {
                return ResponseEntity.badRequest().build();
            }
            sourcePath = gitUrl;
        } else {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            sourcePath = fileStorageService.store(file);
        }

        Project project = projectService.createProject(name, description, sourceType, sourcePath, user);
        return ResponseEntity.ok(project);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Project> updateProject(
            @PathVariable Long id,
            @RequestParam String name,
            @RequestParam(required = false) String description,
            @RequestParam Project.SourceType sourceType,
            @RequestParam(required = false) String gitUrl,
            @RequestParam(required = false) MultipartFile file) throws IOException {

        Project existing = projectService.getProjectById(id);

        String sourcePath;
        if (sourceType == Project.SourceType.GIT) {
            sourcePath = (gitUrl != null && !gitUrl.isBlank()) ? gitUrl : existing.getSourcePath();
        } else {
            if (file != null && !file.isEmpty()) {
                if (existing.getSourceType() != Project.SourceType.GIT) {
                    fileStorageService.delete(existing.getSourcePath());
                }
                sourcePath = fileStorageService.store(file);
            } else {
                sourcePath = existing.getSourcePath();
            }
        }

        Project project = projectService.updateProject(id, name, description, sourceType, sourcePath);
        return ResponseEntity.ok(project);
    }

    @PutMapping("/{id}/visibility")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Project> updateVisibility(
            @PathVariable Long id,
            @RequestBody VisibilityRequest request) {
        Project project = projectService.updateVisibility(id, request.isPublic());
        return ResponseEntity.ok(project);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProject(@PathVariable Long id) {
        Project project = projectService.getProjectById(id);
        if (project.getSourceType() != Project.SourceType.GIT) {
            fileStorageService.delete(project.getSourcePath());
        }
        projectService.deleteProject(id);
        return ResponseEntity.ok().build();
    }

    @Data
    static class VisibilityRequest {
        private boolean isPublic;
    }
}
