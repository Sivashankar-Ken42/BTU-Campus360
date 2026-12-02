import { LightningElement, wire, track } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';
import createQuickLead from '@salesforce/apex/AdmissionDashboardController.createQuickLead';
import createQuickApplication from '@salesforce/apex/AdmissionDashboardController.createQuickApplication';

const PALETTE = ['#2563eb', '#0d9488', '#7c3aed', '#059669', '#d97706', '#dc2626', '#4f46e5', '#0284c7'];

export default class BtuAdmissionsDashboard extends LightningElement {
    selectedCampus = 'ALL';
    selectedProgram = 'ALL';
    selectedRound = 'ALL';
    selectedSource = 'ALL';
    selectedScholarship = 'ALL';
    selectedStatus = '';
    searchTerm = '';

    isLoading = true;
    errorMessage = '';
    wiredResult;

    totalApplications = 0;
    totalEnquiries = 0;
    enrolledCount = 0;
    admittedCount = 0;
    scholarshipWinners = 0;
    totalTuitionCollected = 0;
    totalScholarshipAwarded = 0;
    avgPercentile = 0;
    openTasksCount = 0;

    rawStatusMetrics = [];
    rawSourceMetrics = [];
    rawProgramMetrics = [];
    rawCampusMetrics = [];
    rawRoundMetrics = [];
    rawRecentApps = [];

    showLeadModal = false;
    showAppModal = false;
    @track leadForm = { firstName: '', lastName: '', email: '', campus: 'Main Campus', program: 'MBA 2027', score: 91 };
    @track appForm = { studentName: '', campus: 'Main Campus', program: 'MBA 2027', percentile: 96, feePaid: 150000 };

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

    scholarshipOptions = [
        { label: 'All Tiers', value: 'ALL' },
        { label: 'Dean Chancellor (50%)', value: 'Dean Chancellor (50%)' },
        { label: 'Gold Merit (25%)', value: 'Gold Merit (25%)' },
        { label: 'Silver Merit (15%)', value: 'Silver Merit (15%)' },
        { label: 'None', value: 'None' }
    ];

    get modalCampusOptions() { return this.campusOptions.slice(1); }
    get modalProgramOptions() { return this.programOptions.slice(1); }

    @wire(getDashboardData, {
        campus: '$selectedCampus',
        program: '$selectedProgram',
        intakeRound: '$selectedRound',
        leadSource: '$selectedSource',
        scholarshipFilter: '$selectedScholarship'
    })
    wiredDashboard(result) {
        this.wiredResult = result;
        this.isLoading = false;
        if (result.data) {
            this.errorMessage = '';
            const d = result.data;
            this.totalApplications = d.totalApplications || 0;
            this.totalEnquiries = d.totalEnquiries || 0;
            this.enrolledCount = d.enrolledCount || 0;
            this.admittedCount = d.admittedCount || 0;
            this.scholarshipWinners = d.scholarshipWinners || 0;
            this.totalTuitionCollected = d.totalTuitionCollected || 0;
            this.totalScholarshipAwarded = d.totalScholarshipAwarded || 0;
            this.avgPercentile = d.avgPercentile || 0;
            this.openTasksCount = d.openTasksCount || 0;
            this.rawStatusMetrics = d.statusMetrics || [];
            this.rawSourceMetrics = d.sourceMetrics || [];
            this.rawProgramMetrics = d.programMetrics || [];
            this.rawCampusMetrics = d.campusMetrics || [];
            this.rawRoundMetrics = d.roundMetrics || [];
            this.rawRecentApps = d.recentApplications || [];
        } else if (result.error) {
            this.errorMessage = result.error?.body?.message || 'Unable to load analytics.';
        }
    }

    formatINR(val) {
        const num = Number(val) || 0;
        if (num >= 10000000) return `INR ${(num / 10000000).toFixed(2)} Cr`;
        if (num >= 100000) return `INR ${(num / 100000).toFixed(2)} L`;
        return `INR ${num.toLocaleString('en-IN')}`;
    }

    get formattedTuition() { return this.formatINR(this.totalTuitionCollected); }
    get formattedScholarship() { return this.formatINR(this.totalScholarshipAwarded); }
    get hasData() { return !this.isLoading && !this.errorMessage; }

    get conversionRatio() {
        if (!this.totalEnquiries) return '0.0';
        return ((this.totalApplications / this.totalEnquiries) * 100).toFixed(1);
    }

    get yieldRate() {
        if (!this.totalApplications) return '0.0';
        return ((this.enrolledCount / this.totalApplications) * 100).toFixed(1);
    }

    get activeScopeLabel() {
        const p = [];
        if (this.selectedCampus !== 'ALL') p.push(this.selectedCampus);
        if (this.selectedProgram !== 'ALL') p.push(this.selectedProgram);
        if (this.selectedScholarship !== 'ALL') p.push(this.selectedScholarship);
        if (this.selectedStatus) p.push(this.selectedStatus);
        return p.length ? p.join(' | ') : 'University-Wide Cohort';
    }

    get allStageBtnClass() {
        return this.selectedStatus ? 'btu-chip' : 'btu-chip btu-chip-active';
    }

    get statusChartBars() {
        const q = (this.searchTerm || '').trim().toLowerCase();
        const filtered = this.rawStatusMetrics.filter((i) => !q || i.label.toLowerCase().includes(q));
        if (!filtered.length) return [];
        const maxCount = Math.max(...filtered.map((i) => i.count), 1);
        const slotWidth = Math.min(75, Math.floor(575 / filtered.length));
        const barWidth = Math.max(24, slotWidth - 16);

        return filtered.map((item, idx) => {
            const h = Math.max(10, Math.round((item.count / maxCount) * 135));
            const x = 45 + idx * slotWidth;
            const y = 175 - h;
            const isSelected = this.selectedStatus === item.label;
            return {
                ...item,
                x, y, width: barWidth, height: h,
                labelX: x + Math.round(barWidth / 2),
                valY: y - 6,
                shortLabel: item.label.length > 10 ? `${item.label.slice(0, 9)}.` : item.label,
                color: isSelected ? '#0f172a' : PALETTE[idx % PALETTE.length],
                chipClass: isSelected ? 'btu-chip btu-chip-active' : 'btu-chip'
            };
        });
    }

    get hasStatusBars() { return this.statusChartBars.length > 0; }

    get funnelSteps() {
        const base = Math.max(this.totalEnquiries, this.totalApplications, 1);
        const raw = [
            { stage: '1. Enquiries', value: this.totalEnquiries, color: '#4f46e5' },
            { stage: '2. Applications', value: this.totalApplications, color: '#2563eb' },
            { stage: '3. Merit Qualified', value: this.scholarshipWinners, color: '#0284c7' },
            { stage: '4. Admitted / Decision', value: this.admittedCount, color: '#0d9488' },
            { stage: '5. Enrolled Cohort', value: this.enrolledCount, color: '#059669' }
        ];
        return raw.map((r, i) => {
            const ratio = Math.min(1, Math.max(0.32, r.value / base));
            const width = Math.round(380 * ratio);
            const x = Math.round((420 - width) / 2);
            const y = 12 + i * 42;
            const pct = ((r.value / base) * 100).toFixed(0);
            return { ...r, width, x, y, textY: y + 21, pct };
        });
    }

    get roundPlotNodes() {
        const list = this.rawRoundMetrics.length
            ? this.rawRoundMetrics
            : [{ label: 'Round 1', count: 0 }, { label: 'Round 2', count: 0 }, { label: 'Round 3', count: 0 }];
        const max = Math.max(...list.map((r) => r.count), 1);
        const stepX = list.length > 1 ? Math.floor(240 / (list.length - 1)) : 120;
        return list.map((r, idx) => {
            const x = 60 + idx * stepX;
            const y = 90 - Math.round((r.count / max) * 62);
            return { ...r, x, y, valY: y - 8 };
        });
    }

    get roundLinePoints() {
        return this.roundPlotNodes.map((p) => `${p.x},${p.y}`).join(' ');
    }

    get roundAreaPoints() {
        const nodes = this.roundPlotNodes;
        if (!nodes.length) return '';
        const firstX = nodes[0].x;
        const lastX = nodes[nodes.length - 1].x;
        return `${firstX},95 ${this.roundLinePoints} ${lastX},95`;
    }

    get donutSegments() {
        let cumulative = 0;
        return this.rawSourceMetrics.map((item, idx) => {
            const pct = Number(item.sharePercent) || 0;
            const dashArray = `${pct} ${Math.max(0, 100 - pct)}`;
            const dashOffset = 25 - cumulative;
            cumulative += pct;
            const color = PALETTE[idx % PALETTE.length];
            return { ...item, color, dashArray, dashOffset, dotStyle: `background:${color};` };
        });
    }

    get programRows() {
        return this.rawProgramMetrics.map((p) => ({
            ...p, barStyle: `width:${Math.min(100, Math.max(5, Number(p.sharePercent)))}%;`
        }));
    }

    get campusRows() {
        return this.rawCampusMetrics.map((c) => ({
            ...c, barStyle: `width:${Math.min(100, Math.max(5, Number(c.sharePercent)))}%;`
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
                    app.program.toLowerCase().includes(q) ||
                    app.scholarshipTier.toLowerCase().includes(q);
                return matchStage && matchText;
            })
            .map((app) => ({
                ...app,
                recordUrl: `/${app.id}`,
                formattedFee: this.formatINR(app.feePaid),
                scholBadge: app.scholarshipTier === 'None' ? 'btu-stage-badge badge-neutral' : 'btu-stage-badge badge-amber',
                badgeClass: this.computeBadgeClass(app.status)
            }));
    }

    computeBadgeClass(status) {
        if (status === 'Enrolled' || status === 'Admitted') return 'btu-stage-badge badge-green';
        if (status === 'Rejected' || status === 'Denied' || status === 'Canceled') return 'btu-stage-badge badge-red';
        return 'btu-stage-badge badge-blue';
    }

    handleCampusChange(e) { this.selectedCampus = e.detail.value; }
    handleProgramChange(e) { this.selectedProgram = e.detail.value; }
    handleRoundChange(e) { this.selectedRound = e.detail.value; }
    handleSourceChange(e) { this.selectedSource = e.detail.value; }
    handleScholarshipChange(e) { this.selectedScholarship = e.detail.value; }
    handleSearchChange(e) { this.searchTerm = e.target.value; }

    handleToggleStatus(e) {
        const st = e.currentTarget.dataset.status;
        this.selectedStatus = this.selectedStatus === st ? '' : st;
    }

    handleClearStatus() { this.selectedStatus = ''; }

    handleResetAll() {
        this.selectedCampus = 'ALL';
        this.selectedProgram = 'ALL';
        this.selectedRound = 'ALL';
        this.selectedSource = 'ALL';
        this.selectedScholarship = 'ALL';
        this.selectedStatus = '';
        this.searchTerm = '';
    }

    openLeadModal() { this.showLeadModal = true; }
    openAppModal() { this.showAppModal = true; }
    closeModals() { this.showLeadModal = false; this.showAppModal = false; }

    handleLeadInput(e) {
        this.leadForm[e.target.dataset.field] = e.detail?.value !== undefined ? e.detail.value : e.target.value;
    }

    handleAppInput(e) {
        this.appForm[e.target.dataset.field] = e.detail?.value !== undefined ? e.detail.value : e.target.value;
    }

    async submitQuickLead() {
        try {
            await createQuickLead({
                firstName: this.leadForm.firstName,
                lastName: this.leadForm.lastName,
                email: this.leadForm.email,
                campus: this.leadForm.campus,
                program: this.leadForm.program,
                source: 'Web',
                score: Number(this.leadForm.score) || 85
            });
            this.closeModals();
            await this.handleRefresh();
            this.dispatchEvent(new ShowToastEvent({ title: 'Enquiry Created', message: 'Lead & SLA Counsellor Task generated!', variant: 'success' }));
        } catch (err) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Error', message: err.body?.message || 'Failed to save lead', variant: 'error' }));
        }
    }

    async submitQuickApp() {
        try {
            await createQuickApplication({
                studentName: this.appForm.studentName,
                campus: this.appForm.campus,
                program: this.appForm.program,
                stage: 'Submitted',
                percentile: Number(this.appForm.percentile) || 90,
                feePaid: Number(this.appForm.feePaid) || 0
            });
            this.closeModals();
            await this.handleRefresh();
            this.dispatchEvent(new ShowToastEvent({ title: 'Application Submitted', message: 'Auto-Scholarship & Finance/Stage Tasks triggered!', variant: 'success' }));
        } catch (err) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Error', message: err.body?.message || 'Failed to create application', variant: 'error' }));
        }
    }

    async handleRefresh() {
        this.isLoading = true;
        if (this.wiredResult) await refreshApex(this.wiredResult);
        this.isLoading = false;
    }
}