@isTest
private class AdmissionDashboardControllerTest {
    @isTest
    static void loadsFilteredAndUnfilteredAnalytics() {
        Account applicant = new Account(Name = 'BTU Test Applicant');
        insert applicant;

        insert new Lead(
            FirstName = 'Aarav',
            LastName = 'Sharma',
            Company = 'BTU Applicant',
            Email = 'aarav.btu.analytics@example.com',
            LeadSource = 'Web',
            Status = 'Open - Not Contacted',
            Campus__c = 'Main Campus',
            Program_Track__c = 'MBA 2027',
            Intake_Round__c = 'Round 1'
        );

        insert new IndividualApplication(
            AccountId = applicant.Id,
            Category = 'Education',
            Status = 'Submitted',
            Campus__c = 'Main Campus',
            Program_Track__c = 'MBA 2027',
            Intake_Round__c = 'Round 1'
        );

        Test.startTest();
        AdmissionDashboardController.DashboardPayload allData =
            AdmissionDashboardController.getDashboardData('ALL', 'ALL', 'ALL', 'ALL');
        AdmissionDashboardController.DashboardPayload filteredData =
            AdmissionDashboardController.getDashboardData('Main Campus', 'MBA 2027', 'Round 1', 'Web');
        Test.stopTest();

        System.assert(allData.totalApplications >= 1, 'Unfiltered apps expected');
        System.assertEquals(1, filteredData.totalApplications, 'Filtered app expected');
        System.assertEquals(1, filteredData.totalEnquiries, 'Filtered lead expected');
    }
}
