package com.example.scavulnmgmt.service;

import com.example.scavulnmgmt.model.Engagement;
import com.example.scavulnmgmt.repository.EngagementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class EngagementStatusUpdater {

    private final EngagementRepository engagementRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void setRunning(Long id) {
        Engagement e = engagementRepository.findById(id).orElseThrow();
        e.setStatus(Engagement.EngagementStatus.RUNNING);
        engagementRepository.save(e);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void setCompleted(Long id) {
        Engagement e = engagementRepository.findById(id).orElseThrow();
        e.setStatus(Engagement.EngagementStatus.COMPLETED);
        e.setCompletedAt(LocalDateTime.now());
        engagementRepository.save(e);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void setFailed(Long id, String errorMessage) {
        Engagement e = engagementRepository.findById(id).orElseThrow();
        e.setStatus(Engagement.EngagementStatus.FAILED);
        e.setErrorMessage(errorMessage != null && errorMessage.length() > 2000
                ? errorMessage.substring(0, 2000) + "…"
                : errorMessage);
        engagementRepository.save(e);
    }
}
