package com.genex.backend.analysis;

import jakarta.validation.constraints.NotBlank;

public record AnalysisRequest(
    String analysisName,
    @NotBlank(message = "Reference DNA sequence is required") String referenceSequence,
    @NotBlank(message = "Sample DNA sequence is required") String sampleSequence
) {}
