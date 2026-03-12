package com.example.scavulnmgmt.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class TrivyResult {
    @JsonProperty("Results")
    private List<Result> results;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Result {
        @JsonProperty("Target")
        private String target;

        @JsonProperty("Vulnerabilities")
        private List<TrivyVulnerability> vulnerabilities;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class TrivyVulnerability {
        @JsonProperty("VulnerabilityID")
        private String vulnerabilityId;

        @JsonProperty("PkgName")
        private String pkgName;

        @JsonProperty("InstalledVersion")
        private String installedVersion;

        @JsonProperty("FixedVersion")
        private String fixedVersion;

        @JsonProperty("Severity")
        private String severity;

        @JsonProperty("Title")
        private String title;

        @JsonProperty("Description")
        private String description;

        @JsonProperty("PublishedDate")
        private String publishedDate;

        @JsonProperty("References")
        private List<String> references;

        @JsonProperty("CVSS")
        private CVSS cvss;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class CVSS {
        @JsonProperty("nvd")
        private NVDScore nvd;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class NVDScore {
        @JsonProperty("V3Score")
        private Double v3Score;
    }
}
