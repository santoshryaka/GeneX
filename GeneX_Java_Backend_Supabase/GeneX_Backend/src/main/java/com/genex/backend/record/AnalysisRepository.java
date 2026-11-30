package com.genex.backend.record;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AnalysisRepository extends JpaRepository<AnalysisRecord, String> {
    List<AnalysisRecord> findAllByOrderByTimestampDesc();
}
