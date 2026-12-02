public with sharing class AdmissionStats {
    // Returns how many applications are in each status
    public static Map<String, Integer> countByStatus() {
        Map<String, Integer> counts = new Map<String, Integer>();
        for (AggregateResult row : [
            SELECT Status, COUNT(Id) total
            FROM IndividualApplication
            GROUP BY Status
        ]) {
            counts.put((String) row.get('Status'), (Integer) row.get('total'));
        }
        return counts;
    }
}
