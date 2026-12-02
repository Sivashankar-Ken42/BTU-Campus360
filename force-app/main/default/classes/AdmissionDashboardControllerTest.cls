@isTest
private class AdmissionDashboardControllerTest {
    @isTest
    static void loadsDashboardMetrics() {
        Account applicant = new Account(Name = 'BTU Test Applicant');
        insert applicant;

        Lead enquiry = new Lead(
            FirstName = 'Aarav',
            LastName = 'Sharma',
            Company = 'Individual',
            Email = 'aarav.sharma.dashboardtest@example.com',
            LeadSource = 'Web',
            Status = 'Open - Not Contacted'
        );
        insert enquiry;

        insert new IndividualApplication(
            AccountId = applicant.Id,
            Category = 'Education',
            Status = 'Submitted'
        );

        Test.startTest();
        AdmissionDashboardController.DashboardPayload payload =
            AdmissionDashboardController.getDashboardData();
        Test.stopTest();

        System.assertNotEquals(null, payload, 'Dashboard payload should not be null');
        System.assert(payload.totalApplications >= 1, 'At least one application should be counted');
        System.assert(payload.totalEnquiries >= 1, 'At least one lead enquiry should be counted');
    }
}
