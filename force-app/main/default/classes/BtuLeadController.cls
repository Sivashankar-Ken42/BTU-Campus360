public with sharing class BtuLeadController {
    @AuraEnabled(cacheable=true)
    public static List<Lead> getRecentLeads(Integer rowLimit) {
        Integer safeLimit = (rowLimit == null || rowLimit <= 0 || rowLimit > 2000) ? 2000 : rowLimit;
        Map<String, Schema.SObjectField> fieldMap = Schema.SObjectType.Lead.fields.getMap();
        List<String> candidates = new List<String>{
            'Id', 'Name', 'Company', 'Status', 'LeadSource', 'State', 'Email', 'Phone',
            'IsConverted', 'ConvertedAccountId', 'CreatedDate'
        };
        List<String> optionalCustomFields = new List<String>{
            'Religion__c', 'Gender__c', 'Indian_State__c', 'Nationality_Type__c',
            'Campus__c', 'Program_Track__c', 'Payment_Status__c', 'Payment_Amount__c'
        };
        for (String f : optionalCustomFields) {
            if (fieldMap.containsKey(f.toLowerCase())) {
                Schema.DescribeFieldResult dfr = fieldMap.get(f.toLowerCase()).getDescribe();
                if (dfr.isAccessible()) {
                    candidates.add(f);
                }
            }
        }
        String soql = 'SELECT ' + String.join(candidates, ', ') + ' FROM Lead WITH USER_MODE ORDER BY CreatedDate DESC LIMIT :safeLimit';
        try {
            return Database.query(soql);
        } catch (Exception e) {
            return [
                SELECT Id, Name, Company, Status, LeadSource, State, Email, Phone, IsConverted, ConvertedAccountId, CreatedDate
                FROM Lead
                WITH USER_MODE
                ORDER BY CreatedDate DESC
                LIMIT :safeLimit
            ];
        }
    }
}