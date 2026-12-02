// Runs every time a Lead is updated.
// It hands the work to LeadPaymentHandler so the trigger stays small.
trigger LeadTrigger on Lead (before update, after update) {
    if (Trigger.isBefore) {
        LeadPaymentHandler.prepareForConversion(Trigger.new, Trigger.oldMap);
    }
    if (Trigger.isAfter) {
        LeadPaymentHandler.convertPaidLeads(Trigger.new, Trigger.oldMap);
    }
}
