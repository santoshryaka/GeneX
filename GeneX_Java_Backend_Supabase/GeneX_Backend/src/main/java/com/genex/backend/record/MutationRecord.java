package com.genex.backend.record;

import jakarta.persistence.*;

@Entity
@Table(name = "dna_mutations")
public class MutationRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "analysis_id", nullable = false)
    private AnalysisRecord analysis;
    @Column(nullable = false) private int mutationIndex;
    @Column(nullable = false) private int position;
    @Column(nullable = false, length = 20) private String type;
    @Column(nullable = false, length = 1) private String refBase;
    @Column(nullable = false, length = 1) private String sampleBase;
    @Column(nullable = false, length = 100) private String notation;
    protected MutationRecord() {}
    public MutationRecord(int mutationIndex, int position, String type, String refBase, String sampleBase, String notation) {
        this.mutationIndex = mutationIndex; this.position = position; this.type = type;
        this.refBase = refBase; this.sampleBase = sampleBase; this.notation = notation;
    }
    void setAnalysis(AnalysisRecord analysis) { this.analysis = analysis; }
    public int getIndex() { return mutationIndex; }
    public int getPosition() { return position; }
    public String getType() { return type; }
    public String getRefBase() { return refBase; }
    public String getSampleBase() { return sampleBase; }
    public String getNotation() { return notation; }
}
