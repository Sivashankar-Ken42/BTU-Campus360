import { createElement } from 'lwc';
import BtuAdmissionsDashboard from 'c/btuAdmissionsDashboard';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';
import getRecentLeads from '@salesforce/apex/BtuLeadController.getRecentLeads';

jest.mock(
    '@salesforce/apex/AdmissionDashboardController.getDashboardData',
    () => {
        const { createApexTestWireAdapter } = require('@salesforce/sfdx-lwc-jest');
        return { default: createApexTestWireAdapter(jest.fn()) };
    },
    { virtual: true }
);

jest.mock(
    '@salesforce/apex/BtuLeadController.getRecentLeads',
    () => {
        const { createApexTestWireAdapter } = require('@salesforce/sfdx-lwc-jest');
        return { default: createApexTestWireAdapter(jest.fn()) };
    },
    { virtual: true }
);

const MOCK_DATA = {
    totalApplications: 48,
    totalEnquiries: 60,
    totalLeads: 60,
    totalAccounts: 25,
    enrolledCount: 8,
    admittedCount: 16,
    statusMetrics: [
        { label: 'Submitted', count: 10, sharePercent: 20.8 },
        { label: 'Admitted', count: 8, sharePercent: 16.7 },
        { label: 'Enrolled', count: 8, sharePercent: 16.7 }
    ],
    sourceMetrics: [
        { label: 'Web', count: 25, sharePercent: 41.7 },
        { label: 'Partner Referral', count: 15, sharePercent: 25.0 }
    ],
    programMetrics: [{ label: 'MBA 2027', count: 20, sharePercent: 41.7, avgScore: 90, amount: 120000 }],
    leadStatusMetrics: [{ label: 'Open - Not Contacted', count: 20, sharePercent: 33.3 }],
    feeBreakdown: [{ feeKey: 'college', label: 'College Fee', paidCount: 8, unpaidCount: 4, paidAmount: 120000 }],
    recentApplications: [
        {
            id: '0iT000000000001AAA',
            name: 'IA-0001',
            applicantName: 'Ananya Nair',
            status: 'Enrolled',
            campus: 'Main Campus',
            program: 'MBA 2027',
            roundName: 'Round 1'
        }
    ]
};

describe('c-btu-admissions-dashboard', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('renders the lead table when recent leads are loaded', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit(MOCK_DATA);
        getRecentLeads.emit([
            {
                Id: '00Q000000000001AAA',
                Name: 'Riya Menon',
                Company: 'BTU Prospect',
                Status: 'Open - Not Contacted',
                LeadSource: 'Web',
                State: 'Karnataka',
                Email: 'riya@example.edu',
                Phone: '9876543210',
                IsConverted: false,
                CreatedDate: '2026-10-15T10:00:00.000Z'
            }
        ]);
        await Promise.resolve();
        await Promise.resolve();

        expect(element.shadowRoot.textContent).toContain('Lead Records (Showing 1 of 1 Leads)');
        expect(element.shadowRoot.querySelector('lightning-datatable')).not.toBeNull();
        const analyticsSubtitle = element.shadowRoot.querySelector('[data-id="btu-monthly-daily-analytics"] .btu-analytics-subtitle');
        expect(analyticsSubtitle.textContent).toContain('Latest record timestamp:');
        expect(analyticsSubtitle.textContent).not.toContain('undefined');
    });

    it('shows separate Lead and Account totals and their combined total', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit(MOCK_DATA);
        await Promise.resolve();

        const kpis = Array.from(element.shadowRoot.querySelectorAll('.btu-kpi-card'))
            .map((card) => card.textContent);
        expect(kpis[0]).toContain('Total Leads');
        expect(kpis[0]).toContain('60');
        expect(kpis[1]).toContain('Total Accounts');
        expect(kpis[1]).toContain('25');
        expect(kpis[2]).toContain('Leads + Accounts');
        expect(kpis[2]).toContain('85');
    });

    it('renders admissions charts and keeps the map in its own view', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit(MOCK_DATA);
        await Promise.resolve();

        expect(element.shadowRoot.textContent).toContain('Student Lifecycle Dashboard');
        expect(element.shadowRoot.querySelector('svg[aria-label="Gender Breakdown Doughnut Chart"]')).not.toBeNull();
        expect(element.shadowRoot.querySelector('svg[aria-label="Religion Breakdown Doughnut Chart"]')).not.toBeNull();
        expect(element.shadowRoot.querySelector('svg[aria-label="Source Breakdown Doughnut Chart"]')).not.toBeNull();
        expect(element.shadowRoot.querySelector('c-btu-india-state-map')).not.toBeNull();
        expect(element.shadowRoot.querySelector('lightning-combobox')).not.toBeNull();

        element.shadowRoot.querySelector('button[data-view="COURSES"]').click();
        await Promise.resolve();
        expect(element.shadowRoot.textContent).toContain('Course Enrollment Volume');

        element.shadowRoot.querySelector('button[data-view="FEES"]').click();
        await Promise.resolve();
        expect(element.shadowRoot.textContent).toContain('Fee Collection Summary');
    });

    it('keeps fee ledger rows safe when applicant data includes null records', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit({
            ...MOCK_DATA,
            recentApplications: [null, ...MOCK_DATA.recentApplications]
        });
        await Promise.resolve();

        element.shadowRoot.querySelector('button[data-view="FEES"]').click();
        await Promise.resolve();

        const row = element.shadowRoot.querySelector('tbody tr[data-name="Ananya Nair"]');
        expect(row).not.toBeNull();
        expect(row.dataset.stage).toBe('Enrolled');
    });

    it('shows applicants and leads in state-map details and filtered rows', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit({
            ...MOCK_DATA,
            recentApplications: [
                {
                    ...MOCK_DATA.recentApplications[0],
                    leadSource: 'Application',
                    indianState: 'Karnataka',
                    program: 'Applicant Program',
                    religion: 'Hindu'
                },
                {
                    id: '00Q000000000001AAA',
                    name: 'Lead Example',
                    applicantName: 'Lead Example',
                    leadSource: 'Web',
                    indianState: 'Karnataka',
                    program: 'Lead Program',
                    religion: 'Christian',
                    status: 'Submitted',
                    nationalityType: 'NRI',
                    gender: 'Female',
                    email: 'lead@example.edu',
                    phone: '1234567890'
                }
            ]
        });
        await Promise.resolve();
        await Promise.resolve();

        const map = element.shadowRoot.querySelector('c-btu-india-state-map');
        expect(map).not.toBeNull();
        expect(map.shadowRoot.querySelector('.lead-count-card .big-num').textContent).toBe('2');
        expect(map.shadowRoot.textContent).toContain('Applicants & Leads in All States');
        expect(map.shadowRoot.textContent).toContain('Applicant Program');
        expect(map.shadowRoot.textContent).toContain('Lead Program');
        expect(map.shadowRoot.textContent).toContain('Hindu');
        expect(map.shadowRoot.textContent).toContain('Christian');

        map.dispatchEvent(new CustomEvent('stateclick', { detail: { stateName: 'Karnataka' } }));
        await Promise.resolve();
        await Promise.resolve();

        const records = element.shadowRoot.querySelector('[data-section="filtered-records"]');
        expect(records).not.toBeNull();
        expect(records.querySelectorAll('tbody tr')).toHaveLength(2);
        expect(records.querySelector('tr[data-record-type="Applicant"]')).not.toBeNull();
        expect(records.querySelector('tr[data-record-type="Lead"]')).not.toBeNull();
        expect(records.textContent).toContain('NRI');
        expect(records.textContent).toContain('Female');
        expect(records.textContent).toContain('Religion');
        expect(records.textContent).toContain('Hindu');
        expect(records.textContent).toContain('Christian');
        expect(records.textContent).not.toContain('Not provided');
        expect(records.textContent).toContain('@btu2027.edu.in');
    });

    it('renders filterable gender and religion doughnut charts', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit({
            ...MOCK_DATA,
            recentApplications: [
                { ...MOCK_DATA.recentApplications[0], id: '1', gender: 'Female', religion: 'Hindu' },
                { ...MOCK_DATA.recentApplications[0], id: '2', gender: 'Male', religion: 'Hindu' },
                { ...MOCK_DATA.recentApplications[0], id: '3', gender: 'Female', religion: 'Christian' },
                { ...MOCK_DATA.recentApplications[0], id: '4', gender: '', religion: '' }
            ]
        });
        await Promise.resolve();

        expect(element.shadowRoot.querySelector('svg[aria-label="Gender Breakdown Doughnut Chart"]')).not.toBeNull();
        const religionChart = element.shadowRoot.querySelector('svg[aria-label="Religion Breakdown Doughnut Chart"]');
        expect(religionChart).not.toBeNull();
        expect(religionChart.querySelectorAll('.btu-religion-slice')).toHaveLength(3);
        expect(religionChart.querySelector('.btu-religion-slice[data-religion="Unspecified"]')).not.toBeNull();
        const sourceChart = element.shadowRoot.querySelector('svg[aria-label="Source Breakdown Doughnut Chart"]');
        expect(sourceChart).not.toBeNull();
        expect(sourceChart.querySelectorAll('.btu-source-slice').length).toBeGreaterThan(0);
        expect(element.shadowRoot.textContent).toContain('Nationality & Campus Split');
        expect(element.shadowRoot.querySelector('.btu-bar-item[data-campus]')).not.toBeNull();

        element.shadowRoot.querySelector('.btu-religion-legend [data-religion="Hindu"]').click();
        await Promise.resolve();
        await Promise.resolve();

        expect(element.shadowRoot.textContent).toContain('Religion: Hindu');
        expect(element.shadowRoot.querySelector('[data-section="filtered-records"] tbody').querySelectorAll('tr')).toHaveLength(2);
    });

    it('shows matching applicants and leads below the map after a filter is selected', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit({
            ...MOCK_DATA,
            recentApplications: [
                { ...MOCK_DATA.recentApplications[0], leadSource: 'Application' },
                {
                    id: '00Q000000000002AAA',
                    name: 'LD-0002',
                    applicantName: 'Meera Pillai',
                    status: 'Submitted',
                    campus: 'Main Campus',
                    program: 'MBA 2027',
                    indianState: 'Karnataka',
                    leadSource: 'Web',
                    email: 'meera@example.edu',
                    phone: '1234567890',
                    gender: 'Male',
                    nationalityType: 'Indian',
                    religion: 'Hindu'
                },
                {
                    id: '00Q000000000003AAA',
                    name: 'LD-0003',
                    applicantName: 'Karthik Gowda',
                    status: 'Interview',
                    campus: 'Main Campus',
                    program: 'MBA 2027',
                    indianState: 'Tamil Nadu',
                    leadSource: 'Referral',
                    email: 'karthik@example.edu',
                    phone: '9876543210',
                    gender: 'Female',
                    nationalityType: 'NRI',
                    religion: 'Hindu'
                }
            ]
        });
        await Promise.resolve();

        expect(element.shadowRoot.querySelector('[data-section="filtered-records"]')).toBeNull();

        element.shadowRoot.querySelector('.btu-bar-item[data-campus]').click();
        await Promise.resolve();

        const recordSection = element.shadowRoot.querySelector('[data-section="filtered-records"]');
        expect(recordSection).not.toBeNull();
        expect(recordSection.textContent).toContain('Ananya Nair');
        expect(recordSection.textContent).toContain('Meera Pillai');
        expect(recordSection.textContent).toContain('meera@example.edu');
        expect(recordSection.textContent).toContain('Karnataka');
        expect(recordSection.textContent).toContain('Indian');
        expect(recordSection.textContent).toContain('Male');
        expect(recordSection.textContent).toContain('Karthik Gowda');
        expect(recordSection.textContent).toContain('Tamil Nadu');
        expect(recordSection.textContent).toContain('NRI');
        expect(recordSection.textContent).toContain('Female');
        expect(
            element.shadowRoot.querySelector('c-btu-india-state-map').compareDocumentPosition(recordSection) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
    });
});
