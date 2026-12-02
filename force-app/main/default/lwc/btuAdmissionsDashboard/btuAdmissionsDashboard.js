import { LightningElement, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';

const PALETTE = ['#2563eb', '#0d9488', '#7c3aed', '#059669', '#d97706', '#dc2626', '#4f46e5', '#0284c7'];

const STAGE_ORDER = [
    'Draft',
    'Submitted',
    'In Review',
    'Processing',
    'Waitlisted',
    'Admitted',
    'Enrolled',
    'Rejected',
    'Unspecified'
];

export default class BtuAdmissionsDashboard extends LightningElement {
    selectedCampus = 'ALL';
    selectedProgram = 'ALL';
    selectedRound = 'ALL';
    selectedSource = 'ALL';
    selectedStatus = '';
    searchTerm = '';

    isLoading = true;
    errorMessage = '';
    wiredResult;

    totalApplications = 0;
    totalEnquiries = 0;
    enrolledCount = 0;
    admittedCount = 0;

    rawStatusMetrics = [];
    rawSourceMetrics = [];
    rawProgramMetrics = [];
    rawLeadStatusMetrics = [];
    rawRecentApps = [];

    campusOptions = [
        { label: 'All Campuses', value: 'ALL' },
        { label: 'Main Campus', value: 'Main Campus' },
        { label: 'City Campus', value: 'City Campus' },
        { label: 'Electronic City Tech Park', value: 'Electronic City Tech Park' }
    ];

    programOptions = [
        { label: 'All Programs', value: 'ALL' },
        { label: 'MBA 2027', value: 'MBA 2027' },
        { label: 'B.Tech CS', value: 'B.Tech CS' },
        { label: 'B.Tech AI & ML', value: 'B.Tech AI & ML' },
        { label: 'M.Tech Data Science', value: 'M.Tech Data Science' },
        { label: 'BBA Analytics', value: 'BBA Analytics' }
    ];

    roundOptions = [
        { label: 'All Rounds', value: 'ALL' },
        { label: 'Round 1', value: 'Round 1' },
        { label: 'Round 2', value: 'Round 2' },
        { label: 'Round 3', value: 'Round 3' }
    ];

    sourceOptions = [
        { label: 'All Channels', value: 'ALL' },
        { label: 'Web', value: 'Web' },
        { label: 'Partner Referral', value: 'Partner Referral' },
        { label: 'Phone Inquiry', value: 'Phone Inquiry' },
        { label: 'Campus Walk-in', value: 'Campus Walk-in' },
        { label: 'Education Fair', value: 'Education Fair' },
        { label: 'Social Media', value: 'Social Media' }
    ];

    @wire(getDashboardData, {
        campus: '$selectedCampus',
        program: '$selectedProgram',
        intakeRound: '$selectedRound',
        leadSource: '$selectedSource'
    })
    wiredDashboard(result) {
        this.wiredResult = result;
        this.isLoading = false;

        if (result.data) {
            this.errorMessage = '';
            this.totalApplications = result.data.totalApplications || 0;
            this.totalEnquiries = result.data.totalEnquiries || 0;
            this.enrolledCount = result.data.enrolledCount || 0;
            this.admittedCount = result.data.admittedCount || 0;
            this.rawStatusMetrics = result.data.statusMetrics || [];
            this.rawSourceMetrics = result.data.sourceMetrics || [];
            this.rawProgramMetrics = result.data.programMetrics || [];
            this.rawLeadStatusMetrics = result.data.leadStatusMetrics || [];
            this.rawRecentApps = result.data.recentApplications || [];
        } else if (result.error) {
            this.errorMessage = result.error?.body?.message || 'Unable to load admissions analytics.';
        }
    }

    get hasData() {
        return !this.isLoading && !this.errorMessage;
    }

    get conversionRatio() {
        if (!this.totalEnquiries) return '0.0';
        return ((this.totalApplications / this.totalEnquiries) * 100).toFixed(1);
    }

    get yieldRate() {
        if (!this.totalApplications) return '0.0';
        return ((this.enrolledCount / this.totalApplications) * 100).toFixed(1);
    }

    get activeScopeLabel() {
        const parts = [];
        if (this.selectedCampus !== 'ALL') parts.push(this.selectedCampus);
        if (this.selectedProgram !== 'ALL') parts.push(this.selectedProgram);
        if (this.selectedRound !== 'ALL') parts.push(this.selectedRound);
        if (this.selectedStatus) parts.push(this.selectedStatus);
        return parts.length ? parts.join(' | ') : 'University-Wide';
    }

    get allStageBtnClass() {
        return this.selectedStatus ? 'btu-chip' : 'btu-chip btu-chip-active';
    }

    get statusChartBars() {
        const q = (this.searchTerm || '').trim().toLowerCase();
        const sorted = [...this.rawStatusMetrics].sort((a, b) => {
            const ia = STAGE_ORDER.indexOf(a.label);
            const ib = STAGE_ORDER.indexOf(b.label);
            return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });

        const filtered = sorted.filter((item) => !q || item.label.toLowerCase().includes(q));
        if (!filtered.length) return [];

        const maxCount = Math.max(...filtered.map((i) => i.count), 1);
        const slotWidth = Math.min(72, Math.floor(560 / filtered.length));
        const barWidth = Math.max(26, slotWidth - 18);

        return filtered.map((item, idx) => {
            const h = Math.max(8, Math.round((item.count / maxCount) * 130));
            const x = 48 + idx * slotWidth;
            const y = 170 - h;
            const isSelected = this.selectedStatus === item.label;
            return {
                ...item,
                x,
                y,
                width: barWidth,
                height: h,
                labelX: x + Math.round(barWidth / 2),
                valY: y - 6,
                shortLabel: item.label.length > 11 ? `${item.label.slice(0, 10)}.` : item.label,
                color: isSelected ? '#1e3a8a' : PALETTE[idx % PALETTE.length],
                chipClass: isSelected ? 'btu-chip btu-chip-active' : 'btu-chip'
            };
        });
    }

    get hasStatusBars() {
        return this.statusChartBars.length > 0;
    }

    get donutSegments() {
        const q = (this.searchTerm || '').trim().toLowerCase();
        const list = this.rawSourceMetrics.filter((s) => !q || s.label.toLowerCase().includes(q));
        let cumulative = 0;

        return list.map((item, idx) => {
            const pct = Number(item.sharePercent) || 0;
            const dashArray = `${pct} ${Math.max(0, 100 - pct)}`;
            const dashOffset = 25 - cumulative;
            cumulative += pct;
            const color = PALETTE[idx % PALETTE.length];
            return {
                ...item,
                color,
                dashArray,
                dashOffset,
                dotStyle: `background:${color};`
            };
        });
    }

    get hasSourceRows() {
        return this.donutSegments.length > 0;
    }

    get programRows() {
        return this.rawProgramMetrics.map((p) => ({
            ...p,
            barStyle: `width:${Math.min(100, Math.max(4, Number(p.sharePercent)))}%;`
        }));
    }

    get leadStatusRows() {
        return this.rawLeadStatusMetrics.map((l) => ({
            ...l,
            barStyle: `width:${Math.min(100, Math.max(4, Number(l.sharePercent)))}%;`
        }));
    }

    get filteredRecentApps() {
        const q = (this.searchTerm || '').trim().toLowerCase();
        return this.rawRecentApps
            .filter((app) => {
                const matchStage = !this.selectedStatus || app.status === this.selectedStatus;
                const matchText =
                    !q ||
                    app.applicantName.toLowerCase().includes(q) ||
                    app.status.toLowerCase().includes(q) ||
                    app.program.toLowerCase().includes(q);
                return matchStage && matchText;
            })
            .map((app) => ({
                ...app,
                recordUrl: `/${app.id}`,
                badgeClass: this.computeBadgeClass(app.status)
            }));
    }

    computeBadgeClass(status) {
        if (status === 'Enrolled' || status === 'Admitted') return 'btu-stage-badge badge-green';
        if (status === 'Rejected') return 'btu-stage-badge badge-red';
        if (status === 'Waitlisted') return 'btu-stage-badge badge-amber';
        return 'btu-stage-badge badge-blue';
    }

    handleCampusChange(event) {
        this.selectedCampus = event.detail.value;
    }

    handleProgramChange(event) {
        this.selectedProgram = event.detail.value;
    }

    handleRoundChange(event) {
        this.selectedRound = event.detail.value;
    }

    handleSourceChange(event) {
        this.selectedSource = event.detail.value;
    }

    handleSearchChange(event) {
        this.searchTerm = event.target.value;
    }

    handleToggleStatus(event) {
        const st = event.currentTarget.dataset.status;
        this.selectedStatus = this.selectedStatus === st ? '' : st;
    }

    handleClearStatus() {
        this.selectedStatus = '';
    }

    handleResetAll() {
        this.selectedCampus = 'ALL';
        this.selectedProgram = 'ALL';
        this.selectedRound = 'ALL';
        this.selectedSource = 'ALL';
        this.selectedStatus = '';
        this.searchTerm = '';
    }

    async handleRefresh() {
        this.isLoading = true;
        if (this.wiredResult) {
            await refreshApex(this.wiredResult);
        }
        this.isLoading = false;
    }
}
