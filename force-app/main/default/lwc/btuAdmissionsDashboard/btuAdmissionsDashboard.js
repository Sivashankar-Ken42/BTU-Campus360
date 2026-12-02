import { LightningElement, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';

export default class BtuAdmissionsDashboard extends LightningElement {
    selectedStatus = '';
    errorMessage = '';
    isLoading = true;
    wiredResult;
    totalApplications = 0;
    totalEnquiries = 0;
    statusMetrics = [];
    sourceMetrics = [];

    @wire(getDashboardData)
    wiredDashboard(result) {
        this.wiredResult = result;
        this.isLoading = false;

        if (result.data) {
            this.errorMessage = '';
            this.totalApplications = result.data.totalApplications || 0;
            this.totalEnquiries = result.data.totalEnquiries || 0;
            this.sourceMetrics = result.data.sourceMetrics || [];
            this.rebuildStatusMetrics(result.data.statusMetrics || []);
        } else if (result.error) {
            this.errorMessage =
                result.error?.body?.message || 'Unable to load BTU admissions dashboard data.';
        }
    }

    rebuildStatusMetrics(rawList) {
        this.statusMetrics = rawList.map((entry) => {
            const isSelected = this.selectedStatus === entry.statusLabel;
            return {
                ...entry,
                pillLabel: `${entry.statusLabel} (${entry.count})`,
                variant: isSelected ? 'brand' : 'neutral'
            };
        });
    }

    get hasData() {
        return !this.isLoading && !this.errorMessage;
    }

    get selectedStatusLabel() {
        return this.selectedStatus || 'All';
    }

    get allButtonVariant() {
        return this.selectedStatus ? 'neutral' : 'brand';
    }

    get displayedStatusMetrics() {
        if (!this.selectedStatus) {
            return this.statusMetrics;
        }
        return this.statusMetrics.filter((m) => m.statusLabel === this.selectedStatus);
    }

    handleSelectStatus(event) {
        const clicked = event.currentTarget.dataset.status;
        this.selectedStatus = this.selectedStatus === clicked ? '' : clicked;
        this.rebuildStatusMetrics(this.statusMetrics);
    }

    handleClearFilter() {
        this.selectedStatus = '';
        this.rebuildStatusMetrics(this.statusMetrics);
    }

    async handleRefresh() {
        this.isLoading = true;
        if (this.wiredResult) {
            await refreshApex(this.wiredResult);
        }
        this.isLoading = false;
    }
}
