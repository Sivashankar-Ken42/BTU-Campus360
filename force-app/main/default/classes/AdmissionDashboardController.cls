public with sharing class AdmissionDashboardController {
    public class MetricItem {
        @AuraEnabled public String label;
        @AuraEnabled public Integer count;
        @AuraEnabled public Decimal sharePercent;
        public MetricItem(String label, Integer count, Integer total) {
            this.label = String.isBlank(label) ? 'Unspecified' : label;
            this.count = count;
            this.sharePercent = (total > 0)
                ? ((Decimal.valueOf(count) / Decimal.valueOf(total)) * 100).setScale(1)
                : 0;
        }
    }

    public class AppRow {
        @AuraEnabled public Id id;
        @AuraEnabled public String name;
        @AuraEnabled public String applicantName;
        @AuraEnabled public String status;
        @AuraEnabled public String campus;
        @AuraEnabled public String program;
        @AuraEnabled public String roundName;
    }

    public class DashboardPayload {
        @AuraEnabled public Integer totalApplications = 0;
        @AuraEnabled public Integer totalEnquiries = 0;
        @AuraEnabled public Integer enrolledCount = 0;
        @AuraEnabled public Integer admittedCount = 0;
        @AuraEnabled public List<MetricItem> statusMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> sourceMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> programMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> leadStatusMetrics = new List<MetricItem>();
        @AuraEnabled public List<AppRow> recentApplications = new List<AppRow>();
    }

    @AuraEnabled(cacheable=true)
    public static DashboardPayload getDashboardData(
        String campus,
        String program,
        String intakeRound,
        String leadSource
    ) {
        DashboardPayload payload = new DashboardPayload();

        List<String> appFilters = new List<String>();
        if (String.isNotBlank(campus) && campus != 'ALL') {
            appFilters.add('Campus__c = :campus');
        }
        if (String.isNotBlank(program) && program != 'ALL') {
            appFilters.add('Program_Track__c = :program');
        }
        if (String.isNotBlank(intakeRound) && intakeRound != 'ALL') {
            appFilters.add('Intake_Round__c = :intakeRound');
        }
        String appWhere = appFilters.isEmpty() ? '' : ' WHERE ' + String.join(appFilters, ' AND ');

        // 1. Applications by Status
        Map<String, Integer> statusMap = new Map<String, Integer>();
        for (AggregateResult ar : Database.query('SELECT Status st, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Status')) {
            String st = (String) ar.get('st');
            Integer c = (Integer) ar.get('cnt');
            String cleanSt = String.isBlank(st) ? 'Unspecified' : st;
            statusMap.put(cleanSt, c);
            payload.totalApplications += c;
            if (cleanSt == 'Enrolled') payload.enrolledCount += c;
            if (cleanSt == 'Admitted' || cleanSt == 'Enrolled') payload.admittedCount += c;
        }
        for (String st : statusMap.keySet()) {
            payload.statusMetrics.add(new MetricItem(st, statusMap.get(st), payload.totalApplications));
        }

        // 2. Applications by Program Track
        for (AggregateResult ar : Database.query('SELECT Program_Track__c prog, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Program_Track__c')) {
            payload.programMetrics.add(new MetricItem((String) ar.get('prog'), (Integer) ar.get('cnt'), payload.totalApplications));
        }

        // 3. Recent Applications Table
        for (IndividualApplication ia : Database.query(
            'SELECT Id, Name, Account.Name, Status, Campus__c, Program_Track__c, Intake_Round__c FROM IndividualApplication' +
            appWhere + ' ORDER BY CreatedDate DESC LIMIT 15'
        )) {
            AppRow row = new AppRow();
            row.id = ia.Id;
            row.name = ia.Name;
            row.applicantName = ia.Account != null ? ia.Account.Name : 'N/A';
            row.status = String.isBlank(ia.Status) ? 'Unspecified' : ia.Status;
            row.campus = String.isBlank(ia.Campus__c) ? 'Main Campus' : ia.Campus__c;
            row.program = String.isBlank(ia.Program_Track__c) ? 'Unassigned' : ia.Program_Track__c;
            row.roundName = String.isBlank(ia.Intake_Round__c) ? 'Round 1' : ia.Intake_Round__c;
            payload.recentApplications.add(row);
        }

        // 4. Leads / Enquiries Filters
        List<String> leadFilters = new List<String>();
        if (String.isNotBlank(campus) && campus != 'ALL') {
            leadFilters.add('Campus__c = :campus');
        }
        if (String.isNotBlank(program) && program != 'ALL') {
            leadFilters.add('Program_Track__c = :program');
        }
        if (String.isNotBlank(intakeRound) && intakeRound != 'ALL') {
            leadFilters.add('Intake_Round__c = :intakeRound');
        }
        if (String.isNotBlank(leadSource) && leadSource != 'ALL') {
            leadFilters.add('LeadSource = :leadSource');
        }
        String leadWhere = leadFilters.isEmpty() ? '' : ' WHERE ' + String.join(leadFilters, ' AND ');

        Map<String, Integer> srcMap = new Map<String, Integer>();
        for (AggregateResult ar : Database.query('SELECT LeadSource src, COUNT(Id) cnt FROM Lead' + leadWhere + ' GROUP BY LeadSource')) {
            String s = String.isBlank((String) ar.get('src')) ? 'Unspecified' : (String) ar.get('src');
            Integer c = (Integer) ar.get('cnt');
            srcMap.put(s, c);
            payload.totalEnquiries += c;
        }
        for (String s : srcMap.keySet()) {
            payload.sourceMetrics.add(new MetricItem(s, srcMap.get(s), payload.totalEnquiries));
        }

        // 5. Leads by Lifecycle Stage (Status)
        for (AggregateResult ar : Database.query('SELECT Status st, COUNT(Id) cnt FROM Lead' + leadWhere + ' GROUP BY Status')) {
            payload.leadStatusMetrics.add(new MetricItem((String) ar.get('st'), (Integer) ar.get('cnt'), payload.totalEnquiries));
        }

        return payload;
    }
}
