package com.example.scavulnmgmt.service;

import com.example.scavulnmgmt.model.Project;
import com.example.scavulnmgmt.model.User;
import com.example.scavulnmgmt.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {
    private final ProjectRepository projectRepository;

    @Transactional(readOnly = true)
    public List<Project> getAllProjects() {
        return projectRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Project> getUserProjects(User user) {
        return projectRepository.findByOwnerOrderByCreatedAtDesc(user);
    }

    @Transactional(readOnly = true)
    public List<Project> getVisibleProjects(User user, boolean isAdmin) {
        if (isAdmin) {
            return projectRepository.findAllByOrderByCreatedAtDesc();
        }
        return projectRepository.findByIsPublicTrueOrOwnerOrderByCreatedAtDesc(user);
    }

    @Transactional
    public Project updateVisibility(Long id, boolean isPublic) {
        Project project = getProjectById(id);
        project.setIsPublic(isPublic);
        return projectRepository.save(project);
    }

    @Transactional(readOnly = true)
    public Project getProjectById(Long id) {
        return projectRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Project not found"));
    }

    @Transactional
    public Project createProject(String name, String description,
                                Project.SourceType sourceType,
                                String sourcePath, User owner) {
        Project project = Project.builder()
            .name(name)
            .description(description)
            .sourceType(sourceType)
            .sourcePath(sourcePath)
            .owner(owner)
            .build();

        return projectRepository.save(project);
    }

    @Transactional
    public Project updateProject(Long id, String name, String description,
                                Project.SourceType sourceType, String sourcePath) {
        Project project = getProjectById(id);
        project.setName(name);
        project.setDescription(description);
        project.setSourceType(sourceType);
        project.setSourcePath(sourcePath);
        return projectRepository.save(project);
    }

    @Transactional
    public void deleteProject(Long id) {
        projectRepository.deleteById(id);
    }
}
