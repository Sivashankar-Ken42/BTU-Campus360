import { LightningElement, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';

export default class BtuAdmissionsDashboard extends LightningElement {
    selectedStatus = '';
    selectedCampus = 'ALL';
    selectedProgram = 'ALL';
    searchTerm = '';
    errorMessage = '';
    isLoading = true;
    wiredResult;
    totalApplications = 0;
    totalEnquiries = 0;
    statusMetrics = [];
    sourceMetrics = [];

    campusOptions = [
        { label: 'All Campuses', value: 'ALL' },
        { label: 'Main Campus', value: 'MAIN' },
        { label: 'City Campus', value: 'CITY' }
    ];

    programOptions = [
        { label: 'All Programs', value: 'ALL' },
        { label: 'MBA 2027 Round 1', value: 'MBA27' },
        { label: 'B.Tech CS (4 Yrs)', value: 'BTECH' }
    ];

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
                result.error?.body?.message || 'Unable to load BTU admissions telemetry.';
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

    get conversionRatio() {
        if (!this.totalEnquiries) {
            return '0.0';
        }
        return ((this.totalApplications / this.totalEnquiries) * 100).toFixed(1);
    }

    get activeFilterSummary() {
        const parts = [];
        if (this.selectedStatus) {
            parts.push(this.selectedStatus);
        }
        if (this.selectedCampus !== 'ALL') {
            parts.push(this.selectedCampus === 'MAIN' ? 'Main' : 'City');
        }
        if (this.selectedProgram !== 'ALL') {
            parts.push(this.selectedProgram === 'MBA27' ? 'MBA 27' : 'B.Tech');
        }
        return parts.length ? parts.join(' ? ') : 'All Records';
    }

    get allChipVariant() {
        return this.selectedStatus ? 'neutral' : 'brand';
    }

    get displayedStatusMetrics() {
        const q = (this.searchTerm || '').trim().toLowerCase();
        return this.statusMetrics.filter((m) => {
            const matchesStatus = !this.selectedStatus || m.statusLabel === this.selectedStatus;
            const matchesQuery = !q || m.statusLabel.toLowerCase().includes(q);
            return matchesStatus && matchesQuery;
        });
    }

    get filteredSourceMetrics() {
        const q = (this.searchTerm || '').trim().toLowerCase();
        if (!q) {
            return this.sourceMetrics;
        }
        return this.sourceMetrics.filter((s) => (s.leadSource || '').toLowerCase().includes(q));
    }

    get hasStatusRows() {
        return this.displayedStatusMetrics.length > 0;
    }

    get hasSourceRows() {
        return this.filteredSourceMetrics.length > 0;
    }

    handleCampusChange(event) {
        this.selectedCampus = event.detail.value;
    }

    handleProgramChange(event) {
        this.selectedProgram = event.detail.value;
    }

    handleSearchChange(event) {
        this.searchTerm = event.target.value;
    }

    handleToggleStatus(event) {
        const clicked = event.currentTarget.dataset.status;
        this.selectedStatus = this.selectedStatus === clicked ? '' : clicked;
        this.rebuildStatusMetrics(this.statusMetrics);
    }

    handleClearStatus() {
        this.selectedStatus = '';
        this.rebuildStatusMetrics(this.statusMetrics);
    }

    handleResetAll() {
        this.selectedStatus = '';
        this.selectedCampus = 'ALL';
        this.selectedProgram = 'ALL';
        this.searchTerm = '';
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
