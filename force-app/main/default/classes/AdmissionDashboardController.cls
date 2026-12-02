public with sharing class AdmissionDashboardController {
    public class StatusMetric {
        @AuraEnabled public String statusLabel;
        @AuraEnabled public Integer count;
        @AuraEnabled public Decimal sharePercent;
    }

    public class SourceMetric {
        @AuraEnabled public String leadSource;
        @AuraEnabled public Integer count;
    }

    public class DashboardPayload {
        @AuraEnabled public Integer totalApplications;
        @AuraEnabled public Integer totalEnquiries;
        @AuraEnabled public List<StatusMetric> statusMetrics;
        @AuraEnabled public List<SourceMetric> sourceMetrics;
    }

    @AuraEnabled(cacheable=true)
    public static DashboardPayload getDashboardData() {
        DashboardPayload payload = new DashboardPayload();
        payload.statusMetrics = new List<StatusMetric>();
        payload.sourceMetrics = new List<SourceMetric>();

        Integer appTotal = 0;
        Map<String, Integer> rawStatusCounts = new Map<String, Integer>();

        for (AggregateResult row : [
            SELECT Status, COUNT(Id) total
            FROM IndividualApplication
            GROUP BY Status
        ]) {
            String rawStatus = (String) row.get('Status');
            String label = String.isBlank(rawStatus) ? 'Unspecified' : rawStatus;
            Integer cnt = (Integer) row.get('total');
            rawStatusCounts.put(label, (rawStatusCounts.containsKey(label) ? rawStatusCounts.get(label) : 0) + cnt);
            appTotal += cnt;
        }

        for (String key : rawStatusCounts.keySet()) {
            Integer cnt = rawStatusCounts.get(key);
            StatusMetric m = new StatusMetric();
            m.statusLabel = key;
            m.count = cnt;
            m.sharePercent = appTotal > 0 ? ((Decimal.valueOf(cnt) * 100) / Decimal.valueOf(appTotal)).setScale(1) : 0;
            payload.statusMetrics.add(m);
        }

        payload.totalApplications = appTotal;

        Integer leadTotal = 0;
        for (AggregateResult row : [
            SELECT LeadSource, COUNT(Id) total
            FROM Lead
            GROUP BY LeadSource
        ]) {
            String src = (String) row.get('LeadSource');
            Integer cnt = (Integer) row.get('total');
            SourceMetric s = new SourceMetric();
            s.leadSource = String.isBlank(src) ? 'Unspecified' : src;
            s.count = cnt;
            payload.sourceMetrics.add(s);
            leadTotal += cnt;
        }

        payload.totalEnquiries = leadTotal;
        return payload;
    }
}
