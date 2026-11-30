package com.genex.backend.analysis;

import com.genex.backend.record.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api/analyses")
public class AnalysisController {
    private final AnalysisRepository repository;
    private final DnaAnalysisService service;
    public AnalysisController(AnalysisRepository repository, DnaAnalysisService service) { this.repository=repository; this.service=service; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AnalysisResponse create(@Valid @RequestBody AnalysisRequest request) {
        AnalysisRecord record=service.createRecord(request,repository);
        return AnalysisResponse.from(record,service.analyzeRecord(record));
    }
    @GetMapping
    public List<AnalysisResponse> all() {
        return repository.findAllByOrderByTimestampDesc().stream().map(r -> AnalysisResponse.from(r,service.analyzeRecord(r))).toList();
    }
    @GetMapping("/{id}")
    public AnalysisResponse one(@PathVariable String id) {
        AnalysisRecord record=repository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Analysis not found: "+id));
        return AnalysisResponse.from(record,service.analyzeRecord(record));
    }
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        if(!repository.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Analysis not found: "+id);
        repository.deleteById(id);
    }
}
