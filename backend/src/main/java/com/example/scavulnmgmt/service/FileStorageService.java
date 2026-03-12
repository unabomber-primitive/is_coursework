package com.example.scavulnmgmt.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
@Slf4j
public class FileStorageService {

    @Value("${app.upload.dir:/tmp/sca-uploads}")
    private String uploadDir;

    public String store(MultipartFile file) throws IOException {
        Path uploadPath = Paths.get(uploadDir);
        Files.createDirectories(uploadPath);

        String originalName = file.getOriginalFilename() != null
                ? file.getOriginalFilename().replaceAll("[^a-zA-Z0-9._-]", "_")
                : "upload";
        String storedName = UUID.randomUUID() + "_" + originalName;
        Path destination = uploadPath.resolve(storedName);

        Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);
        log.info("Stored uploaded file: {}", destination);
        return destination.toString();
    }

    public void delete(String storedPath) {
        if (storedPath == null) return;
        try {
            Path path = Paths.get(storedPath);
            if (path.startsWith(Paths.get(uploadDir))) {
                Files.deleteIfExists(path);
                log.info("Deleted uploaded file: {}", storedPath);
            }
        } catch (IOException e) {
            log.warn("Failed to delete uploaded file: {}", storedPath, e);
        }
    }

    public static String originalName(String storedPath) {
        if (storedPath == null) return "";
        String filename = Paths.get(storedPath).getFileName().toString();
        return filename.length() > 37 ? filename.substring(37) : filename;
    }
}
