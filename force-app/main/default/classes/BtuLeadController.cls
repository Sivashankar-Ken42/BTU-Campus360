public with sharing class BtuLeadController {
    @AuraEnabled(cacheable=true)
    public static List<Lead> getRecentLeads(Integer rowLimit) {
        Integer safeLimit = (rowLimit == null || rowLimit <= 0 || rowLimit > 2000) ? 2000 : rowLimit;
        return [
            SELECT Id, Name, Company, Status, LeadSource, State, Email, Phone, CreatedDate
            FROM Lead
            WITH USER_MODE
            ORDER BY CreatedDate DESC
            LIMIT :safeLimit
        ];
    }
}