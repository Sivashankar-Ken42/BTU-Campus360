@isTest
private class AdmissionStatsTest {
    @isTest
    static void countsApplicationsByStatus() {
        Account acc = new Account(Name = 'BTU Stats Student');
        insert acc;
        insert new IndividualApplication(AccountId = acc.Id, Category = 'Education', Status = 'Submitted');

        Test.startTest();
        Map<String, Integer> counts = AdmissionStats.countApplicationsByStatus();
        Test.stopTest();

        System.assert(counts.containsKey('Submitted'), 'Should count Submitted status');
    }
}
