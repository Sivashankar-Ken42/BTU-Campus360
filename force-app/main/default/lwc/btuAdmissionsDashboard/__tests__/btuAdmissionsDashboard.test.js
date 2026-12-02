import { createElement } from 'lwc';
import BtuAdmissionsDashboard from 'c/btuAdmissionsDashboard';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';

jest.mock(
    '@salesforce/apex/AdmissionDashboardController.getDashboardData',
    () => ({
        default: jest.fn()
    }),
    { virtual: true }
);

const MOCK_PAYLOAD = {
    totalApplications: 4,
    totalEnquiries: 12,
    statusMetrics: [
        { statusLabel: 'Submitted', count: 3, sharePercent: 75.0 },
        { statusLabel: 'In Review', count: 1, sharePercent: 25.0 }
    ],
    sourceMetrics: [
        { leadSource: 'Web', count: 7 },
        { leadSource: 'Phone Inquiry', count: 5 }
    ]
};

describe('c-btu-admissions-dashboard', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
        jest.clearAllMocks();
    });

    it('renders BTU admissions KPIs and status breakdown', async () => {
        getDashboardData.mockResolvedValue(MOCK_PAYLOAD);

        const element = createElement('c-btu-admissions-dashboard', {
            is: BtuAdmissionsDashboard
        });
        document.body.appendChild(element);

        await Promise.resolve();
        await Promise.resolve();

        expect(element.shadowRoot.textContent).toContain('BTU Admissions Executive Hub');
        expect(element.shadowRoot.textContent).toContain('Submitted');
        expect(element.shadowRoot.textContent).toContain('Enquiries by Lead Source');
    });
});
