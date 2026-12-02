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
        @AuraEnabled public Decimal percentile;
        @AuraEnabled public String scholarshipTier;
        @AuraEnabled public Decimal feePaid;
    }

    public class DashboardPayload {
        @AuraEnabled public Integer totalApplications = 0;
        @AuraEnabled public Integer totalEnquiries = 0;
        @AuraEnabled public Integer enrolledCount = 0;
        @AuraEnabled public Integer admittedCount = 0;
        @AuraEnabled public Integer scholarshipWinners = 0;
        @AuraEnabled public Decimal totalTuitionCollected = 0;
        @AuraEnabled public Decimal totalScholarshipAwarded = 0;
        @AuraEnabled public Decimal avgPercentile = 0;
        @AuraEnabled public Integer openTasksCount = 0;
        @AuraEnabled public List<MetricItem> statusMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> sourceMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> programMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> campusMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> roundMetrics = new List<MetricItem>();
        @AuraEnabled public List<MetricItem> scholarshipMetrics = new List<MetricItem>();
        @AuraEnabled public List<AppRow> recentApplications = new List<AppRow>();
    }

    @AuraEnabled(cacheable=true)
    public static DashboardPayload getDashboardData(
        String campus,
        String program,
        String intakeRound,
        String leadSource,
        String scholarshipFilter
    ) {
        DashboardPayload payload = new DashboardPayload();

        List<String> appFilters = new List<String>();
        if (String.isNotBlank(campus) && campus != 'ALL') appFilters.add('Campus__c = :campus');
        if (String.isNotBlank(program) && program != 'ALL') appFilters.add('Program_Track__c = :program');
        if (String.isNotBlank(intakeRound) && intakeRound != 'ALL') appFilters.add('Intake_Round__c = :intakeRound');
        if (String.isNotBlank(scholarshipFilter) && scholarshipFilter != 'ALL') {
            appFilters.add('Scholarship_Tier__c = :scholarshipFilter');
        }
        String appWhere = appFilters.isEmpty() ? '' : ' WHERE ' + String.join(appFilters, ' AND ');

        // 1. Applications by Status
        Map<String, Integer> statusMap = new Map<String, Integer>();
        for (AggregateResult ar : Database.query('SELECT Status st, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Status')) {
            String st = String.isBlank((String) ar.get('st')) ? 'Unspecified' : (String) ar.get('st');
            Integer c = (Integer) ar.get('cnt');
            statusMap.put(st, c);
            payload.totalApplications += c;
            if (st == 'Enrolled') payload.enrolledCount += c;
            if (st == 'Admitted' || st == 'Enrolled' || st == 'Application Decision' || st == 'Ready For Decision') {
                payload.admittedCount += c;
            }
        }
        for (String st : statusMap.keySet()) {
            payload.statusMetrics.add(new MetricItem(st, statusMap.get(st), payload.totalApplications));
        }

        // 2. Financial & Academic Aggregates
        for (AggregateResult ar : Database.query(
            'SELECT SUM(Tuition_Fee_Paid__c) fees, SUM(Scholarship_Amount__c) schol, AVG(Entrance_Percentile__c) avgPct FROM IndividualApplication' + appWhere
        )) {
            payload.totalTuitionCollected = ar.get('fees') != null ? ((Decimal) ar.get('fees')).setScale(0) : 0;
            payload.totalScholarshipAwarded = ar.get('schol') != null ? ((Decimal) ar.get('schol')).setScale(0) : 0;
            payload.avgPercentile = ar.get('avgPct') != null ? ((Decimal) ar.get('avgPct')).setScale(1) : 0;
        }

        // 3. Program, Campus, Round & Scholarship Distributions
        for (AggregateResult ar : Database.query('SELECT Program_Track__c p, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Program_Track__c')) {
            payload.programMetrics.add(new MetricItem((String) ar.get('p'), (Integer) ar.get('cnt'), payload.totalApplications));
        }
        for (AggregateResult ar : Database.query('SELECT Campus__c c, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Campus__c')) {
            payload.campusMetrics.add(new MetricItem((String) ar.get('c'), (Integer) ar.get('cnt'), payload.totalApplications));
        }
        for (AggregateResult ar : Database.query('SELECT Intake_Round__c r, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Intake_Round__c ORDER BY Intake_Round__c')) {
            payload.roundMetrics.add(new MetricItem((String) ar.get('r'), (Integer) ar.get('cnt'), payload.totalApplications));
        }
        for (AggregateResult ar : Database.query('SELECT Scholarship_Tier__c s, COUNT(Id) cnt FROM IndividualApplication' + appWhere + ' GROUP BY Scholarship_Tier__c')) {
            String tier = String.isBlank((String) ar.get('s')) ? 'None' : (String) ar.get('s');
            Integer cnt = (Integer) ar.get('cnt');
            if (tier != 'None') payload.scholarshipWinners += cnt;
            payload.scholarshipMetrics.add(new MetricItem(tier, cnt, payload.totalApplications));
        }

        // 4. Recent 25 Applications with Academic & Financial Columns
        for (IndividualApplication ia : Database.query(
            'SELECT Id, Name, Account.Name, Status, Campus__c, Program_Track__c, Intake_Round__c, Entrance_Percentile__c, Scholarship_Tier__c, Tuition_Fee_Paid__c FROM IndividualApplication' +
            appWhere + ' ORDER BY CreatedDate DESC LIMIT 25'
        )) {
            AppRow row = new AppRow();
            row.id = ia.Id;
            row.name = ia.Name;
            row.applicantName = ia.Account != null ? ia.Account.Name : 'N/A';
            row.status = String.isBlank(ia.Status) ? 'Unspecified' : ia.Status;
            row.campus = String.isBlank(ia.Campus__c) ? 'Main Campus' : ia.Campus__c;
            row.program = String.isBlank(ia.Program_Track__c) ? 'MBA 2027' : ia.Program_Track__c;
            row.roundName = String.isBlank(ia.Intake_Round__c) ? 'Round 1' : ia.Intake_Round__c;
            row.percentile = ia.Entrance_Percentile__c != null ? ia.Entrance_Percentile__c : 0;
            row.scholarshipTier = String.isBlank(ia.Scholarship_Tier__c) ? 'None' : ia.Scholarship_Tier__c;
            row.feePaid = ia.Tuition_Fee_Paid__c != null ? ia.Tuition_Fee_Paid__c : 0;
            payload.recentApplications.add(row);
        }

        // 5. Leads / Enquiries Channel Breakdown
        List<String> leadFilters = new List<String>();
        if (String.isNotBlank(campus) && campus != 'ALL') leadFilters.add('Campus__c = :campus');
        if (String.isNotBlank(program) && program != 'ALL') leadFilters.add('Program_Track__c = :program');
        if (String.isNotBlank(intakeRound) && intakeRound != 'ALL') leadFilters.add('Intake_Round__c = :intakeRound');
        if (String.isNotBlank(leadSource) && leadSource != 'ALL') leadFilters.add('LeadSource = :leadSource');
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

        payload.openTasksCount = [SELECT COUNT() FROM Task WHERE Subject LIKE 'BTU %' AND IsClosed = false];
        return payload;
    }

    @AuraEnabled
    public static Id createQuickLead(String firstName, String lastName, String email, String campus, String program, String source, Decimal score) {
        Database.DMLOptions dmlOpts = new Database.DMLOptions();
        dmlOpts.DuplicateRuleHeader.allowSave = true;
        Lead l = new Lead(
            FirstName = firstName,
            LastName = lastName,
            Company = 'BTU Direct Applicant',
            Email = email,
            LeadSource = String.isBlank(source) ? 'Web' : source,
            Campus__c = campus,
            Program_Track__c = program,
            Intake_Round__c = 'Round 1',
            Entrance_Score__c = score
        );
        l.setOptions(dmlOpts);
        insert l;
        return l.Id;
    }

    @AuraEnabled
    public static Id createQuickApplication(String studentName, String campus, String program, String stage, Decimal percentile, Decimal feePaid) {
        Database.DMLOptions dmlOpts = new Database.DMLOptions();
        dmlOpts.DuplicateRuleHeader.allowSave = true;
        Account acc = new Account(
            Name = 'BTU Student - ' + studentName,
            BillingCity = 'Bengaluru',
            BillingState = 'Karnataka',
            BillingCountry = 'India'
        );
        acc.setOptions(dmlOpts);
        insert acc;

        IndividualApplication app = new IndividualApplication(
            AccountId = acc.Id,
            Category = 'Education',
            Status = stage,
            Campus__c = campus,
            Program_Track__c = program,
            Intake_Round__c = 'Round 1',
            Entrance_Percentile__c = percentile,
            Tuition_Fee_Paid__c = feePaid,
            Application_Fee_Status__c = (feePaid != null && feePaid > 0) ? 'Paid' : 'Pending'
        );
        insert app;
        return app.Id;
    }
}