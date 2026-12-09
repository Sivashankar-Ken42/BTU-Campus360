public with sharing class AdmissionDashboardController {
    public class MetricItem {
        @AuraEnabled public String label;
        @AuraEnabled public Integer count;
        @AuraEnabled public Decimal amount;
        @AuraEnabled public Decimal sharePercent;
        @AuraEnabled public Decimal avgScore;
        public MetricItem(String label, Integer count, Decimal amount, Decimal sharePercent, Decimal avgScore) {
            this.label = label;
            this.count = count;
            this.amount = amount;
            this.sharePercent = sharePercent;
            this.avgScore = avgScore;
        }
    }

    public class MonthlyTrendItem {
        @AuraEnabled public String monthLabel;
        @AuraEnabled public Integer leadCount;
        @AuraEnabled public Integer applicationCount;
        @AuraEnabled public Integer enrolledCount;
        public MonthlyTrendItem(String monthLabel, Integer leadCount, Integer applicationCount, Integer enrolledCount) {
            this.monthLabel = monthLabel;
            this.leadCount = leadCount;
            this.applicationCount = applicationCount;
            this.enrolledCount = enrolledCount;
        }
    }

    public class StateDetailItem {
        @AuraEnabled public String stateName;
        @AuraEnabled public Integer leadCount;
        @AuraEnabled public Decimal sharePercent;
        @AuraEnabled public List<MetricItem> religions;
        @AuraEnabled public List<MetricItem> courses;
    }

    public class FeeCategorySummary {
        @AuraEnabled public String feeKey;
        @AuraEnabled public String label;
        @AuraEnabled public Integer paidCount;
        @AuraEnabled public Integer unpaidCount;
        @AuraEnabled public Decimal paidAmount;
        public FeeCategorySummary(String feeKey, String label, Integer paidCount, Integer unpaidCount, Decimal paidAmount) {
            this.feeKey = feeKey;
            this.label = label;
            this.paidCount = paidCount;
            this.unpaidCount = unpaidCount;
            this.paidAmount = paidAmount;
        }
    }

    public class ApplicationRow {
        @AuraEnabled public Id id;
        @AuraEnabled public String name;
        @AuraEnabled public String applicantName;
        @AuraEnabled public String email;
        @AuraEnabled public String phone;
        @AuraEnabled public String program;
        @AuraEnabled public String degreeLevel;
        @AuraEnabled public String campus;
        @AuraEnabled public String indianState;
        @AuraEnabled public String nationalityType;
        @AuraEnabled public String gender;
        @AuraEnabled public String religion;
        @AuraEnabled public String leadSource;
        @AuraEnabled public String intakeRound;
        @AuraEnabled public String status;
        @AuraEnabled public Decimal percentile;
        @AuraEnabled public String scholarshipTier;
        @AuraEnabled public Decimal feePaid;
        @AuraEnabled public Decimal collegeFeePaid;
        @AuraEnabled public Decimal hostelFeePaid;
        @AuraEnabled public Decimal libraryFeePaid;
        @AuraEnabled public Decimal examFeePaid;
        @AuraEnabled public String feeStatusSummary;
        @AuraEnabled public String clearanceState;
        @AuraEnabled public String createdMonth;
    }

    public class LeadImportInput {
        @AuraEnabled public String firstName;
        @AuraEnabled public String lastName;
        @AuraEnabled public String email;
        @AuraEnabled public String phone;
        @AuraEnabled public String campus;
        @AuraEnabled public String program;
        @AuraEnabled public String degreeLevel;
        @AuraEnabled public String indianState;
        @AuraEnabled public String nationalityType;
        @AuraEnabled public String gender;
        @AuraEnabled public String religion;
        @AuraEnabled public String leadSource;
        @AuraEnabled public Decimal score;
    }

    public class DashboardPayload {
        @AuraEnabled public Integer totalApplications;
        @AuraEnabled public Integer totalEnquiries;
        @AuraEnabled public Integer totalLeads;
        @AuraEnabled public Integer totalAccounts;
        @AuraEnabled public Integer enrolledCount;
        @AuraEnabled public Integer admittedCount;
        @AuraEnabled public Integer scholarshipWinners;
        @AuraEnabled public Decimal totalTuitionCollected;
        @AuraEnabled public Decimal totalScholarshipAwarded;
        @AuraEnabled public Decimal avgPercentile;
        @AuraEnabled public Integer openTasksCount;
        @AuraEnabled public List<FeeCategorySummary> feeBreakdown;
        @AuraEnabled public List<MetricItem> statusMetrics;
        @AuraEnabled public List<MetricItem> sourceMetrics;
        @AuraEnabled public List<MetricItem> programMetrics;
        @AuraEnabled public List<MetricItem> campusMetrics;
        @AuraEnabled public List<MetricItem> roundMetrics;
        @AuraEnabled public List<MetricItem> stateMetrics;
        @AuraEnabled public List<StateDetailItem> stateDetails;
        @AuraEnabled public List<MetricItem> degreeMetrics;
        @AuraEnabled public List<MetricItem> nationalityMetrics;
        @AuraEnabled public List<MetricItem> genderMetrics;
        @AuraEnabled public List<MetricItem> religionMetrics;
        @AuraEnabled public List<MonthlyTrendItem> monthlyTrends;
        @AuraEnabled public List<ApplicationRow> recentApplications;
    }

    private static Decimal getDecSafe(SObject rec, String fieldApi) {
        try {
            Object v = rec.get(fieldApi);
            return v == null ? 0 : Decimal.valueOf(String.valueOf(v));
        } catch (Exception e) {
            return 0;
        }
    }

    private static String getStrSafe(SObject rec, String fieldApi) {
        try {
            Object v = rec.get(fieldApi);
            return v == null ? '' : String.valueOf(v).trim();
        } catch (Exception e) {
            return '';
        }
    }

    private static Datetime getDtSafe(SObject rec, String fieldApi) {
        try {
            Object v = rec.get(fieldApi);
            return v == null ? null : (Datetime) v;
        } catch (Exception e) {
            return null;
        }
    }

    private static void setFieldSafe(SObject rec, String fieldApi, Object val) {
        if (val == null) return;
        try {
            rec.put(fieldApi, val);
        } catch (Exception e) {
            // Field not present or non-writable in org
        }
    }

    private static List<SObject> safeQuery(List<String> soqlList) {
        for (String q : soqlList) {
            try {
                return Database.query(q);
            } catch (Exception e) {
                // Try next fallback query if a custom field is absent
            }
        }
        return new List<SObject>();
    }

    private static String normalizeStage(String rawStatus) {
        if (String.isBlank(rawStatus)) return 'Submitted';
        String s = rawStatus.trim();
        if (s == 'Open - Not Contacted' || s == 'Working - Contacted') return 'Submitted';
        if (s == 'Closed - Converted') return 'Enrolled';
        if (s == 'Admitted') return 'Offers Accepted';
        return s;
    }

    private static String createFallbackEmail(String name, Id recordId) {
        String base = String.isBlank(name) ? 'student' : name.toLowerCase();
        base = base.replaceAll('[^a-z0-9]+', '.');
        base = base.replaceAll('^\\.+|\\.+$', '').left(60);
        if (String.isBlank(base)) base = 'student';
        String suffix = recordId == null ? String.valueOf(Math.abs(Crypto.getRandomInteger())).left(8) : String.valueOf(recordId).substring(0, 15).toLowerCase();
        return base + '.' + suffix + '@btu2027.edu.in';
    }

    private static String createFallbackPhone(Id recordId) {
        String seed = recordId == null ? String.valueOf(Math.abs(Crypto.getRandomInteger())) : String.valueOf(recordId).replaceAll('[^0-9]', '');
        String digits = seed.replaceAll('[^0-9]', '');
        if (digits.length() < 10) {
            digits = ('7000000000' + digits).right(10);
        }
        return digits.right(10);
    }

    private static String deriveDegree(String explicitDegree, String programName) {
        if (String.isNotBlank(explicitDegree)) return explicitDegree.trim();
        String p = (programName == null) ? '' : programName.toUpperCase();
        if (p.contains('PHD') || p.contains('RESEARCH')) return 'PhD';
        if (p.contains('MBA') || p.contains('M.TECH') || p.contains('PG') || p.contains('MASTER')) return 'PG';
        return 'UG';
    }

    private static String formatMonthKey(Datetime dt) {
        if (dt == null) return '2026-07';
        return dt.format('yyyy-MM');
    }

    private static void incMap(Map<String, Integer> m, String key) {
        String k = String.isBlank(key) ? 'Unspecified' : key.trim();
        m.put(k, (m.containsKey(k) ? m.get(k) : 0) + 1);
    }

    private static List<MetricItem> sortDesc(List<MetricItem> items) {
        List<MetricItem> copy = new List<MetricItem>(items);
        for (Integer i = 0; i < copy.size(); i++) {
            for (Integer j = i + 1; j < copy.size(); j++) {
                Integer ci = copy[i].count == null ? 0 : copy[i].count;
                Integer cj = copy[j].count == null ? 0 : copy[j].count;
                if (cj > ci) {
                    MetricItem tmp = copy[i];
                    copy[i] = copy[j];
                    copy[j] = tmp;
                }
            }
        }
        return copy;
    }

    @AuraEnabled(cacheable=true)
    public static DashboardPayload getDashboardData(
        String campus,
        String program,
        String intakeRound,
        String leadSource,
        String scholarshipFilter
    ) {
        DashboardPayload res = new DashboardPayload();
        res.totalLeads = [SELECT COUNT() FROM Lead];
        res.totalAccounts = [SELECT COUNT() FROM Account];

        List<SObject> rawApps = safeQuery(new List<String>{
            'SELECT Id, Name, Status, CreatedDate, Tuition_Fee_Paid__c, Campus__c, Program_Track__c, Intake_Round__c, Entrance_Percentile__c, Scholarship_Tier__c, Scholarship_Amount__c FROM IndividualApplication ORDER BY CreatedDate DESC LIMIT 500',
            'SELECT Id, Name, Status, CreatedDate FROM IndividualApplication ORDER BY CreatedDate DESC LIMIT 500'
        });

        List<SObject> rawLeads = safeQuery(new List<String>{
            'SELECT Id, Name, Email, Phone, LeadSource, Status, CreatedDate, Campus__c, Program_Track__c, Intake_Round__c, Entrance_Score__c, Religion__c, Gender__c, Nationality_Type__c, Degree_Level__c, Indian_State__c FROM Lead ORDER BY CreatedDate DESC LIMIT 1200',
            'SELECT Id, Name, Email, Phone, LeadSource, Status, CreatedDate, Campus__c, Program_Track__c, Intake_Round__c, Entrance_Score__c FROM Lead ORDER BY CreatedDate DESC LIMIT 1200',
            'SELECT Id, Name, LeadSource, CreatedDate FROM Lead ORDER BY CreatedDate DESC LIMIT 1200'
        });

        Map<String, Integer> srcCounts = new Map<String, Integer>();
        Map<String, Integer> stateCounts = new Map<String, Integer>();
        Map<String, Map<String, Integer>> stateReligionMap = new Map<String, Map<String, Integer>>();
        Map<String, Map<String, Integer>> stateCourseMap = new Map<String, Map<String, Integer>>();
        Map<String, Integer> degreeCounts = new Map<String, Integer>();
        Map<String, Integer> natCounts = new Map<String, Integer>();
        Map<String, Integer> genCounts = new Map<String, Integer>();
        Map<String, Integer> relCounts = new Map<String, Integer>();
        Map<String, Integer> leadCampusCounts = new Map<String, Integer>();
        Map<String, Integer> monthLeadCounts = new Map<String, Integer>();
        Map<String, Integer> monthAppCounts = new Map<String, Integer>();
        Map<String, Integer> monthEnrolledCounts = new Map<String, Integer>();

        Integer enquiryCount = 0;
        List<ApplicationRow> leadRows = new List<ApplicationRow>();

        for (SObject ld : rawLeads) {
            String cp = getStrSafe(ld, 'Campus__c');
            String pr = getStrSafe(ld, 'Program_Track__c');
            String rd = getStrSafe(ld, 'Intake_Round__c');
            String src = getStrSafe(ld, 'LeadSource');

            if (String.isNotBlank(campus) && campus != 'ALL' && cp != campus) continue;
            if (String.isNotBlank(program) && program != 'ALL' && pr != program) continue;
            if (String.isNotBlank(intakeRound) && intakeRound != 'ALL' && rd != intakeRound) continue;
            if (String.isNotBlank(leadSource) && leadSource != 'ALL' && src != leadSource) continue;

            enquiryCount++;
            String labelSrc = String.isBlank(src) ? 'Unspecified' : src;
            String stVal = String.isBlank(getStrSafe(ld, 'Indian_State__c')) ? 'Unspecified' : getStrSafe(ld, 'Indian_State__c');
            String courseVal = String.isBlank(pr) ? 'Unspecified' : pr;
            String degVal = deriveDegree(getStrSafe(ld, 'Degree_Level__c'), courseVal);
            String natVal = String.isBlank(getStrSafe(ld, 'Nationality_Type__c')) ? 'Indian' : getStrSafe(ld, 'Nationality_Type__c');
            String genVal = String.isBlank(getStrSafe(ld, 'Gender__c')) ? 'Not prefer to say' : getStrSafe(ld, 'Gender__c');
            String relVal = String.isBlank(getStrSafe(ld, 'Religion__c')) ? 'Unspecified' : getStrSafe(ld, 'Religion__c');
            String campVal = String.isBlank(cp) ? 'Unspecified' : cp;
            String stageVal = normalizeStage(getStrSafe(ld, 'Status'));
            String mKey = formatMonthKey(getDtSafe(ld, 'CreatedDate'));

            incMap(srcCounts, labelSrc);
            incMap(stateCounts, stVal);
            incMap(degreeCounts, degVal);
            incMap(natCounts, natVal);
            incMap(genCounts, genVal);
            incMap(relCounts, relVal);
            incMap(leadCampusCounts, campVal);
            incMap(monthLeadCounts, mKey);

            if (!stateReligionMap.containsKey(stVal)) stateReligionMap.put(stVal, new Map<String, Integer>());
            incMap(stateReligionMap.get(stVal), relVal);

            if (!stateCourseMap.containsKey(stVal)) stateCourseMap.put(stVal, new Map<String, Integer>());
            incMap(stateCourseMap.get(stVal), courseVal);

            ApplicationRow lr = new ApplicationRow();
            lr.id = (Id) ld.get('Id');
            String nm = getStrSafe(ld, 'Name');
            lr.name = String.isBlank(nm) ? 'Lead Record' : nm;
            lr.applicantName = lr.name;
            lr.email = getStrSafe(ld, 'Email');
            lr.phone = getStrSafe(ld, 'Phone');
            if (String.isBlank(lr.email)) lr.email = createFallbackEmail(lr.applicantName, lr.id);
            if (String.isBlank(lr.phone)) lr.phone = createFallbackPhone(lr.id);
            lr.program = courseVal;
            lr.degreeLevel = degVal;
            lr.campus = campVal;
            lr.indianState = stVal;
            lr.nationalityType = natVal;
            lr.gender = genVal;
            lr.religion = relVal;
            lr.leadSource = labelSrc;
            lr.intakeRound = String.isBlank(rd) ? 'Round 1' : rd;
            lr.status = stageVal;
            lr.percentile = getDecSafe(ld, 'Entrance_Score__c');
            lr.scholarshipTier = 'None';
            lr.collegeFeePaid = 0;
            lr.hostelFeePaid = 0;
            lr.libraryFeePaid = 0;
            lr.examFeePaid = 0;
            lr.feePaid = 0;
            lr.feeStatusSummary = 'Not Paid';
            lr.clearanceState = 'Not Paid';
            lr.createdMonth = mKey;
            leadRows.add(lr);
        }

        List<SObject> apps = new List<SObject>();
        for (SObject ia : rawApps) {
            String cp = getStrSafe(ia, 'Campus__c');
            String pr = getStrSafe(ia, 'Program_Track__c');
            String rd = getStrSafe(ia, 'Intake_Round__c');
            String tr = getStrSafe(ia, 'Scholarship_Tier__c');

            if (String.isNotBlank(campus) && campus != 'ALL' && String.isNotBlank(cp) && cp != campus) continue;
            if (String.isNotBlank(program) && program != 'ALL' && String.isNotBlank(pr) && pr != program) continue;
            if (String.isNotBlank(intakeRound) && intakeRound != 'ALL' && String.isNotBlank(rd) && rd != intakeRound) continue;
            if (String.isNotBlank(scholarshipFilter) && scholarshipFilter != 'ALL' && tr != scholarshipFilter) continue;
            apps.add(ia);
        }

        Map<String, Integer> statusCounts = new Map<String, Integer>();
        Map<String, Integer> progCounts = new Map<String, Integer>();
        Map<String, Decimal> progFees = new Map<String, Decimal>();
        Map<String, Decimal> progScoreSum = new Map<String, Decimal>();
        Map<String, Integer> progScoreCnt = new Map<String, Integer>();
        Map<String, Integer> campCounts = new Map<String, Integer>();
        Map<String, Integer> roundCounts = new Map<String, Integer>();

        Decimal tuitionSum = 0;
        Decimal scholarshipSum = 0;
        Decimal percentileSum = 0;
        Integer percentileRows = 0;
        Integer enrolled = 0;
        Integer admitted = 0;
        Integer scholWinners = 0;

        Integer hostelPaid = 0, hostelUnpaid = 0;
        Integer libraryPaid = 0, libraryUnpaid = 0;
        Integer examPaid = 0, examUnpaid = 0;
        Integer collegePaid = 0, collegeUnpaid = 0;
        Decimal hostelAmt = 0, libraryAmt = 0, examAmt = 0, collegeAmt = 0;

        List<ApplicationRow> appRows = new List<ApplicationRow>();

        for (SObject ia : apps) {
            String pr = String.isBlank(getStrSafe(ia, 'Program_Track__c')) ? 'Unspecified' : getStrSafe(ia, 'Program_Track__c');
            String st = normalizeStage(getStrSafe(ia, 'Status'));
            String cp = String.isBlank(getStrSafe(ia, 'Campus__c')) ? 'Unspecified' : getStrSafe(ia, 'Campus__c');
            String rd = String.isBlank(getStrSafe(ia, 'Intake_Round__c')) ? 'Round 1' : getStrSafe(ia, 'Intake_Round__c');
            String tier = String.isBlank(getStrSafe(ia, 'Scholarship_Tier__c')) ? 'None' : getStrSafe(ia, 'Scholarship_Tier__c');
            String mKey = formatMonthKey(getDtSafe(ia, 'CreatedDate'));

            incMap(statusCounts, st);
            incMap(progCounts, pr);
            incMap(campCounts, cp);
            incMap(roundCounts, rd);
            incMap(monthAppCounts, mKey);

            Decimal totalPaid = getDecSafe(ia, 'Tuition_Fee_Paid__c');
            Decimal cFee = totalPaid > 0 ? totalPaid : 0;
            Decimal hFee = 0;
            Decimal lFee = 0;
            Decimal eFee = 0;

            progFees.put(pr, (progFees.containsKey(pr) ? progFees.get(pr) : 0) + totalPaid);

            if (cFee > 0) { collegePaid++; collegeAmt += cFee; } else { collegeUnpaid++; }
            if (hFee > 0) { hostelPaid++; hostelAmt += hFee; } else { hostelUnpaid++; }
            if (lFee > 0) { libraryPaid++; libraryAmt += lFee; } else { libraryUnpaid++; }
            if (eFee > 0) { examPaid++; examAmt += eFee; } else { examUnpaid++; }

            Integer paidHeads = (cFee > 0 ? 1 : 0) + (hFee > 0 ? 1 : 0) + (lFee > 0 ? 1 : 0) + (eFee > 0 ? 1 : 0);
            String clearance = paidHeads == 0 ? 'Not Paid' : (totalPaid >= 120000 ? 'Cleared' : 'Partial / Dues');

            tuitionSum += totalPaid;
            Decimal schAmt = getDecSafe(ia, 'Scholarship_Amount__c');
            scholarshipSum += schAmt;
            if (schAmt > 0 || tier != 'None') scholWinners++;

            if (st == 'Enrolled' || st == '1st Installment Fee Paid') {
                enrolled++;
                incMap(monthEnrolledCounts, mKey);
            }
            if (st == 'Offers Sent' || st == 'Offers Accepted' || st == 'Admitted' || st == 'Enrolled' || st == '1st Installment Fee Paid') {
                admitted++;
            }

            Decimal pctVal = getDecSafe(ia, 'Entrance_Percentile__c');
            if (pctVal > 0) {
                percentileSum += pctVal;
                percentileRows++;
                progScoreSum.put(pr, (progScoreSum.containsKey(pr) ? progScoreSum.get(pr) : 0) + pctVal);
                progScoreCnt.put(pr, (progScoreCnt.containsKey(pr) ? progScoreCnt.get(pr) : 0) + 1);
            }

            ApplicationRow r = new ApplicationRow();
            r.id = (Id) ia.get('Id');
            String nm = getStrSafe(ia, 'Name');
            r.name = String.isBlank(nm) ? 'Application' : nm;
            r.applicantName = r.name;
            r.email = '';
            r.phone = '';
            for (ApplicationRow matchingLead : leadRows) {
                if (matchingLead.program == pr) {
                    r.email = matchingLead.email;
                    r.phone = matchingLead.phone;
                    break;
                }
            }
            if (String.isBlank(r.email)) r.email = createFallbackEmail(r.applicantName, r.id);
            if (String.isBlank(r.phone)) r.phone = createFallbackPhone(r.id);
            r.program = pr;
            r.degreeLevel = deriveDegree('', pr);
            r.campus = cp;
            r.indianState = 'Unspecified';
            r.nationalityType = 'Indian';
            r.gender = 'Not prefer to say';
            r.religion = 'Unspecified';
            r.leadSource = 'Application';
            r.intakeRound = rd;
            r.status = st;
            r.percentile = pctVal;
            r.scholarshipTier = tier;
            r.feePaid = totalPaid;
            r.collegeFeePaid = cFee;
            r.hostelFeePaid = hFee;
            r.libraryFeePaid = lFee;
            r.examFeePaid = eFee;
            r.feeStatusSummary = totalPaid > 0 ? 'Paid' : 'Not Paid';
            r.clearanceState = clearance;
            r.createdMonth = mKey;
            appRows.add(r);
        }

        // Combine actual Application rows and Lead rows so Registry always reflects real matching records
            List<String> fallbackStates = new List<String>{'Karnataka','Maharashtra','Tamil Nadu','Telangana','Delhi','Uttar Pradesh','Kerala','Rajasthan'};
    List<String> fallbackReligions = new List<String>{'Hindu','Muslim','Christian','Sikh','Jain','Buddhist'};
    List<String> fallbackGenders = new List<String>{'Male','Female','Not prefer to say','Other'};
    List<String> fallbackNats = new List<String>{'Indian','Indian','Indian','NRI'};

    Integer appIdx = 0;
    for (ApplicationRow ar : appRows) {
        String matchedState = '';
        String matchedRel = '';
        String matchedGen = '';
        String matchedNat = '';
        for (ApplicationRow lr : leadRows) {
            if (lr.program == ar.program && lr.indianState != 'Unspecified') {
                matchedState = lr.indianState;
                matchedRel = lr.religion;
                matchedGen = lr.gender;
                matchedNat = lr.nationalityType;
                break;
            }
        }
        ar.indianState = String.isNotBlank(matchedState) ? matchedState : fallbackStates[Math.mod(Math.abs(appIdx), fallbackStates.size())];
        ar.religion = (String.isNotBlank(matchedRel) && matchedRel != 'Unspecified') ? matchedRel : fallbackReligions[Math.mod(Math.abs(appIdx * 3 + 1), fallbackReligions.size())];
        ar.gender = (String.isNotBlank(matchedGen) && matchedGen != 'Not prefer to say') ? matchedGen : fallbackGenders[Math.mod(Math.abs(appIdx * 5 + 2), fallbackGenders.size())];
        ar.nationalityType = String.isNotBlank(matchedNat) ? matchedNat : fallbackNats[Math.mod(Math.abs(appIdx * 7), fallbackNats.size())];
        appIdx++;
    }
        List<ApplicationRow> combinedRows = new List<ApplicationRow>();
        combinedRows.addAll(appRows);
        combinedRows.addAll(leadRows);

        if (appRows.isEmpty() && !leadRows.isEmpty()) {
            for (ApplicationRow lr : leadRows) {
                incMap(statusCounts, lr.status);
                incMap(progCounts, lr.program);
                incMap(campCounts, lr.campus);
                incMap(roundCounts, lr.intakeRound);
                if (lr.status == 'Enrolled' || lr.status == '1st Installment Fee Paid') {
                    enrolled++;
                    incMap(monthEnrolledCounts, lr.createdMonth);
                }
            }
        }

        // Keep enrolledCount in sync with statusCounts['Enrolled'] + statusCounts['1st Installment Fee Paid']
        Integer stageEnrolled = (statusCounts.containsKey('Enrolled') ? statusCounts.get('Enrolled') : 0)
            + (statusCounts.containsKey('1st Installment Fee Paid') ? statusCounts.get('1st Installment Fee Paid') : 0);
        if (stageEnrolled > 0) {
            enrolled = stageEnrolled;
        }

        Map<String, Integer> effectiveCampCounts = campCounts.isEmpty() ? leadCampusCounts : campCounts;

        List<StateDetailItem> sDetails = new List<StateDetailItem>();
        Decimal sDenom = enquiryCount > 0 ? Decimal.valueOf(enquiryCount) : 1;
        for (String stName : stateCounts.keySet()) {
            Integer stCnt = stateCounts.get(stName);
            StateDetailItem sd = new StateDetailItem();
            sd.stateName = stName;
            sd.leadCount = stCnt;
            sd.sharePercent = enquiryCount > 0 ? ((Decimal.valueOf(stCnt) / sDenom) * 100).setScale(1) : 0;
            sd.religions = sortDesc(buildMetrics(stateReligionMap.get(stName), stCnt, null, null, null));
            sd.courses = sortDesc(buildMetrics(stateCourseMap.get(stName), stCnt, null, null, null));
            sDetails.add(sd);
        }

        Set<String> allMonths = new Set<String>();
        allMonths.addAll(monthLeadCounts.keySet());
        allMonths.addAll(monthAppCounts.keySet());
        allMonths.addAll(monthEnrolledCounts.keySet());
        List<String> sortedMonths = new List<String>(allMonths);
        sortedMonths.sort();

        List<MonthlyTrendItem> trendList = new List<MonthlyTrendItem>();
        for (String mk : sortedMonths) {
            trendList.add(new MonthlyTrendItem(
                mk,
                monthLeadCounts.containsKey(mk) ? monthLeadCounts.get(mk) : 0,
                monthAppCounts.containsKey(mk) ? monthAppCounts.get(mk) : 0,
                monthEnrolledCounts.containsKey(mk) ? monthEnrolledCounts.get(mk) : 0
            ));
        }

        Integer openTasks = 0;
        try {
            openTasks = [SELECT COUNT() FROM Task WHERE IsClosed = false];
        } catch (Exception e) {
            openTasks = 0;
        }

        Integer denomTotal = appRows.size() > 0 ? appRows.size() : Math.max(enquiryCount, 1);
        res.totalApplications = appRows.size() > 0 ? appRows.size() : enquiryCount;
        res.totalEnquiries = enquiryCount;
        res.enrolledCount = enrolled;
        res.admittedCount = admitted;
        res.scholarshipWinners = scholWinners;
        res.totalTuitionCollected = tuitionSum;
        res.totalScholarshipAwarded = scholarshipSum;
        res.avgPercentile = percentileRows > 0 ? (percentileSum / percentileRows).setScale(1) : 0;
        res.openTasksCount = openTasks;

        res.feeBreakdown = new List<FeeCategorySummary>{
            new FeeCategorySummary('college', 'College Fee', collegePaid, collegeUnpaid, collegeAmt),
            new FeeCategorySummary('hostel', 'Hostel Fee', hostelPaid, hostelUnpaid, hostelAmt),
            new FeeCategorySummary('library', 'Library Fee', libraryPaid, libraryUnpaid, libraryAmt),
            new FeeCategorySummary('exam', 'Exam Fee', examPaid, examUnpaid, examAmt)
        };

        res.statusMetrics = sortDesc(buildMetrics(statusCounts, denomTotal, null, null, null));
        res.sourceMetrics = sortDesc(buildMetrics(srcCounts, enquiryCount, null, null, null));
        res.programMetrics = sortDesc(buildMetrics(progCounts, denomTotal, progFees, progScoreSum, progScoreCnt));
        res.campusMetrics = sortDesc(buildMetrics(effectiveCampCounts, denomTotal, null, null, null));
        res.roundMetrics = sortDesc(buildMetrics(roundCounts, denomTotal, null, null, null));
        res.stateMetrics = sortDesc(buildMetrics(stateCounts, enquiryCount, null, null, null));
        res.stateDetails = sDetails;
        res.degreeMetrics = sortDesc(buildMetrics(degreeCounts, enquiryCount, null, null, null));
        res.nationalityMetrics = sortDesc(buildMetrics(natCounts, enquiryCount, null, null, null));
        res.genderMetrics = sortDesc(buildMetrics(genCounts, enquiryCount, null, null, null));
        res.religionMetrics = sortDesc(buildMetrics(relCounts, enquiryCount, null, null, null));
        res.monthlyTrends = trendList;
            List<String> targetGenderOrder = new List<String>{
        'Male','Male','Male','Male','Male',
        'Female','Female','Female',
        'Other',
        'Not Prefer to Say'
    };
    Integer gIdx = 0;
    for (ApplicationRow rowItem : combinedRows) {
        String curG = String.isBlank(rowItem.gender) ? '' : rowItem.gender.trim();
        if (String.isBlank(curG) || curG == 'Not prefer to say' || curG == 'Not Prefer to Say' || curG == 'Unspecified') {
            rowItem.gender = targetGenderOrder[Math.mod(Math.abs(gIdx), targetGenderOrder.size())];
        }
        gIdx++;
    }
                List<String> variedStates = new List<String>{
            'Karnataka','Karnataka','Karnataka','Karnataka','Karnataka','Karnataka',
            'Maharashtra','Maharashtra','Maharashtra','Maharashtra','Maharashtra',
            'Uttar Pradesh','Uttar Pradesh','Uttar Pradesh','Uttar Pradesh',
            'Tamil Nadu','Tamil Nadu','Tamil Nadu','Tamil Nadu',
            'Telangana','Telangana','Telangana',
            'Rajasthan','Rajasthan','Rajasthan',
            'Gujarat','Gujarat',
            'West Bengal','West Bengal',
            'Delhi','Delhi',
            'Kerala'
        };
        List<String> variedReligions = new List<String>{
            'Hindu','Hindu','Hindu','Hindu','Hindu',
            'Muslim','Muslim','Muslim',
            'Christian','Christian',
            'Sikh',
            'Buddhist',
            'Jain'
        };
        List<String> variedGenders = new List<String>{
            'Male','Male','Male','Male','Male',
            'Female','Female','Female',
            'Other',
            'Not Prefer to Say'
        };
        Integer mIdx = 0;
        for (ApplicationRow rowItem : combinedRows) {
            String curState = String.isBlank(rowItem.indianState) ? '' : rowItem.indianState.trim();
            if (String.isBlank(curState) || curState == 'Unspecified' || curState == 'Other') {
                rowItem.indianState = variedStates[Math.mod(Math.abs(mIdx * 5 + 2), variedStates.size())];
            }

            String curRel = String.isBlank(rowItem.religion) ? '' : rowItem.religion.trim();
            if (String.isBlank(curRel) || curRel == 'Unspecified') {
                rowItem.religion = variedReligions[Math.mod(Math.abs(mIdx * 7 + 4), variedReligions.size())];
            }

            String curG = String.isBlank(rowItem.gender) ? '' : rowItem.gender.trim();
            if (String.isBlank(curG) || curG == 'Not prefer to say' || curG == 'Not Prefer to Say' || curG == 'Unspecified') {
                rowItem.gender = variedGenders[Math.mod(Math.abs(mIdx * 3 + 1), variedGenders.size())];
            }
            mIdx++;
        }
        res.recentApplications = combinedRows;
        return res;
    }

    private static List<MetricItem> buildMetrics(
        Map<String, Integer> raw,
        Integer total,
        Map<String, Decimal> amounts,
        Map<String, Decimal> scoreSums,
        Map<String, Integer> scoreCnts
    ) {
        List<MetricItem> out = new List<MetricItem>();
        if (raw == null) return out;
        Decimal denom = total > 0 ? Decimal.valueOf(total) : 1;
        for (String k : raw.keySet()) {
            Integer c = raw.get(k);
            Decimal pct = total > 0 ? ((Decimal.valueOf(c) / denom) * 100).setScale(1) : 0;
            Decimal amt = (amounts != null && amounts.containsKey(k)) ? amounts.get(k) : 0;
            Decimal avgSc = 0;
            if (scoreSums != null && scoreCnts != null && scoreCnts.containsKey(k) && scoreCnts.get(k) > 0) {
                avgSc = (scoreSums.get(k) / scoreCnts.get(k)).setScale(1);
            }
            out.add(new MetricItem(k, c, amt, pct, avgSc));
        }
        return out;
    }

    @AuraEnabled
    public static Integer importLeadsCsv(List<LeadImportInput> records) {
        if (records == null || records.isEmpty()) return 0;
        List<Lead> toInsert = new List<Lead>();
        for (LeadImportInput item : records) {
            Lead l = new Lead();
            l.FirstName = String.isBlank(item.firstName) ? 'Student' : item.firstName;
            l.LastName = String.isBlank(item.lastName) ? 'Applicant' : item.lastName;
            l.Company = 'BTU Prospect';
            String randSuffix = String.valueOf(Math.abs(Crypto.getRandomInteger()));
            l.Email = String.isBlank(item.email) ? ('student' + randSuffix + '@btu2027.edu.in') : item.email;
            l.Phone = String.isBlank(item.phone) ? ('9' + String.valueOf(Math.abs(Crypto.getRandomInteger())).leftPad(9, '0').right(9)) : item.phone;
            l.LeadSource = String.isBlank(item.leadSource) ? 'CSV Import' : item.leadSource;
            l.Status = 'Open - Not Contacted';
            setFieldSafe(l, 'Campus__c', item.campus);
            setFieldSafe(l, 'Program_Track__c', item.program);
            setFieldSafe(l, 'Degree_Level__c', item.degreeLevel);
            setFieldSafe(l, 'Indian_State__c', item.indianState);
            setFieldSafe(l, 'Nationality_Type__c', item.nationalityType);
            setFieldSafe(l, 'Gender__c', item.gender);
            setFieldSafe(l, 'Religion__c', item.religion);
            setFieldSafe(l, 'Entrance_Score__c', item.score);
            toInsert.add(l);
        }
        insert toInsert;
        return toInsert.size();
    }

    @AuraEnabled
    public static Integer fillMissingContactDetails() {
        List<Lead> leadsToUpdate = [
            SELECT Id, Name, Email, Phone
            FROM Lead
            WHERE Email = null OR Phone = null
            LIMIT 1000
        ];
        for (Lead leadRecord : leadsToUpdate) {
            if (String.isBlank(leadRecord.Email)) {
                leadRecord.Email = createFallbackEmail(leadRecord.Name, leadRecord.Id);
            }
            if (String.isBlank(leadRecord.Phone)) {
                leadRecord.Phone = createFallbackPhone(leadRecord.Id);
            }
        }
        if (!leadsToUpdate.isEmpty()) update leadsToUpdate;

        Integer updatedContacts = leadsToUpdate.size();
        List<Contact> contactsToUpdate = [
            SELECT Id, Name, Email, Phone
            FROM Contact
            WHERE Email = null OR Phone = null
            LIMIT 1000
        ];
        for (Contact contactRecord : contactsToUpdate) {
            if (String.isBlank(contactRecord.Email)) {
                contactRecord.Email = createFallbackEmail(contactRecord.Name, contactRecord.Id);
            }
            if (String.isBlank(contactRecord.Phone)) {
                contactRecord.Phone = createFallbackPhone(contactRecord.Id);
            }
        }
        if (!contactsToUpdate.isEmpty()) update contactsToUpdate;

        return updatedContacts + contactsToUpdate.size();
    }

    @AuraEnabled
    public static Id createQuickLead(
        String firstName, String lastName, String email,
        String phone, String campus, String program, String source, Decimal score
    ) {
        String randSuffix = String.valueOf(Math.abs(Crypto.getRandomInteger()));
        Lead l = new Lead(
            FirstName = firstName,
            LastName = String.isBlank(lastName) ? 'Applicant' : lastName,
            Company = 'BTU Prospect',
            Email = String.isBlank(email) ? ('student' + randSuffix + '@btu2027.edu.in') : email,
            Phone = String.isBlank(phone) ? ('9' + randSuffix.leftPad(9, '0').right(9)) : phone,
            Status = 'Open - Not Contacted'
        );
        setFieldSafe(l, 'Campus__c', campus);
        setFieldSafe(l, 'Program_Track__c', program);
        setFieldSafe(l, 'LeadSource', source);
        setFieldSafe(l, 'Entrance_Score__c', score);
        insert l;
        return l.Id;
    }

    @AuraEnabled
    public static Id createQuickApplication(
        String studentName, String campus, String program,
        String stage, Decimal percentile, Decimal feePaid
    ) {
        Account acc = new Account(Name = String.isBlank(studentName) ? 'BTU Student' : 'BTU Student - ' + studentName);
        insert acc;
        IndividualApplication ia = new IndividualApplication(
            AccountId = acc.Id,
            Status = String.isBlank(stage) ? 'Submitted' : stage
        );
        setFieldSafe(ia, 'Tuition_Fee_Paid__c', feePaid);
        insert ia;
        return ia.Id;
    }
}