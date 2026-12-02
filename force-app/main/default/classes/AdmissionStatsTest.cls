@isTest
private class AdmissionStatsTest {
@isTest
static void countsApplicationsByStatus() {
    Account applicant = new Account(Name = 'Test Applicant');
    insert applicant;

    insert new IndividualApplication(
        AccountId = applicant.Id,
        Category = 'Education',
        Status = 'Submitted'
    );

    Test.startTest();
    Map<String, Integer> result = AdmissionStats.countByStatus();
    Test.stopTest();

    System.assert(result.containsKey('Submitted'), 'Submitted key should be present');
    System.assert(result.get('Submitted') >= 1, 'At least one submitted application expected');
}
}
