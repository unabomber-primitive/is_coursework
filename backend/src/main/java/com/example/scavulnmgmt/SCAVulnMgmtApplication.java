package com.example.scavulnmgmt;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class SCAVulnMgmtApplication {
    public static void main(String[] args) {
        SpringApplication.run(SCAVulnMgmtApplication.class, args);
    }
}
