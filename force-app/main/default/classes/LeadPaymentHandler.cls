// Auto-converts a Lead into a Person Account when its application fee is paid.
public with sharing class LeadPaymentHandler {

    public static final Decimal REQUIRED_FEE = 1000;
    public static final String PAID = 'Paid';

    // BEFORE UPDATE: get the Lead ready for conversion.
    // A Lead becomes a Person Account only when Company is blank,
    // so we clear Company the moment payment is confirmed.
    public static void prepareForConversion(List<Lead> newLeads, Map<Id, Lead> oldMap) {
        for (Lead ld : newLeads) {
            if (isNewlyPaid(ld, oldMap.get(ld.Id))) {
                ld.Company = null;
            }
        }
    }

    // AFTER UPDATE: collect the newly paid Leads and convert them
    // in a separate background job (Queueable).
    public static void convertPaidLeads(List<Lead> newLeads, Map<Id, Lead> oldMap) {
        Set<Id> leadIds = new Set<Id>();
        for (Lead ld : newLeads) {
            if (isNewlyPaid(ld, oldMap.get(ld.Id))) {
                leadIds.add(ld.Id);
            }
        }
        if (!leadIds.isEmpty()) {
            System.enqueueJob(new ConvertLeadsJob(leadIds));
        }
    }

    // True only when: the status just changed to Paid, the amount is at
    // least 1000, and the Lead is not converted yet.
    @TestVisible
    private static Boolean isNewlyPaid(Lead newLead, Lead oldLead) {
        return newLead.Payment_Status__c == PAID
            && oldLead.Payment_Status__c != PAID
            && newLead.Payment_Amount__c != null
            && newLead.Payment_Amount__c >= REQUIRED_FEE
            && !newLead.IsConverted;
    }

    // Background job that does the actual conversion.
    public class ConvertLeadsJob implements Queueable {
        private Set<Id> leadIds;

        public ConvertLeadsJob(Set<Id> leadIds) {
            this.leadIds = leadIds;
        }

        public void execute(QueueableContext context) {
            // The status a Lead gets after conversion (e.g. "Qualified").
            String convertedStatus = [
                SELECT MasterLabel FROM LeadStatus
                WHERE IsConverted = true
                LIMIT 1
            ].MasterLabel;

            List<Database.LeadConvert> requests = new List<Database.LeadConvert>();
            for (Lead ld : [
                SELECT Id FROM Lead
                WHERE Id IN :leadIds AND IsConverted = false
            ]) {
                Database.LeadConvert lc = new Database.LeadConvert();
                lc.setLeadId(ld.Id);
                lc.setConvertedStatus(convertedStatus);
                lc.setDoNotCreateOpportunity(true);
                requests.add(lc);
            }

            // false = convert the rest even if one Lead fails
            List<Database.LeadConvertResult> results = Database.convertLead(requests, false);
            for (Database.LeadConvertResult res : results) {
                if (!res.isSuccess()) {
                    System.debug(LoggingLevel.ERROR,
                        'Lead ' + res.getLeadId() + ' not converted: ' + res.getErrors()[0].getMessage());
                }
            }
        }
    }
}
