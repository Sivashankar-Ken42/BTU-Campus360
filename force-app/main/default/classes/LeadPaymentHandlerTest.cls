@isTest
private class LeadPaymentHandlerTest {

    private static Lead newLead(String lastName) {
        Lead ld = new Lead(
            FirstName = 'Test',
            LastName = lastName,
            Company = 'Individual',
            Email = lastName.toLowerCase() + '@example.com',
            Payment_Status__c = 'Pending'
        );
        insert ld;
        return ld;
    }

    @isTest
    static void paidLeadIsConvertedToPersonAccount() {
        Lead ld = newLead('Paid');

        Test.startTest();
        ld.Payment_Amount__c = 1000;
        ld.Payment_Status__c = 'Paid';
        update ld;
        Test.stopTest(); // runs the Queueable job

        Lead result = [SELECT IsConverted, ConvertedAccountId FROM Lead WHERE Id = :ld.Id];
        System.assert(result.IsConverted, 'Lead should be converted');

        Account acc = [SELECT IsPersonAccount FROM Account WHERE Id = :result.ConvertedAccountId];
        System.assert(acc.IsPersonAccount, 'A Person Account should be created');
    }

    @isTest
    static void lowPaymentIsNotConverted() {
        Lead ld = newLead('Low');

        Test.startTest();
        ld.Payment_Amount__c = 500;
        ld.Payment_Status__c = 'Paid';
        update ld;
        Test.stopTest();

        Lead result = [SELECT IsConverted FROM Lead WHERE Id = :ld.Id];
        System.assert(!result.IsConverted, 'Payment below 1000 must not convert');
    }

    @isTest
    static void pendingPaymentIsNotConverted() {
        Lead ld = newLead('Pending');

        Test.startTest();
        ld.Payment_Amount__c = 1000;
        update ld; // status still Pending
        Test.stopTest();

        Lead result = [SELECT IsConverted FROM Lead WHERE Id = :ld.Id];
        System.assert(!result.IsConverted, 'Unpaid Lead must not convert');
    }
}
