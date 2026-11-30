package com.genex.backend.record;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "dna_analyses")
public class AnalysisRecord {
    @Id
    @Column(length = 36, nullable = false)
    private String id;
    @Column(nullable = false, length = 200)
    private String analysisName;
    @Column(nullable = false, columnDefinition = "text")
    private String referenceSequence;
    @Column(nullable = false, columnDefinition = "text")
    private String sampleSequence;
    @Column(nullable = false)
    private Instant timestamp;
    @Column(nullable = false)
    private int sequenceLength;
    @Column(nullable = false)
    private double gcPercent;
    @Column(nullable = false)
    private int mutationCount;
    @OneToMany(mappedBy = "analysis", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("mutationIndex ASC")
    private List<MutationRecord> mutations = new ArrayList<>();

    protected AnalysisRecord() {}
    public AnalysisRecord(String analysisName, String referenceSequence, String sampleSequence,
                          Instant timestamp, int sequenceLength, double gcPercent) {
        this.id = "GX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        this.analysisName = analysisName;
        this.referenceSequence = referenceSequence;
        this.sampleSequence = sampleSequence;
        this.timestamp = timestamp;
        this.sequenceLength = sequenceLength;
        this.gcPercent = gcPercent;
    }
    public void setMutations(List<MutationRecord> values) {
        mutations.clear();
        for (MutationRecord mutation : values) { mutation.setAnalysis(this); mutations.add(mutation); }
        mutationCount = mutations.size();
    }
    public String getId() { return id; }
    public String getAnalysisName() { return analysisName; }
    public String getReferenceSequence() { return referenceSequence; }
    public String getSampleSequence() { return sampleSequence; }
    public Instant getTimestamp() { return timestamp; }
    public int getSequenceLength() { return sequenceLength; }
    public double getGcPercent() { return gcPercent; }
    public int getMutationCount() { return mutationCount; }
    public List<MutationRecord> getMutations() { return mutations; }
}
