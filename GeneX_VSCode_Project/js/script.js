/**
 * GeneX - DNA Sequence Analysis and Mutation Detection System
 * Client-side validation, bioinformatics preview engine, and UI controller.
 * Designed for seamless Spring Boot + Thymeleaf integration.
 */
(function () {
  'use strict';

  const API_BASE = 'https://genex-1-depm.onrender.com/api/analyses';

  const STORAGE_KEY = 'genex_analysis_records_v1';
  const ACTIVE_ID_KEY = 'genex_active_analysis_id';

  /* ------------------------------------------------------------------------
     Standard Genetic Code (RNA Codon -> 3-Letter Amino Acid)
     ------------------------------------------------------------------------ */
  const CODON_TABLE = {
    UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
    CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
    AUU: 'Ile', AUC: 'Ile', AUA: 'Ile', AUG: 'Met',
    GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
    UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser',
    CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
    ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
    GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
    UAU: 'Tyr', UAC: 'Tyr', UAA: 'STOP', UAG: 'STOP',
    CAU: 'His', CAC: 'His', CAA: 'Gln', CAG: 'Gln',
    AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys',
    GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu',
    UGU: 'Cys', UGC: 'Cys', UGA: 'STOP', UGG: 'Trp',
    CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
    AGU: 'Ser', AGC: 'Ser', AGA: 'Arg', AGG: 'Arg',
    GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly'
  };

  /* ------------------------------------------------------------------------
     Clinical Workbench Presets
     ------------------------------------------------------------------------ */
  const WORKBENCH_PRESETS = {
    substitution: {
      name: 'BRCA1 Exon 11 - Point Substitution Panel',
      reference: 'ATGGATTTATCTGCTCTTCGCGTTGAAGAAGTACAAAATGTCATTAATGCTATGCAGAAAATCTTAGAGTGA',
      sample:    'ATGGATTTATCTGCTCTTCGCGTTGATGAAGTACAAAATGTCATTAATGCTATGCAGAAACTCTTAGAGTAA'
    },
    indel: {
      name: 'CFTR Exon 10 - Delta-F508 Indel Screening',
      reference: 'ATGCAGAGGTCGCCTCTGGAAAAGGCCAGCGTTGTCTCCAAACTTTTTTTCAGCTGGACCAGACCAATTTTGAGGAA',
      sample:    'ATGCAGAGGTCGCCTCTGGAAAAGGCCAGCGTTGTCTCCAAACTTTTTCAGCTGGACCAGACCAATTCATGAGGAA'
    },
    control: {
      name: 'TP53 Exon 5 - Wild-Type Identical Control',
      reference: 'ATGGAGGAGCCGCAGTCAGATCCTAGCGTCGAGCCCCCTCTGAGTCAGGAAACATTTTCAGACCTATGGAAATAA',
      sample:    'ATGGAGGAGCCGCAGTCAGATCCTAGCGTCGAGCCCCCTCTGAGTCAGGAAACATTTTCAGACCTATGGAAATAA'
    }
  };

  /* ------------------------------------------------------------------------
     Pre-Loaded Clinical Archive Records
     ------------------------------------------------------------------------ */
  const DEFAULT_RECORDS = [
    {
      id: 'GX-2026-1042',
      analysisName: 'BRCA1 Exon 11 - Point Substitution Panel',
      referenceSequence: WORKBENCH_PRESETS.substitution.reference,
      sampleSequence: WORKBENCH_PRESETS.substitution.sample,
      timestamp: '2026-11-27T14:22:00+05:30'
    },
    {
      id: 'GX-2026-1041',
      analysisName: 'CFTR Exon 10 - Delta-F508 Indel Screening',
      referenceSequence: WORKBENCH_PRESETS.indel.reference,
      sampleSequence: WORKBENCH_PRESETS.indel.sample,
      timestamp: '2026-11-26T17:45:00+05:30'
    },
    {
      id: 'GX-2026-1040',
      analysisName: 'TP53 Exon 5 - Wild-Type Identical Control',
      referenceSequence: WORKBENCH_PRESETS.control.reference,
      sampleSequence: WORKBENCH_PRESETS.control.sample,
      timestamp: '2026-11-25T11:10:00+05:30'
    },
    {
      id: 'GX-2026-1039',
      analysisName: 'HBB Beta-Globin Locus (GAG>GTG)',
      referenceSequence: 'ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTTGA',
      sampleSequence:    'ATGGTGCATCTGACTCCTGTGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTTGA',
      timestamp: '2026-11-24T09:30:00+05:30'
    }
  ];

  /* ------------------------------------------------------------------------
     Storage Helpers
     ------------------------------------------------------------------------ */
  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_RECORDS));
        return DEFAULT_RECORDS.slice();
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_RECORDS.slice();
    } catch (e) {
      return DEFAULT_RECORDS.slice();
    }
  }

  function saveRecord(record) {
    const records = loadRecords();
    const filtered = records.filter(function (r) { return r.id !== record.id; });
    filtered.unshift(record);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      localStorage.setItem(ACTIVE_ID_KEY, record.id);
    } catch (e) {
      // Ignore storage quota errors in restricted environments
    }
  }

  function getRecordById(id) {
    const records = loadRecords();
    if (id) {
      const match = records.find(function (r) { return r.id === id; });
      if (match) return match;
    }
    const activeId = localStorage.getItem(ACTIVE_ID_KEY);
    if (activeId) {
      const activeMatch = records.find(function (r) { return r.id === activeId; });
      if (activeMatch) return activeMatch;
    }
    return records[0];
  }

  /* ------------------------------------------------------------------------
     Bioinformatics Analysis Engine
     ------------------------------------------------------------------------ */
  function sanitizeSequence(seq) {
    return String(seq || '').toUpperCase().replace(/\s+/g, '');
  }

  function computeComposition(seq) {
    const counts = { A: 0, T: 0, G: 0, C: 0 };
    for (let i = 0; i < seq.length; i++) {
      const ch = seq[i];
      if (counts.hasOwnProperty(ch)) {
        counts[ch]++;
      }
    }
    const total = seq.length || 1;
    const gcCount = counts.G + counts.C;
    const atCount = counts.A + counts.T;
    return {
      length: seq.length,
      counts: counts,
      percentages: {
        A: ((counts.A / total) * 100).toFixed(1),
        T: ((counts.T / total) * 100).toFixed(1),
        G: ((counts.G / total) * 100).toFixed(1),
        C: ((counts.C / total) * 100).toFixed(1)
      },
      gcPercent: seq.length ? Number(((gcCount / seq.length) * 100).toFixed(1)) : 0,
      atPercent: seq.length ? Number(((atCount / seq.length) * 100).toFixed(1)) : 0
    };
  }

  function getComplement(seq) {
    const map = { A: 'T', T: 'A', G: 'C', C: 'G' };
    let out = '';
    for (let i = 0; i < seq.length; i++) {
      out += map[seq[i]] || 'N';
    }
    return out;
  }

  function detectCodons(seq) {
    const startCodons = [];
    const stopCodons = [];
    const stopSet = { TAA: true, TAG: true, TGA: true };

    for (let i = 0; i <= seq.length - 3; i++) {
      const codon = seq.slice(i, i + 3);
      if (codon === 'ATG') {
        startCodons.push({ codon: codon, position: i + 1 });
      } else if (stopSet[codon]) {
        stopCodons.push({ codon: codon, position: i + 1 });
      }
    }
    return { startCodons: startCodons, stopCodons: stopCodons };
  }

  /**
   * Needleman-Wunsch global alignment for accurate Substitution, Insertion, and Deletion detection.
   */
  function detectMutations(refSeq, sampleSeq) {
    const mutations = [];
    const mutatedSampleIndices = new Set();

    if (refSeq === sampleSeq) {
      return { mutations: mutations, mutatedSampleIndices: mutatedSampleIndices };
    }

    const n = refSeq.length;
    const m = sampleSeq.length;

    // Fast path for equal-length sequences if no indels are suspected, or full DP for <= 1200 bp
    if (n * m > 1500000) {
      const minLen = Math.min(n, m);
      for (let i = 0; i < minLen; i++) {
        if (refSeq[i] !== sampleSeq[i]) {
          mutations.push({
            index: mutations.length + 1,
            position: i + 1,
            type: 'Substitution',
            refBase: refSeq[i],
            sampleBase: sampleSeq[i],
            notation: 'c.' + (i + 1) + refSeq[i] + '>' + sampleSeq[i]
          });
          mutatedSampleIndices.add(i);
        }
      }
      return { mutations: mutations, mutatedSampleIndices: mutatedSampleIndices };
    }

    const matchScore = 2;
    const mismatchScore = -1;
    const gapPenalty = -2;

    const dp = Array.from({ length: n + 1 }, function () {
      return new Int32Array(m + 1);
    });

    for (let i = 0; i <= n; i++) dp[i][0] = i * gapPenalty;
    for (let j = 0; j <= m; j++) dp[0][j] = j * gapPenalty;

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const diag = dp[i - 1][j - 1] + (refSeq[i - 1] === sampleSeq[j - 1] ? matchScore : mismatchScore);
        const up = dp[i - 1][j] + gapPenalty;
        const left = dp[i][j - 1] + gapPenalty;
        dp[i][j] = Math.max(diag, up, left);
      }
    }

    // Traceback
    let i = n;
    let j = m;
    const ops = [];
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0) {
        const score = refSeq[i - 1] === sampleSeq[j - 1] ? matchScore : mismatchScore;
        if (dp[i][j] === dp[i - 1][j - 1] + score) {
          if (refSeq[i - 1] !== sampleSeq[j - 1]) {
            ops.push({
              position: i,
              type: 'Substitution',
              refBase: refSeq[i - 1],
              sampleBase: sampleSeq[j - 1],
              sampleIdx: j - 1,
              notation: 'c.' + i + refSeq[i - 1] + '>' + sampleSeq[j - 1]
            });
          }
          i--;
          j--;
          continue;
        }
      }
      if (i > 0 && dp[i][j] === dp[i - 1][j] + gapPenalty) {
        ops.push({
          position: i,
          type: 'Deletion',
          refBase: refSeq[i - 1],
          sampleBase: '-',
          sampleIdx: null,
          notation: 'c.' + i + 'del' + refSeq[i - 1]
        });
        i--;
      } else {
        ops.push({
          position: i + 1,
          type: 'Insertion',
          refBase: '-',
          sampleBase: sampleSeq[j - 1],
          sampleIdx: j - 1,
          notation: 'c.' + i + '_' + (i + 1) + 'ins' + sampleSeq[j - 1]
        });
        j--;
      }
    }

    ops.reverse();
    ops.forEach(function (op, idx) {
      mutations.push({
        index: idx + 1,
        position: op.position,
        type: op.type,
        refBase: op.refBase,
        sampleBase: op.sampleBase,
        notation: op.notation
      });
      if (op.sampleIdx !== null) {
        mutatedSampleIndices.add(op.sampleIdx);
      }
    });

    return { mutations: mutations, mutatedSampleIndices: mutatedSampleIndices };
  }

  function translateProtein(seq) {
    const mrna = seq.replace(/T/g, 'U');
    const startIdx = mrna.indexOf('AUG');
    const translateFrom = startIdx !== -1 ? startIdx : 0;
    const aminoAcids = [];

    for (let i = translateFrom; i <= mrna.length - 3; i += 3) {
      const codon = mrna.slice(i, i + 3);
      const aa = CODON_TABLE[codon] || 'Xaa';
      aminoAcids.push(aa);
      if (aa === 'STOP') {
        break;
      }
    }

    const codingLength = aminoAcids.filter(function (aa) { return aa !== 'STOP'; }).length;
    return {
      mrna: mrna,
      aminoAcids: aminoAcids,
      proteinLength: codingLength,
      hasStartCodon: startIdx !== -1
    };
  }

  function analyzeRecord(record) {
    const refSeq = sanitizeSequence(record.referenceSequence);
    const sampleSeq = sanitizeSequence(record.sampleSequence);
    const composition = computeComposition(sampleSeq);
    const complement = getComplement(refSeq);
    const codons = detectCodons(sampleSeq);
    const mutationResult = detectMutations(refSeq, sampleSeq);
    const protein = translateProtein(sampleSeq);

    return {
      record: record,
      refSeq: refSeq,
      sampleSeq: sampleSeq,
      complement: complement,
      composition: composition,
      codons: codons,
      mutations: mutationResult.mutations,
      mutatedSampleIndices: mutationResult.mutatedSampleIndices,
      protein: protein
    };
  }

  /* ------------------------------------------------------------------------
     UI Utilities (Toast, Date Formatting, Clipboard)
     ------------------------------------------------------------------------ */
  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>' +
      '<polyline points="22 4 12 14.01 9 11.01"></polyline>' +
      '</svg>' +
      '<span></span>';
    toast.querySelector('span').textContent = message;
    container.appendChild(toast);

    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      toast.style.transition = 'opacity 200ms ease, transform 200ms ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 2600);
  }

  function copyText(text, label) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(label + ' copied to clipboard');
      }).catch(function () {
        fallbackCopy(text, label);
      });
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(label + ' copied to clipboard');
    } catch (e) {
      showToast('Unable to copy sequence');
    }
    document.body.removeChild(ta);
  }

  function formatTimestamp(isoString) {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  }

  /* ------------------------------------------------------------------------
     Page 1: Sequence Workbench (index.html)
     ------------------------------------------------------------------------ */
  function initWorkbench() {
    const form = document.getElementById('workbenchForm');
    if (!form) return;

    const nameInput = document.getElementById('analysisName');
    const refInput = document.getElementById('referenceSequence');
    const sampleInput = document.getElementById('sampleSequence');
    const resetBtn = document.getElementById('resetWorkbenchBtn');
    const presetBtns = document.querySelectorAll('[data-preset]');

    function validateField(textarea, cardId, pillId, errorId, lengthId, gcId) {
      const card = document.getElementById(cardId);
      const pill = document.getElementById(pillId);
      const errorEl = document.getElementById(errorId);
      const lengthEl = document.getElementById(lengthId);
      const gcEl = document.getElementById(gcId);

      const cleaned = sanitizeSequence(textarea.value);
      if (textarea.value !== cleaned) {
        textarea.value = cleaned;
      }

      card.classList.remove('is-valid', 'is-invalid');
      pill.classList.remove('valid', 'invalid');

      if (!cleaned.length) {
        pill.textContent = 'Awaiting Input';
        lengthEl.textContent = '0 bp';
        gcEl.textContent = '0.0%';
        return false;
      }

      const invalidMatch = cleaned.match(/[^ATGC]/g);
      if (invalidMatch) {
        const uniqueBad = Array.from(new Set(invalidMatch)).join(', ');
        card.classList.add('is-invalid');
        pill.classList.add('invalid');
        pill.textContent = 'Invalid Base';
        errorEl.textContent = 'Invalid character(s) detected: ' + uniqueBad + '. Only A, T, G, C nucleotides are permitted.';
        lengthEl.textContent = cleaned.length + ' bp';
        gcEl.textContent = '--';
        return false;
      }

      const comp = computeComposition(cleaned);
      card.classList.add('is-valid');
      pill.classList.add('valid');
      pill.textContent = 'Verified ATGC';
      lengthEl.textContent = comp.length + ' bp';
      gcEl.textContent = comp.gcPercent.toFixed(1) + '%';
      return true;
    }

    function validateAll() {
      const refOk = validateField(refInput, 'refCard', 'refPill', 'refError', 'refLengthStat', 'refGcStat');
      const sampleOk = validateField(sampleInput, 'sampleCard', 'samplePill', 'sampleError', 'sampleLengthStat', 'sampleGcStat');
      return refOk && sampleOk;
    }

    refInput.addEventListener('input', validateAll);
    sampleInput.addEventListener('input', validateAll);

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-preset');
        const preset = WORKBENCH_PRESETS[key];
        if (!preset) return;
        nameInput.value = preset.name;
        refInput.value = preset.reference;
        sampleInput.value = preset.sample;
        validateAll();
        showToast('Loaded preset: ' + preset.name);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        nameInput.value = '';
        refInput.value = '';
        sampleInput.value = '';
        validateAll();
      });
    }

    

form.addEventListener('submit', async function (event) {
  event.preventDefault();

  if (!validateAll()) {
    showToast('Please enter valid A, T, G, C sequences for both strands.');
    return;
  }

  const record = {
    analysisName: (nameInput.value || '').trim() || 'Untitled Clinical Specimen',
    referenceSequence: sanitizeSequence(refInput.value),
    sampleSequence: sanitizeSequence(sampleInput.value)
  };

  try {
    showToast('Saving analysis to database...');

    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(record)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to save analysis.');
    }

    showToast('Analysis saved successfully!');

    try { localStorage.setItem(ACTIVE_ID_KEY, data.id); } catch (e) { /* ignore */ }

    window.location.href =
      'result.html?id=' + encodeURIComponent(data.id);

  } catch (error) {
    console.error('Database error:', error);
    showToast('Unable to save. Check whether backend is running.');
  }
});

    validateAll();
  }

  /* ------------------------------------------------------------------------
     Page 2: Clinical Analysis & Mutation Report (result.html)
     ------------------------------------------------------------------------ */
  async function initResultReport() {
    const reportRoot = document.getElementById('resultReport');
    if (!reportRoot) return;

    const params = new URLSearchParams(window.location.search);
    let recordId = params.get('id');
    const idFromUrl = !!recordId;

    // Opened from the menu without an ID: show the last viewed analysis,
    // or else the newest one saved in the database.
    if (!recordId) {
      try { recordId = localStorage.getItem(ACTIVE_ID_KEY); } catch (e) { recordId = null; }
    }
    if (!recordId) {
      try {
        const listResponse = await fetch(API_BASE);
        if (listResponse.ok) {
          const all = await listResponse.json();
          if (Array.isArray(all) && all.length > 0) recordId = all[0].id;
        }
      } catch (e) {
        console.error('Database error:', e);
      }
    }
    if (!recordId) {
      reportRoot.innerHTML = 'No analysis to show yet. <a href="index.html">Run a new analysis</a> or open one from <a href="history.html">History</a>.';
      return;
    }
    let record;

try {
  const response = await fetch(
    API_BASE + '/' + encodeURIComponent(recordId)
  );

  if (!response.ok) {
    // A remembered ID may belong to a deleted analysis: forget it and show the newest.
    if (!idFromUrl && response.status === 404) {
      try { localStorage.removeItem(ACTIVE_ID_KEY); } catch (e) { /* ignore */ }
      window.location.reload();
      return;
    }
    throw new Error('Analysis not found in database.');
  }

  record = await response.json();
  try { localStorage.setItem(ACTIVE_ID_KEY, record.id); } catch (e) { /* ignore */ }

} catch (error) {
  console.error('Database error:', error);
  reportRoot.textContent = 'Unable to load analysis. Check your backend.';
  return;
}
    const analysis = analyzeRecord(record);

    // Header
    document.getElementById('reportSpecimenName').textContent = record.analysisName;
    document.getElementById('reportIdBadge').textContent = record.id;
    document.getElementById('reportTimestamp').textContent = formatTimestamp(record.timestamp);

    // KPI Cards
    document.getElementById('kpiLength').textContent = analysis.sampleSeq.length + ' bp';
    document.getElementById('kpiLengthSub').textContent = 'Ref: ' + analysis.refSeq.length + ' bp';
    document.getElementById('kpiGc').textContent = analysis.composition.gcPercent.toFixed(1) + '%';
    document.getElementById('kpiGcSub').textContent = 'AT Content: ' + analysis.composition.atPercent.toFixed(1) + '%';
    document.getElementById('kpiMutations').textContent = String(analysis.mutations.length);
    document.getElementById('kpiMutationsSub').textContent =
      analysis.mutations.length === 0 ? 'No variants detected' : 'Variants logged';
    document.getElementById('kpiProtein').textContent = analysis.protein.proteinLength + ' aa';
    document.getElementById('kpiProteinSub').textContent =
      analysis.protein.hasStartCodon ? 'ORF from ATG start' : 'Frame 1 translation';

    // Nucleotide Composition Bars
    ['A', 'T', 'G', 'C'].forEach(function (base) {
      const count = analysis.composition.counts[base];
      const pct = analysis.composition.percentages[base];
      document.getElementById('count' + base).textContent = count + ' bp (' + pct + '%)';
      requestAnimationFrame(function () {
        document.getElementById('bar' + base).style.width = pct + '%';
      });
    });

    // Circular Gauge
    const gaugeArc = document.getElementById('gcGaugeArc');
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const gcFraction = analysis.composition.gcPercent / 100;
    gaugeArc.style.strokeDasharray = String(circumference);
    gaugeArc.style.strokeDashoffset = String(circumference);
    requestAnimationFrame(function () {
      gaugeArc.style.strokeDashoffset = String(circumference * (1 - gcFraction));
    });
    document.getElementById('gcGaugePct').textContent = analysis.composition.gcPercent.toFixed(1) + '%';
    document.getElementById('gaugeGcLegend').textContent = 'GC ' + analysis.composition.gcPercent.toFixed(1) + '%';
    document.getElementById('gaugeAtLegend').textContent = 'AT ' + analysis.composition.atPercent.toFixed(1) + '%';

    // Codon Detection Panel
    const startContainer = document.getElementById('startCodonList');
    const stopContainer = document.getElementById('stopCodonList');
    startContainer.innerHTML = '';
    stopContainer.innerHTML = '';

    if (analysis.codons.startCodons.length === 0) {
      startContainer.innerHTML = '<span class="empty-inline">No ATG start codons detected</span>';
    } else {
      analysis.codons.startCodons.forEach(function (c) {
        const badge = document.createElement('span');
        badge.className = 'codon-badge start';
        badge.innerHTML = '<span>' + c.codon + '</span><span class="codon-pos">@ pos ' + c.position + '</span>';
        startContainer.appendChild(badge);
      });
    }

    if (analysis.codons.stopCodons.length === 0) {
      stopContainer.innerHTML = '<span class="empty-inline">No stop codons (TAA, TAG, TGA) detected</span>';
    } else {
      analysis.codons.stopCodons.forEach(function (c) {
        const badge = document.createElement('span');
        badge.className = 'codon-badge stop';
        badge.innerHTML = '<span>' + c.codon + '</span><span class="codon-pos">@ pos ' + c.position + '</span>';
        stopContainer.appendChild(badge);
      });
    }

    // Color-coded Sequence Comparison Viewer
    function renderNucleotides(containerId, seq, highlightIndices) {
      const container = document.getElementById(containerId);
      container.innerHTML = '';
      const frag = document.createDocumentFragment();
      for (let i = 0; i < seq.length; i++) {
        const base = seq[i];
        const span = document.createElement('span');
        span.className = 'nt-base nt-' + base + (highlightIndices && highlightIndices.has(i) ? ' is-mutated' : '');
        span.textContent = base;
        span.title = 'Position ' + (i + 1) + ': ' + base;
        frag.appendChild(span);
      }
      container.appendChild(frag);
    }

    renderNucleotides('refStrandView', analysis.refSeq, null);
    renderNucleotides('compStrandView', analysis.complement, null);
    renderNucleotides('sampleStrandView', analysis.sampleSeq, analysis.mutatedSampleIndices);

    // Copy Sequence Buttons
    document.getElementById('copyRefBtn').addEventListener('click', function () {
      copyText(analysis.refSeq, 'Reference DNA (5\'->3\')');
    });
    document.getElementById('copyCompBtn').addEventListener('click', function () {
      copyText(analysis.complement, 'Complementary DNA (3\'->5\')');
    });
    document.getElementById('copySampleBtn').addEventListener('click', function () {
      copyText(analysis.sampleSeq, 'Sample DNA (5\'->3\')');
    });

    // Mutation Detection Log Table & Filters
    const mutationBody = document.getElementById('mutationTableBody');
    const filterButtons = document.querySelectorAll('[data-mutation-filter]');

    function renderMutationTable(filterType) {
      mutationBody.innerHTML = '';
      const items = analysis.mutations.filter(function (m) {
        return filterType === 'All' || m.type === filterType;
      });

      if (items.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML =
          '<td colspan="6" style="text-align:center; padding: 1.6rem; color: var(--text-muted);">' +
          (analysis.mutations.length === 0
            ? 'Sample sequence matches Reference sequence with 100% identity. No mutations detected.'
            : 'No mutations match the selected filter (' + filterType + ').') +
          '</td>';
        mutationBody.appendChild(row);
        return;
      }

      items.forEach(function (m) {
        const badgeClass =
          m.type === 'Substitution' ? 'badge-substitution' :
          m.type === 'Insertion' ? 'badge-insertion' : 'badge-deletion';
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td class="mono-cell">' + m.index + '</td>' +
          '<td class="mono-cell">Pos ' + m.position + '</td>' +
          '<td><span class="badge ' + badgeClass + '">' + m.type + '</span></td>' +
          '<td class="mono-cell">' + m.refBase + '</td>' +
          '<td class="mono-cell">' + m.sampleBase + '</td>' +
          '<td class="mono-cell">' + m.notation + '</td>';
        mutationBody.appendChild(tr);
      });
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterButtons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        renderMutationTable(btn.getAttribute('data-mutation-filter'));
      });
    });

    renderMutationTable('All');

    // Protein Sequence Prediction Panel
    document.getElementById('mrnaSequenceView').textContent = analysis.protein.mrna;
    const proteinContainer = document.getElementById('proteinChainView');
    proteinContainer.innerHTML = '';

    if (analysis.protein.aminoAcids.length === 0) {
      proteinContainer.innerHTML = '<span class="empty-inline">Sequence too short for codon translation (minimum 3 bases required).</span>';
    } else {
      analysis.protein.aminoAcids.forEach(function (aa, idx) {
        const block = document.createElement('span');
        let cls = 'aa-block';
        if (aa === 'Met') cls += ' aa-start';
        if (aa === 'STOP') cls += ' aa-stop';
        block.className = cls;
        block.innerHTML = '<span class="aa-index">' + (idx + 1) + '</span><span>' + aa + '</span>';
        proteinContainer.appendChild(block);
      });
    }

    document.getElementById('copyProteinBtn').addEventListener('click', function () {
      const chainText = analysis.protein.aminoAcids.join('-');
      copyText(chainText, 'Translated Protein Sequence');
    });

    // Print / Export PDF
    const printBtn = document.getElementById('printReportBtn');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Page 3: Saved Analysis Archive (history.html)
     ------------------------------------------------------------------------ */
  
async function initHistoryArchive() {
  
  const archiveTableBody = document.getElementById('historyTableBody');
  if (!archiveTableBody) return;

  const searchInput = document.getElementById('historySearchInput');
  const statusFilter = document.getElementById('historyStatusFilter');

  let databaseRecords;

  try {
    const response = await fetch(API_BASE);

    if (!response.ok) {
      throw new Error('Unable to load history from database.');
    }

    databaseRecords = await response.json();

  } catch (error) {
    console.error('Database error:', error);
    archiveTableBody.innerHTML =
      '<tr><td colspan="7">Unable to load database records. Check your backend.</td></tr>';
    return;
  }

  const records = databaseRecords.map(function (rec) {
    const analyzed = analyzeRecord(rec);

    return {
      id: rec.id,
      analysisName: rec.analysisName,
      timestamp: rec.timestamp,
      length: analyzed.sampleSeq.length,
      gcPercent: analyzed.composition.gcPercent,
      mutationCount: analyzed.mutations.length
    };
  });

  // Summary Metrics
  const totalRecords = records.length;
  const avgGc = totalRecords
    ? (records.reduce(function (acc, r) {
        return acc + r.gcPercent;
      }, 0) / totalRecords).toFixed(1)
    : '0.0';

  const totalMutations = records.reduce(function (acc, r) {
    return acc + r.mutationCount;
  }, 0);

  document.getElementById('metricTotalRecords').textContent = String(totalRecords);
  document.getElementById('metricAvgGc').textContent = avgGc + '%';
  document.getElementById('metricTotalMutations').textContent = String(totalMutations);

  function renderRows() {
    const query = (searchInput.value || '').trim().toLowerCase();
    const filterVal = statusFilter.value;

    const filtered = records.filter(function (r) {
      const matchesQuery =
        !query ||
        r.analysisName.toLowerCase().includes(query) ||
        r.id.toLowerCase().includes(query);

      const matchesStatus =
        filterVal === 'all' ||
        (filterVal === 'mutations' && r.mutationCount > 0) ||
        (filterVal === 'clean' && r.mutationCount === 0);

      return matchesQuery && matchesStatus;
    });

    archiveTableBody.innerHTML = '';

    if (filtered.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.innerHTML =
        '<td colspan="7" style="text-align:center; padding: 1.75rem; color: var(--text-muted);">' +
        'No archived sequence analyses match your current search or filter criteria.' +
        '</td>';
      archiveTableBody.appendChild(emptyRow);
      return;
    }

    filtered.forEach(function (r) {
      const statusBadge = r.mutationCount > 0
        ? '<span class="badge badge-detected">' + r.mutationCount + ' Mutation' + (r.mutationCount > 1 ? 's' : '') + '</span>'
        : '<span class="badge badge-clean">No Mutations</span>';

      const tr = document.createElement('tr');

      tr.innerHTML =
        '<td class="mono-cell">' + r.id + '</td>' +
        '<td style="font-weight: 600;"></td>' +
        '<td style="color: var(--text-secondary);">' + formatTimestamp(r.timestamp) + '</td>' +
        '<td class="mono-cell">' + r.length + ' bp</td>' +
        '<td class="mono-cell">' + r.gcPercent.toFixed(1) + '%</td>' +
        '<td>' + statusBadge + '</td>' +
        '<td><a class="btn btn-secondary btn-sm" href="result.html?id=' + encodeURIComponent(r.id) + '">View Report</a></td>';

      tr.children[1].textContent = r.analysisName;
      archiveTableBody.appendChild(tr);
    });
  }

  searchInput.addEventListener('input', renderRows);
  statusFilter.addEventListener('change', renderRows);
  renderRows();
}


  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', function () {
  initWorkbench();
  initResultReport();
  initHistoryArchive();
});
})();
