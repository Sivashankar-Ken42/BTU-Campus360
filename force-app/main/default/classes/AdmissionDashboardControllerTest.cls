@isTest
private class AdmissionDashboardControllerTest {
    @isTest
    static void testsAnalyticsAndQuickActions() {
        Id leadId = AdmissionDashboardController.createQuickLead(
            'Riya', 'Menon', 'riya.menon.test@btu2027.edu.in', '9876543210', 'Main Campus', 'MBA 2027', 'Web', 96.5
        );
        Id appId = AdmissionDashboardController.createQuickApplication(
            'Riya Menon', 'Main Campus', 'MBA 2027', 'Submitted', 96.5, 125000
        );
        insert new Account(Name = 'Dashboard Count Test Account');

        Test.startTest();
        AdmissionDashboardController.DashboardPayload allData =
            AdmissionDashboardController.getDashboardData('ALL', 'ALL', 'ALL', 'ALL', 'ALL');
        AdmissionDashboardController.DashboardPayload filtered =
            AdmissionDashboardController.getDashboardData('Main Campus', 'MBA 2027', 'Round 1', 'Web', 'Dean Chancellor (50%)');
        Test.stopTest();

        System.assertNotEquals(null, leadId);
        System.assertNotEquals(null, appId);
        System.assert(allData.totalApplications >= 1);
        System.assert(allData.totalLeads >= 1, 'Dashboard should count Lead records separately.');
        System.assert(allData.totalAccounts >= 1, 'Dashboard should count Account records separately.');
        System.assertEquals(1, filtered.totalApplications, 'Auto Merit Scholarship flow should assign Dean Chancellor');
    }

    @isTest
    static void fillsMissingLeadContactDetails() {
        Lead missingContact = new Lead(
            FirstName = 'Missing',
            LastName = 'Contact',
            Company = 'BTU Prospect',
            Status = 'Open - Not Contacted'
        );
        insert missingContact;

        Test.startTest();
        Integer updated = AdmissionDashboardController.fillMissingContactDetails();
        Test.stopTest();

        Lead refreshed = [SELECT Email, Phone FROM Lead WHERE Id = :missingContact.Id];
        System.assert(String.isNotBlank(refreshed.Email));
        System.assert(String.isNotBlank(refreshed.Phone));
        System.assert(updated >= 1);
    }
}