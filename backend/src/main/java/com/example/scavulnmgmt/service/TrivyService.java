package com.example.scavulnmgmt.service;

import com.example.scavulnmgmt.dto.TrivyResult;
import com.example.scavulnmgmt.model.Project;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.*;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@Service
@RequiredArgsConstructor
@Slf4j
public class TrivyService {
    private final ObjectMapper objectMapper;

    private final java.util.concurrent.ConcurrentHashMap<Long, Process> activeProcesses =
            new java.util.concurrent.ConcurrentHashMap<>();

    public void killIfRunning(Long engagementId) {
        Process p = activeProcesses.remove(engagementId);
        if (p != null && p.isAlive()) {
            p.destroyForcibly();
            log.info("Killed scan process for engagement {}", engagementId);
        }
    }

    @Value("${trivy.path:/usr/local/bin/trivy}")
    private String trivyPath;

    @Value("${trivy.temp.dir:/tmp/sca-scans}")
    private String tempDir;

    public TrivyResult scanProject(Project project, Long engagementId) throws Exception {
        String[] command;
        String cleanupPath = null;

        if (project.getSourceType() == Project.SourceType.SBOM) {
            command = new String[]{
                trivyPath, "sbom", project.getSourcePath(),
                "--format", "json", "--quiet"
            };
        } else if (project.getSourceType() == Project.SourceType.LOCAL) {
            String extractedPath = extractZip(project.getSourcePath());
            cleanupPath = extractedPath;
            command = new String[]{
                trivyPath, "fs", extractedPath,
                "--format", "json", "--quiet"
            };
        } else {
            String clonedPath = cloneRepository(project.getSourcePath());
            cleanupPath = clonedPath;
            command = new String[]{
                trivyPath, "fs", clonedPath,
                "--format", "json", "--quiet"
            };
        }

        log.info("Executing Trivy scan: {}", String.join(" ", command));

        ProcessBuilder processBuilder = new ProcessBuilder(command);
        processBuilder.redirectErrorStream(true);
        Process process = processBuilder.start();
        activeProcesses.put(engagementId, process);

        StringBuilder output = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(process.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                output.append(line).append("\n");
            }
        } finally {
            activeProcesses.remove(engagementId);
        }

        boolean finished = process.waitFor(30, TimeUnit.MINUTES);
        if (!finished) {
            process.destroyForcibly();
            throw new RuntimeException("Trivy scan timed out after 30 minutes");
        }
        int exitCode = process.exitValue();
        if (exitCode != 0) {
            String details = output.toString().trim();
            throw new RuntimeException("Trivy scan failed with exit code " + exitCode
                    + (details.isEmpty() ? "" : ":\n" + details));
        }

        if (cleanupPath != null) {
            cleanupTempDirectory(cleanupPath);
        }

        String jsonOutput = output.toString();
        log.debug("Trivy output: {}", jsonOutput);

        return objectMapper.readValue(jsonOutput, TrivyResult.class);
    }

    private String cloneRepository(String gitUrl) throws Exception {
        Path tempPath = Paths.get(tempDir, UUID.randomUUID().toString());
        Files.createDirectories(tempPath);

        String[] command = {"git", "clone", "--depth", "1", gitUrl, tempPath.toString()};
        log.info("Cloning repository: {}", gitUrl);

        ProcessBuilder processBuilder = new ProcessBuilder(command);
        processBuilder.redirectErrorStream(true);
        processBuilder.environment().put("GIT_TERMINAL_PROMPT", "0");
        Process process = processBuilder.start();

        StringBuilder cloneOutput = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
            String line;
            while (reader.ready() || process.isAlive()) {
                if ((line = reader.readLine()) != null) {
                    cloneOutput.append(line).append("\n");
                }
            }
        }

        boolean finished = process.waitFor(5, TimeUnit.MINUTES);
        if (!finished) {
            process.destroyForcibly();
            throw new RuntimeException("Git clone timed out after 5 minutes — repository may be unreachable");
        }
        int exitCode = process.exitValue();
        if (exitCode != 0) {
            String details = cloneOutput.toString().trim();
            throw new RuntimeException("Git clone failed with exit code " + exitCode
                    + (details.isEmpty() ? "" : ":\n" + details));
        }

        return tempPath.toString();
    }

    private String extractZip(String zipFilePath) throws IOException {
        Path extractDir = Paths.get(tempDir, UUID.randomUUID().toString());
        Files.createDirectories(extractDir);

        log.info("Extracting ZIP archive: {}", zipFilePath);

        try (ZipInputStream zis = new ZipInputStream(new FileInputStream(zipFilePath))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                Path entryPath = extractDir.resolve(entry.getName()).normalize();
                if (!entryPath.startsWith(extractDir)) {
                    throw new IOException("ZIP entry outside target directory: " + entry.getName());
                }
                if (entry.isDirectory()) {
                    Files.createDirectories(entryPath);
                } else {
                    Files.createDirectories(entryPath.getParent());
                    Files.copy(zis, entryPath, StandardCopyOption.REPLACE_EXISTING);
                }
                zis.closeEntry();
            }
        }

        return extractDir.toString();
    }

    public void cleanupTempDirectory(String path) {
        try {
            if (path.startsWith(tempDir)) {
                deleteDirectory(new File(path));
                log.info("Cleaned up temporary directory: {}", path);
            }
        } catch (Exception e) {
            log.warn("Failed to cleanup directory: {}", path, e);
        }
    }

    private void deleteDirectory(File directory) {
        if (directory.exists()) {
            File[] files = directory.listFiles();
            if (files != null) {
                for (File file : files) {
                    if (file.isDirectory()) {
                        deleteDirectory(file);
                    } else {
                        file.delete();
                    }
                }
            }
            directory.delete();
        }
    }
}
