package com.genex.backend.analysis;

import com.genex.backend.record.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.*;

@Service
public class DnaAnalysisService {
    private static final Map<String,String> CODONS = buildCodons();
    public record MutationData(int index, int position, String type, String refBase, String sampleBase, String notation, int sampleIndex) {}
    public record AnalysisData(int length, double gcPercent, double atPercent, Map<String,Integer> counts,
        Map<String,Double> percentages, String complement, List<AnalysisResponse.CodonPosition> startCodons,
        List<AnalysisResponse.CodonPosition> stopCodons, List<AnalysisResponse.MutationView> mutations,
        String mrna, List<String> aminoAcids, int proteinLength, boolean hasStartCodon) {}

    public String cleanAndValidate(String raw, String label) {
        String sequence = raw == null ? "" : raw.toUpperCase(Locale.ROOT).replaceAll("\\s+", "");
        if (sequence.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " sequence cannot be empty.");
        if (sequence.length() > 5000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maximum sequence length is 5000 bases.");
        if (!sequence.matches("[ATGC]+")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " sequence may contain only A, T, G and C.");
        return sequence;
    }

    public AnalysisData analyze(String ref, String sample) {
        Map<String,Integer> counts = new LinkedHashMap<>();
        for (String base : List.of("A","T","G","C")) counts.put(base, 0);
        for (char c : sample.toCharArray()) counts.put(String.valueOf(c), counts.get(String.valueOf(c)) + 1);
        int length = sample.length();
        double gc = round1((counts.get("G") + counts.get("C")) * 100.0 / length);
        double at = round1((counts.get("A") + counts.get("T")) * 100.0 / length);
        Map<String,Double> percentages = new LinkedHashMap<>();
        for (String base : counts.keySet()) percentages.put(base, round1(counts.get(base) * 100.0 / length));
        StringBuilder complement = new StringBuilder();
        for (char c : ref.toCharArray()) complement.append(switch(c) { case 'A' -> 'T'; case 'T' -> 'A'; case 'G' -> 'C'; default -> 'G'; });
        List<AnalysisResponse.CodonPosition> starts = new ArrayList<>(), stops = new ArrayList<>();
        for (int i=0; i<=sample.length()-3; i++) {
            String codon=sample.substring(i,i+3);
            if (codon.equals("ATG")) starts.add(new AnalysisResponse.CodonPosition(codon,i+1));
            if (Set.of("TAA","TAG","TGA").contains(codon)) stops.add(new AnalysisResponse.CodonPosition(codon,i+1));
        }
        List<MutationData> rawMutations = detect(ref, sample);
        List<AnalysisResponse.MutationView> mutations = rawMutations.stream().map(m -> new AnalysisResponse.MutationView(m.index(),m.position(),m.type(),m.refBase(),m.sampleBase(),m.notation())).toList();
        String mrna = sample.replace('T','U');
        int start = mrna.indexOf("AUG"); boolean hasStart = start >= 0; int from = hasStart ? start : 0;
        List<String> amino = new ArrayList<>();
        for (int i=from; i<=mrna.length()-3; i+=3) {
            String aa = CODONS.getOrDefault(mrna.substring(i,i+3), "Xaa"); amino.add(aa); if (aa.equals("STOP")) break;
        }
        int proteinLength = (int) amino.stream().filter(a -> !a.equals("STOP")).count();
        return new AnalysisData(length,gc,at,counts,percentages,complement.toString(),starts,stops,mutations,mrna,amino,proteinLength,hasStart);
    }

    public AnalysisRecord createRecord(AnalysisRequest request, AnalysisRepository repository) {
        String ref=cleanAndValidate(request.referenceSequence(),"Reference");
        String sample=cleanAndValidate(request.sampleSequence(),"Sample");
        AnalysisData data=analyze(ref,sample);
        String name=request.analysisName()==null || request.analysisName().isBlank() ? "Untitled DNA Analysis" : request.analysisName().trim();
        if (name.length()>200) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Analysis name must be 200 characters or fewer.");
        AnalysisRecord record=new AnalysisRecord(name,ref,sample,Instant.now(),sample.length(),data.gcPercent());
        List<MutationRecord> saved=new ArrayList<>();
        for (MutationData m : detect(ref,sample)) saved.add(new MutationRecord(m.index(),m.position(),m.type(),m.refBase(),m.sampleBase(),m.notation()));
        record.setMutations(saved);
        return repository.save(record);
    }

    public AnalysisData analyzeRecord(AnalysisRecord record) { return analyze(record.getReferenceSequence(),record.getSampleSequence()); }

    private List<MutationData> detect(String ref, String sample) {
        List<MutationData> out=new ArrayList<>(); if (ref.equals(sample)) return out;
        int n=ref.length(), m=sample.length();
        if ((long)n*m > 1_500_000L) {
            for(int i=0;i<Math.min(n,m);i++) if(ref.charAt(i)!=sample.charAt(i)) out.add(new MutationData(out.size()+1,i+1,"Substitution",String.valueOf(ref.charAt(i)),String.valueOf(sample.charAt(i)),"c."+(i+1)+ref.charAt(i)+">"+sample.charAt(i),i));
            return out;
        }
        int[][] dp=new int[n+1][m+1]; final int gap=-2;
        for(int i=0;i<=n;i++) dp[i][0]=i*gap; for(int j=0;j<=m;j++) dp[0][j]=j*gap;
        for(int i=1;i<=n;i++) for(int j=1;j<=m;j++) {
            int diag=dp[i-1][j-1]+(ref.charAt(i-1)==sample.charAt(j-1)?2:-1);
            dp[i][j]=Math.max(diag,Math.max(dp[i-1][j]+gap,dp[i][j-1]+gap));
        }
        List<MutationData> reverse=new ArrayList<>(); int i=n,j=m;
        while(i>0||j>0) {
            if(i>0&&j>0) { int score=ref.charAt(i-1)==sample.charAt(j-1)?2:-1;
                if(dp[i][j]==dp[i-1][j-1]+score) { if(ref.charAt(i-1)!=sample.charAt(j-1)) reverse.add(new MutationData(0,i,"Substitution",String.valueOf(ref.charAt(i-1)),String.valueOf(sample.charAt(j-1)),"c."+i+ref.charAt(i-1)+">"+sample.charAt(j-1),j-1)); i--;j--;continue; }
            }
            if(i>0&&dp[i][j]==dp[i-1][j]+gap) { reverse.add(new MutationData(0,i,"Deletion",String.valueOf(ref.charAt(i-1)),"-","c."+i+"del"+ref.charAt(i-1),-1)); i--; }
            else { reverse.add(new MutationData(0,i+1,"Insertion","-",String.valueOf(sample.charAt(j-1)),"c."+i+"_"+(i+1)+"ins"+sample.charAt(j-1),j-1)); j--; }
        }
        Collections.reverse(reverse); for(MutationData v:reverse) out.add(new MutationData(out.size()+1,v.position(),v.type(),v.refBase(),v.sampleBase(),v.notation(),v.sampleIndex()));
        return out;
    }
    private static double round1(double n) { return Math.round(n*10.0)/10.0; }
    private static Map<String,String> buildCodons() {
        Map<String,String> m=new HashMap<>();
        String[] rows={"UUU Phe","UUC Phe","UUA Leu","UUG Leu","CUU Leu","CUC Leu","CUA Leu","CUG Leu","AUU Ile","AUC Ile","AUA Ile","AUG Met","GUU Val","GUC Val","GUA Val","GUG Val","UCU Ser","UCC Ser","UCA Ser","UCG Ser","CCU Pro","CCC Pro","CCA Pro","CCG Pro","ACU Thr","ACC Thr","ACA Thr","ACG Thr","GCU Ala","GCC Ala","GCA Ala","GCG Ala","UAU Tyr","UAC Tyr","UAA STOP","UAG STOP","CAU His","CAC His","CAA Gln","CAG Gln","AAU Asn","AAC Asn","AAA Lys","AAG Lys","GAU Asp","GAC Asp","GAA Glu","GAG Glu","UGU Cys","UGC Cys","UGA STOP","UGG Trp","CGU Arg","CGC Arg","CGA Arg","CGG Arg","AGU Ser","AGC Ser","AGA Arg","AGG Arg","GGU Gly","GGC Gly","GGA Gly","GGG Gly"};
        for(String row:rows){String[] p=row.split(" ");m.put(p[0],p[1]);} return m;
    }
}
