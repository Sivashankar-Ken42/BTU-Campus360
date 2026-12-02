public with sharing class AdmissionStats {
    public static Map<String, Integer> countApplicationsByStatus() {
        Map<String, Integer> counts = new Map<String, Integer>();
        for (AggregateResult ar : [
            SELECT Status st, COUNT(Id) cnt
            FROM IndividualApplication
            GROUP BY Status
        ]) {
            String key = (String) ar.get('st');
            if (String.isBlank(key)) key = 'Unspecified';
            counts.put(key, (Integer) ar.get('cnt'));
        }
        return counts;
    }
}
