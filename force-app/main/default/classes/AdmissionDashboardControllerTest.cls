@isTest
private class AdmissionDashboardControllerTest {
    @isTest
    static void testsAnalyticsAndQuickActions() {
        Id leadId = AdmissionDashboardController.createQuickLead(
            'Riya', 'Menon', 'riya.menon.test@btu2027.edu.in', 'Main Campus', 'MBA 2027', 'Web', 96.5
        );
        Id appId = AdmissionDashboardController.createQuickApplication(
            'Riya Menon', 'Main Campus', 'MBA 2027', 'Submitted', 96.5, 125000
        );

        Test.startTest();
        AdmissionDashboardController.DashboardPayload allData =
            AdmissionDashboardController.getDashboardData('ALL', 'ALL', 'ALL', 'ALL', 'ALL');
        AdmissionDashboardController.DashboardPayload filtered =
            AdmissionDashboardController.getDashboardData('Main Campus', 'MBA 2027', 'Round 1', 'Web', 'Dean Chancellor (50%)');
        Test.stopTest();

        System.assertNotEquals(null, leadId);
        System.assertNotEquals(null, appId);
        System.assert(allData.totalApplications >= 1);
        System.assertEquals(1, filtered.totalApplications, 'Auto Merit Scholarship flow should assign Dean Chancellor');
    }
}