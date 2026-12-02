# BTU Admissions ? Salesforce Education Cloud

Admissions funnel and enquiry management solution built for **Bengaluru Tech University (BTU)** in the `edu-trial` Salesforce org.

## Key Features
- **Apex Data & Metrics:** `AdmissionStats` and `AdmissionDashboardController` aggregating `IndividualApplication` statuses and `Lead` enquiry sources.
- **Executive LWC UI:** `btuAdmissionsDashboard` (**BTU Admissions Executive Hub**) featuring KPI tiles, campus/program/search filters, interactive status chips, progress bars, and lead source breakdown.
- **Automated Follow-Ups:** Record-triggered flows (`BTU_Lead_Followup_Task` and `BTU_Application_Status_Followup_Task`) creating counsellor and verification tasks automatically.
- **Testing:** Apex unit tests (`AdmissionStatsTest`, `AdmissionDashboardControllerTest`) and LWC Jest tests under `force-app/main/default/lwc/btuAdmissionsDashboard/__tests__/`.
