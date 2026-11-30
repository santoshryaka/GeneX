package com.genex.backend.analysis;

import com.genex.backend.record.AnalysisRecord;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public record AnalysisResponse(
    String id, String analysisName, String referenceSequence, String sampleSequence, Instant timestamp,
    int sequenceLength, double gcPercent, double atPercent, Map<String,Integer> counts,
    Map<String,Double> percentages, String complement, List<CodonPosition> startCodons,
    List<CodonPosition> stopCodons, List<MutationView> mutations, String mrna,
    List<String> aminoAcids, int proteinLength, boolean hasStartCodon
) {
    public record CodonPosition(String codon, int position) {}
    public record MutationView(int index, int position, String type, String refBase, String sampleBase, String notation) {}
    public static AnalysisResponse from(AnalysisRecord record, DnaAnalysisService.AnalysisData data) {
        return new AnalysisResponse(record.getId(), record.getAnalysisName(), record.getReferenceSequence(),
            record.getSampleSequence(), record.getTimestamp(), data.length(), data.gcPercent(), data.atPercent(),
            data.counts(), data.percentages(), data.complement(), data.startCodons(), data.stopCodons(),
            data.mutations(), data.mrna(), data.aminoAcids(), data.proteinLength(), data.hasStartCodon());
    }
}
