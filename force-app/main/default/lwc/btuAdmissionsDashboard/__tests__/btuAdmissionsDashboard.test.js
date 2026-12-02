import { createElement } from 'lwc';
import BtuAdmissionsDashboard from 'c/btuAdmissionsDashboard';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';

jest.mock(
    '@salesforce/apex/AdmissionDashboardController.getDashboardData',
    () => {
        const { createApexTestWireAdapter } = require('@salesforce/sfdx-lwc-jest');
        return { default: createApexTestWireAdapter(jest.fn()) };
    },
    { virtual: true }
);

const MOCK_DATA = {
    totalApplications: 48,
    totalEnquiries: 60,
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
    programMetrics: [{ label: 'MBA 2027', count: 20, sharePercent: 41.7 }],
    leadStatusMetrics: [{ label: 'Open - Not Contacted', count: 20, sharePercent: 33.3 }],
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

    it('renders SVG bar chart, donut chart, and applicant registry', async () => {
        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        getDashboardData.emit(MOCK_DATA);
        await Promise.resolve();

        expect(element.shadowRoot.textContent).toContain('Student Admissions & Funnel Command Center');
        expect(element.shadowRoot.querySelector('svg.btu-bar-svg')).not.toBeNull();
        expect(element.shadowRoot.querySelector('svg.btu-donut-svg')).not.toBeNull();
        expect(element.shadowRoot.textContent).toContain('Ananya Nair');
    });
});
