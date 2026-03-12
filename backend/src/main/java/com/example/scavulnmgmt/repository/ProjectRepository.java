package com.example.scavulnmgmt.repository;

import com.example.scavulnmgmt.model.Project;
import com.example.scavulnmgmt.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByOwner(User owner);
    List<Project> findByOwnerOrderByCreatedAtDesc(User owner);
    List<Project> findAllByOrderByCreatedAtDesc();
    List<Project> findByIsPublicTrueOrOwnerOrderByCreatedAtDesc(User owner);
}
