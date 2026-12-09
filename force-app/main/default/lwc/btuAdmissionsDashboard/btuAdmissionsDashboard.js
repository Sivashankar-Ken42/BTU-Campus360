import { LightningElement, wire, track } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getDashboardData from '@salesforce/apex/AdmissionDashboardController.getDashboardData';
import createQuickLead from '@salesforce/apex/AdmissionDashboardController.createQuickLead';
import createQuickApplication from '@salesforce/apex/AdmissionDashboardController.createQuickApplication';
import importLeadsCsv from '@salesforce/apex/AdmissionDashboardController.importLeadsCsv';
import fillMissingContactDetails from '@salesforce/apex/AdmissionDashboardController.fillMissingContactDetails';

export default class BtuAdmissionsDashboard extends LightningElement {
    copiedSummaryNotice = false;
    registryPageSize = 25;
    registryPageNumber = 1;
    _lastRegistrySignature = '';
    registrySortField = '';
    registrySortAsc = true;
    inspectedApplicant = null;
    selectedDegreeFilter = 'ALL';
    selectedCourseFilter = 'ALL';
    selectedPaymentStatusFilter = 'ALL';
    selectedFeeTypeFilter = 'ALL';
    activeView = 'ADMISSIONS';
    selectedCampus = 'ALL';
    selectedProgram = 'ALL';
    selectedRound = 'ALL';
    selectedSource = 'ALL';
    selectedScholarship = 'ALL';

    selectedStageFilter = 'ALL';
    selectedDegree = 'ALL';
    selectedState = 'ALL';
    selectedNationality = 'ALL';
    selectedReligion = 'ALL';
    selectedGender = 'ALL';
    selectedFeeCategory = 'ALL';
    selectedPaymentStatus = 'ALL';
    searchTerm = '';

    isLoading = true;
    errorMessage = '';
    wiredPayloadRef;

    @track rawPayload = {};
    @track showLeadModal = false;
    @track showAppModal = false;

    @track leadForm = {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        campus: 'Main Campus',
        program: 'B.Tech CS',
        degreeLevel: 'UG',
        indianState: 'Karnataka',
        nationalityType: 'Indian',
        gender: 'Female',
        religion: 'Hindu',
        leadSource: 'Web',
        score: 88
    };

    @track appForm = {
        studentName: '',
        campus: 'Main Campus',
        program: 'B.Tech CS',
        stage: 'Submitted',
        percentile: 86,
        feePaid: 120000
    };

    @wire(getDashboardData, {
        campus: '$selectedCampus',
        program: '$selectedProgram',
        intakeRound: '$selectedRound',
        leadSource: '$selectedSource',
        scholarshipFilter: '$selectedScholarship'
    })
    wiredDashboard(result) {
        this.wiredPayloadRef = result;
        if (result.data) {
            this.rawPayload = {
                ...result.data,
                recentApplications: Array.isArray(result.data.recentApplications)
                    ? result.data.recentApplications.filter((application) => application && typeof application === 'object')
                    : []
            };
            this.errorMessage = '';
            this.isLoading = false;
        } else if (result.error) {
            this.errorMessage = result.error.body?.message || 'Unable to load dashboard data from Salesforce.';
            this.isLoading = false;
        }
    }

    get isAdmissionsView() { return this.activeView === 'ADMISSIONS'; }
    get isCoursesView() { return this.activeView === 'COURSES'; }
    get isFeesView() { return this.activeView === 'FEES'; }

    get isAdmissionsTab() { return this.activeView === 'ADMISSIONS'; }
    get isCoursesTab() { return this.activeView === 'COURSES'; }
    get isFeesTab() { return this.activeView === 'FEES'; }

    get admissionsTabClass() { return this.isAdmissionsView ? 'btu-mode-btn btu-mode-active' : 'btu-mode-btn'; }
    get coursesTabClass() { return this.isCoursesView ? 'btu-mode-btn btu-mode-active' : 'btu-mode-btn'; }
    get feesTabClass() { return this.isFeesView ? 'btu-mode-btn btu-mode-active' : 'btu-mode-btn'; }

    get viewTitle() {
        if (this.isCoursesView) return 'Courses & Program Tracks';
        if (this.isFeesView) return 'Student Fees & Clearance';
        return 'BTU Student Lifecycle Dashboard';
    }

    get activeScopeLabel() {
        const parts = [];
        if (typeof this.selectedState === 'string' && this.selectedState !== 'ALL' && this.selectedState !== '[object Object]') {
            parts.push(this.selectedState);
        }
        if (this.selectedProgram !== 'ALL') parts.push(this.selectedProgram);
        if (this.selectedDegree !== 'ALL') parts.push(this.selectedDegree);
        if (this.selectedNationality !== 'ALL') parts.push(this.selectedNationality);
        if (this.selectedGender !== 'ALL') parts.push(this.selectedGender);
        if (this.selectedReligion !== 'ALL') parts.push(this.selectedReligion);
        if (this.selectedStageFilter !== 'ALL') parts.push(this.selectedStageFilter);
        return parts.length > 0 ? parts.join(' | ') : 'All Admissions & Leads';
    }

    get hasActiveFilters() {
        return this.activeFilterChips.length > 0;
    }

    get activeFilterChips() {
        const chips = [];
        if (this.selectedStageFilter !== 'ALL') chips.push({ key: 'stage', label: 'Stage: ' + this.selectedStageFilter });
        if (this.selectedProgram !== 'ALL') chips.push({ key: 'program', label: 'Course: ' + this.selectedProgram });
        if (this.selectedDegree !== 'ALL') chips.push({ key: 'degree', label: 'Degree: ' + this.selectedDegree });
        if (typeof this.selectedState === 'string' && this.selectedState !== 'ALL' && this.selectedState !== '[object Object]') {
            chips.push({ key: 'state', label: 'State: ' + this.selectedState });
        }
        if (this.selectedNationality !== 'ALL') chips.push({ key: 'nationality', label: 'Nationality: ' + this.selectedNationality });
        if (this.selectedReligion !== 'ALL') chips.push({ key: 'religion', label: 'Religion: ' + this.selectedReligion });
        if (this.selectedGender !== 'ALL') chips.push({ key: 'gender', label: 'Gender: ' + this.selectedGender });
        if (this.selectedCampus !== 'ALL') chips.push({ key: 'campus', label: 'Campus: ' + this.selectedCampus });
        if (this.selectedSource !== 'ALL') chips.push({ key: 'source', label: 'Source: ' + this.selectedSource });
        if (this.selectedRound !== 'ALL') chips.push({ key: 'round', label: 'Round: ' + this.selectedRound });
        if (this.selectedFeeCategory !== 'ALL') chips.push({ key: 'fee', label: 'Fee Head: ' + this.selectedFeeCategory });
        if (this.selectedPaymentStatus !== 'ALL') chips.push({ key: 'payment', label: 'Payment: ' + this.selectedPaymentStatus });
        if (this.searchTerm && this.searchTerm.trim().length > 0) chips.push({ key: 'search', label: 'Search: ' + this.searchTerm.trim() });
        return chips;
    }

    handleClearSingleFilter(e) {
        const k = e.currentTarget.dataset.filter;
        if (k === 'stage') this.selectedStageFilter = 'ALL';
        else if (k === 'program') this.selectedProgram = 'ALL';
        else if (k === 'degree') this.selectedDegree = 'ALL';
        else if (k === 'state') this.selectedState = 'ALL';
        else if (k === 'nationality') this.selectedNationality = 'ALL';
        else if (k === 'religion') this.selectedReligion = 'ALL';
        else if (k === 'gender') this.selectedGender = 'ALL';
        else if (k === 'campus') this.selectedCampus = 'ALL';
        else if (k === 'source') this.selectedSource = 'ALL';
        else if (k === 'round') this.selectedRound = 'ALL';
        else if (k === 'fee') this.selectedFeeCategory = 'ALL';
        else if (k === 'payment') this.selectedPaymentStatus = 'ALL';
        else if (k === 'search') this.searchTerm = '';
    }

    get hasData() {
        return !this.isLoading && !this.errorMessage && this.rawPayload && typeof this.rawPayload.totalEnquiries === 'number';
    }

    get rawStateMetrics() { return this.rawPayload.stateMetrics || []; }
    get rawFeeBreakdown() { return this.rawPayload.feeBreakdown || []; }
    get statusMetrics() { return this.rawPayload.statusMetrics || []; }

    get filteredRecordRows() {
        return this.filteredRecentApps.map((record, index) => {
            const name = String(record.applicantName || record.name || 'Student').trim();
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 60) || 'student';
            const idSeed = String(record.id || '').replace(/[^0-9]/g, '') || String(index + 1);
            const fallbackPhone = ('7000000000' + idSeed).slice(-10);
            return {
                ...record,
                recordType: record.leadSource === 'Application' ? 'Applicant' : 'Lead',
                religion: String(record.religion || '').trim() || 'Unspecified',
                email: String(record.email || '').trim() || `${slug}.${String(record.id || index + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15) || 'record'}@btu2027.edu.in`,
                phone: String(record.phone || '').trim() || fallbackPhone
            };
        });
    }

    get hasFilteredRecords() {
        return this.filteredRecordRows.length > 0;
    }

    get filteredRecentApps() {
        const list = Array.isArray(this.rawPayload.recentApplications) ? this.rawPayload.recentApplications : [];
        const q = (this.searchTerm || '').trim().toLowerCase();

        const baseFiltered = list.filter((r) => {
                if (!r) return false;
                if (this.selectedStageFilter !== 'ALL' && r.status !== this.selectedStageFilter) return false;
                if (this.selectedProgram !== 'ALL' && r.program !== this.selectedProgram) return false;
                if (this.selectedDegree !== 'ALL' && r.degreeLevel !== this.selectedDegree) return false;
                if (typeof this.selectedState === 'string' && this.selectedState !== 'ALL' && this.selectedState !== '[object Object]' && r.indianState !== this.selectedState) return false;
                if (this.selectedNationality !== 'ALL' && r.nationalityType !== this.selectedNationality) return false;
                const religion = String(r.religion || '').trim() || 'Unspecified';
                if (this.selectedReligion !== 'ALL' && religion !== this.selectedReligion) return false;
                if (this.selectedGender !== 'ALL' && r.gender !== this.selectedGender) return false;
                if (this.selectedCampus !== 'ALL' && r.campus !== this.selectedCampus) return false;
                if (this.selectedSource !== 'ALL' && r.leadSource !== this.selectedSource) return false;
                if (this.selectedRound !== 'ALL' && r.intakeRound !== this.selectedRound) return false;

                if (this.selectedPaymentStatus !== 'ALL') {
                    const paid = Number(r.feePaid) > 0;
                    if (this.selectedPaymentStatus === 'Paid' && !paid) return false;
                    if (this.selectedPaymentStatus === 'Not Paid' && paid) return false;
                }

                if (this.selectedFeeCategory !== 'ALL') {
                    if (this.selectedFeeCategory === 'college' && !(Number(r.collegeFeePaid) > 0)) return false;
                    if (this.selectedFeeCategory === 'hostel' && !(Number(r.hostelFeePaid) > 0)) return false;
                    if (this.selectedFeeCategory === 'library' && !(Number(r.libraryFeePaid) > 0)) return false;
                    if (this.selectedFeeCategory === 'exam' && !(Number(r.examFeePaid) > 0)) return false;
                }

                if (q) {
                    const hay = [
                        (r && r.applicantName), r.status, r.program, r.degreeLevel,
                        r.indianState, r.nationalityType, r.campus, r.religion, r.gender
                    ].join(' ').toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            });

        return this.applyExtraRecordFilters(baseFiltered)
            .slice(0, 1200)
            .map((r) => ({
                ...r,
                recordUrl: '/' + r.id
            }));
    }

    get hasRegistryRows() { return this.filteredRecentApps.length > 0; }

    get totalLeads() { return Number(this.rawPayload.totalLeads || 0); }
    get totalAccounts() { return Number(this.rawPayload.totalAccounts || 0); }
    get totalLeadsAndAccounts() { return this.totalLeads + this.totalAccounts; }

    get totalEnquiries() {
        if (!this.hasActiveFilters) return Number(this.rawPayload.totalEnquiries || 0);
        return this.filteredRecentApps.filter((r) => r.leadSource !== 'Application').length || this.filteredRecentApps.length;
    }

    get totalApplications() {
        if (!this.hasActiveFilters) return Number(this.rawPayload.totalApplications || 0);
        return this.filteredRecentApps.length;
    }

    get enrolledCount() {
        if (!this.hasActiveFilters) return Number(this.rawPayload.enrolledCount || 0);
        return this.filteredRecentApps.filter((r) => r.status === 'Enrolled' || r.status === '1st Installment Fee Paid').length;
    }

    get admittedCount() {
        if (!this.hasActiveFilters) return Number(this.rawPayload.admittedCount || 0);
        return this.filteredRecentApps.filter((r) =>
            ['Offers Sent', 'Offers Accepted', 'Admitted', 'Enrolled', '1st Installment Fee Paid'].includes(r.status)
        ).length;
    }

    get avgPercentile() {
        const scores = this.filteredRecentApps.map((r) => Number(r.percentile) || 0).filter((n) => n > 0);
        if (scores.length === 0) return Number(this.rawPayload.avgPercentile || 0).toFixed(1);
        return (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
    }

    get openTasksCount() { return Number(this.rawPayload.openTasksCount || 0); }

    get conversionRatio() {
        const enq = this.totalEnquiries;
        return enq ? ((this.totalApplications / enq) * 100).toFixed(1) : '0.0';
    }

    get yieldRate() {
        const adm = this.admittedCount;
        return adm ? ((this.enrolledCount / adm) * 100).toFixed(1) : '0.0';
    }

    get formattedTuition() {
        const total = this.filteredRecentApps.reduce((sum, r) => sum + (Number(r.feePaid) || 0), 0);
        if (total >= 10000000) return 'INR ' + (total / 10000000).toFixed(2) + ' Cr';
        if (total >= 100000) return 'INR ' + (total / 100000).toFixed(2) + ' L';
        return 'INR ' + total.toLocaleString('en-IN');
    }

    get nationalityCards() {
        const counts = {};
        for (const r of this.filteredRecentApps) {
            const k = r.nationalityType || 'Indian';
            counts[k] = (counts[k] || 0) + 1;
        }
        const total = Math.max(1, this.filteredRecentApps.length);
        const maxVal = Math.max(counts.Indian || 0, counts.NRI || 0, 1);
        return ['Indian', 'NRI'].map((label) => {
            const count = counts[label] || 0;
            const sharePercent = (((count / total) * 100) || 0).toFixed(1);
            const pctWidth = Math.max(6, Math.round((count / maxVal) * 100));
            return {
                label,
                count,
                sharePercent,
                barStyle: `width:${pctWidth}%;`,
                cardClass: this.selectedNationality === label ? 'btu-split-box btu-split-active' : 'btu-split-box'
            };
        });
    }

    get campusCards() {
        const map = {};
        for (const r of this.filteredRecentApps) {
            const k = r.campus || 'Unspecified';
            map[k] = (map[k] || 0) + 1;
        }
        const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
        const total = Math.max(1, this.filteredRecentApps.length);
        const maxVal = Math.max(...entries.map((e) => e[1]), 1);
        return entries.map(([label, count]) => ({
            label,
            count,
            sharePercent: (((count / total) * 100) || 0).toFixed(1),
            barStyle: `width:${Math.max(6, Math.round((count / maxVal) * 100))}%;`
        }));
    }

get genderBaseRecords() {
    return this.getDemographicBaseRecords('gender');
}

get religionBaseRecords() {
    return this.getDemographicBaseRecords('religion');
}

get sourceBaseRecords() {
    return this.getDemographicBaseRecords('source');
}

getDemographicBaseRecords(excludedDimension) {
    const list = Array.isArray(this.rawPayload.recentApplications) ? this.rawPayload.recentApplications : [];
    const q = (this.searchTerm || '').trim().toLowerCase();

    return list.filter((r) => {
        if (!r) return false;
        if (this.selectedStageFilter !== 'ALL' && r.status !== this.selectedStageFilter) return false;
        if (this.selectedProgram !== 'ALL' && r.program !== this.selectedProgram) return false;
        if (this.selectedDegree !== 'ALL' && r.degreeLevel !== this.selectedDegree) return false;
        if (typeof this.selectedState === 'string' && this.selectedState !== 'ALL' && this.selectedState !== '[object Object]' && r.indianState !== this.selectedState) return false;
        if (this.selectedNationality !== 'ALL' && r.nationalityType !== this.selectedNationality) return false;
        const religion = String(r.religion || '').trim() || 'Unspecified';
        if (excludedDimension !== 'religion' && this.selectedReligion !== 'ALL' && religion !== this.selectedReligion) return false;
        if (excludedDimension !== 'gender' && this.selectedGender !== 'ALL' && r.gender !== this.selectedGender) return false;
        if (this.selectedCampus !== 'ALL' && r.campus !== this.selectedCampus) return false;
        if (excludedDimension !== 'source' && this.selectedSource !== 'ALL' && r.leadSource !== this.selectedSource) return false;
        if (this.selectedRound !== 'ALL' && r.intakeRound !== this.selectedRound) return false;

        if (this.selectedPaymentStatus !== 'ALL') {
            const paid = Number(r.feePaid) > 0;
            if (this.selectedPaymentStatus === 'Paid' && !paid) return false;
            if (this.selectedPaymentStatus === 'Not Paid' && paid) return false;
        }

        if (this.selectedFeeCategory !== 'ALL') {
            if (this.selectedFeeCategory === 'college' && !(Number(r.collegeFeePaid) > 0)) return false;
            if (this.selectedFeeCategory === 'hostel' && !(Number(r.hostelFeePaid) > 0)) return false;
            if (this.selectedFeeCategory === 'library' && !(Number(r.libraryFeePaid) > 0)) return false;
            if (this.selectedFeeCategory === 'exam' && !(Number(r.examFeePaid) > 0)) return false;
        }

        if (q) {
            const hay = [
                (r && r.applicantName), r.status, r.program, r.degreeLevel,
                r.indianState, r.nationalityType, r.campus, r.religion, r.gender
            ].join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });
}

get genderTotalCount() {
    return this.genderBaseRecords.length;
}

get religionTotalCount() {
    return this.religionBaseRecords.length;
}

get genderDonutSegments() {
    const spec = [
        { value: 'Male', label: 'Male', color: '#007BFF' },
        { value: 'Female', label: 'Female', color: '#6F42C1' },
        { value: 'Not Prefer to Say', label: 'Not Prefer to Say', color: '#00CCCC' },
        { value: 'Other', label: 'Other', color: '#17A2B8' }
    ];
    const counts = {};
    for (const r of this.genderBaseRecords) {
        const rawG = String(r.gender || '').trim();
        const normG = rawG.toLowerCase() === 'not prefer to say'
            ? 'Not Prefer to Say'
            : (['Male', 'Female', 'Not Prefer to Say', 'Other'].includes(rawG) ? rawG : 'Other');
        counts[normG] = (counts[normG] || 0) + 1;
    }
    const total = Math.max(1, Object.values(counts).reduce((a, b) => a + b, 0));
    const circumference = 2 * Math.PI * 52;
    let offsetAcc = 0;

    return spec.map((item) => {
        const count = counts[item.value] || 0;
        const fraction = count / total;
        const segLen = fraction * circumference;
        const dashArray = segLen.toFixed(2) + ' ' + circumference.toFixed(2);
        const dashOffset = (-offsetAcc).toFixed(2);
        offsetAcc += segLen;
        const sharePercent = (fraction * 100).toFixed(1);
        const isActive = this.selectedGender === item.value;
        return {
            value: item.value,
            label: item.label,
            count,
            sharePercent,
            color: item.color,
            dashArray,
            dashOffset,
            swatchStyle: 'background:' + item.color + ';',
            legendClass: isActive ? 'btu-legend-row btu-legend-active' : 'btu-legend-row'
        };
    });
}

get religionDonutSegments() {
    const palette = ['#f97316', '#10b981', '#3b82f6', '#a855f7', '#eab308', '#14b8a6', '#64748b', '#ec4899'];
    const counts = {};
    for (const r of this.religionBaseRecords) {
        const religion = String(r.religion || '').trim() || 'Unspecified';
        counts[religion] = (counts[religion] || 0) + 1;
    }

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const total = Math.max(1, this.religionTotalCount);
    const circumference = 2 * Math.PI * 52;
    let offsetAcc = 0;

    return entries.map(([label, count], index) => {
        const color = palette[index % palette.length];
        const fraction = count / total;
        const segLen = fraction * circumference;
        const dashArray = segLen.toFixed(2) + ' ' + circumference.toFixed(2);
        const dashOffset = (-offsetAcc).toFixed(2);
        offsetAcc += segLen;
        const sharePercent = (fraction * 100).toFixed(1);
        return {
            value: label,
            label,
            count,
            sharePercent,
            color,
            dashArray,
            dashOffset,
            swatchStyle: 'background:' + color + ';',
            legendClass: this.selectedReligion === label ? 'btu-legend-row btu-legend-active' : 'btu-legend-row'
        };
    });
}

get sourceTotalCount() {
    return this.sourceBaseRecords.length;
}

get sourceDonutSegments() {
    const palette = ['#007BFF', '#6F42C1', '#00CCCC', '#17A2B8', '#f97316', '#10b981', '#eab308', '#ec4899'];
    const counts = {};
    for (const r of this.sourceBaseRecords) {
        const source = String(r.leadSource || '').trim() || 'Unspecified';
        counts[source] = (counts[source] || 0) + 1;
    }

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const total = Math.max(1, entries.reduce((sum, entry) => sum + entry[1], 0));
    const circumference = 2 * Math.PI * 52;
    let offsetAcc = 0;

    return entries.map(([label, count], index) => {
        const fraction = count / total;
        const segLen = fraction * circumference;
        const dashArray = segLen.toFixed(2) + ' ' + circumference.toFixed(2);
        const dashOffset = (-offsetAcc).toFixed(2);
        offsetAcc += segLen;
        const color = palette[index % palette.length];
        const isActive = this.selectedSource === label;
        return {
            value: label,
            label,
            count,
            sharePercent: (fraction * 100).toFixed(1),
            color,
            dashArray,
            dashOffset,
            swatchStyle: 'background:' + color + ';',
            legendClass: isActive ? 'btu-legend-row btu-legend-active' : 'btu-legend-row'
        };
    });
}

    get genderFilterPills() {
        return this.genderDonutSegments.map((seg) => ({
            value: seg.value,
            label: seg.label,
            count: seg.count,
            chipClass: this.selectedGender === seg.value ? 'btu-pill btu-pill-active' : 'btu-pill'
        }));
    }

    get religionFilterPills() {
        return this.religionDonutSegments.map((seg) => ({
            value: seg.value,
            label: seg.label,
            count: seg.count,
            chipClass: this.selectedReligion === seg.value ? 'btu-pill btu-pill-active' : 'btu-pill'
        }));
    }

    get sourceFilterPills() {
        return this.sourceDonutSegments.map((seg) => ({
            value: seg.value,
            label: seg.label,
            count: seg.count,
            chipClass: this.selectedSource === seg.value ? 'btu-pill btu-pill-active' : 'btu-pill'
        }));
    }

    get feeCards() {
        const base = this.rawFeeBreakdown || [];
        const maxPaid = Math.max(...base.map((f) => Number(f.paidCount) || 0), 1);
        return base.map((f) => {
            const paid = Number(f.paidCount) || 0;
            const unpaid = Number(f.unpaidCount) || 0;
            const amt = Number(f.paidAmount) || 0;
            const isSel = this.selectedFeeCategory === f.feeKey;
            return {
                ...f,
                paidCount: paid,
                unpaidCount: unpaid,
                formattedAmt: 'INR ' + amt.toLocaleString('en-IN'),
                paidBarStyle: `width:${Math.max(6, Math.round((paid / maxPaid) * 100))}%;`,
                cardClass: isSel ? 'fee-card fee-card-selected' : 'fee-card'
            };
        });
    }

    get courseCards() {
        const map = {};
        for (const r of this.filteredRecentApps) {
            const k = r.program || 'Unspecified';
            if (!map[k]) map[k] = { count: 0, amt: 0, scoreSum: 0, scoreCnt: 0 };
            map[k].count += 1;
            map[k].amt += Number(r.feePaid) || 0;
            const sc = Number(r.percentile) || 0;
            if (sc > 0) {
                map[k].scoreSum += sc;
                map[k].scoreCnt += 1;
            }
        }
        const total = Math.max(1, this.filteredRecentApps.length);
        return Object.entries(map)
            .sort((a, b) => b[1].count - a[1].count)
            .map(([label, d]) => ({
                label,
                count: d.count,
                sharePercent: (((d.count / total) * 100) || 0).toFixed(1),
                avgScore: d.scoreCnt > 0 ? (d.scoreSum / d.scoreCnt).toFixed(1) : '0.0',
                formattedAmount: 'INR ' + Number(d.amt).toLocaleString('en-IN'),
                barStyle: `width:${Math.max(6, Math.round(((d.count / total) * 100) || 0))}%;`
            }));
    }

    get courseScoreBars() {
        const list = this.courseCards || [];
        const maxScore = Math.max(...list.map((c) => Number(c.avgScore) || 0), 100);
        return list.map((c) => {
            const sc = Number(c.avgScore) || 0;
            return {
                ...c,
                scoreBarStyle: `width:${Math.max(6, Math.round((sc / maxScore) * 100))}%;`
            };
        });
    }

    get paidTotalCount() {
        return (this.filteredRecentApps || []).filter((r) => Number(r.feePaid) > 0).length;
    }

    get unpaidTotalCount() {
        return (this.filteredRecentApps || []).filter((r) => !(Number(r.feePaid) > 0)).length;
    }

    get paidSharePercent() {
        const total = Math.max(1, (this.filteredRecentApps || []).length);
        return (((this.paidTotalCount / total) * 100) || 0).toFixed(1);
    }

    get unpaidSharePercent() {
        const total = Math.max(1, (this.filteredRecentApps || []).length);
        return (((this.unpaidTotalCount / total) * 100) || 0).toFixed(1);
    }

    get paidBarStyle() {
        return `width:${Math.max(6, Math.round(Number(this.paidSharePercent) || 0))}%;`;
    }

    get unpaidBarStyle() {
        return `width:${Math.max(6, Math.round(Number(this.unpaidSharePercent) || 0))}%;`;
    }

    get stageFilterOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            if (r.status) set.add(r.status);
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All Stages' : v, value: v }));
    }

    get programOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            if (r.program) set.add(r.program);
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All Courses' : v, value: v }));
    }

    get degreeOptions() {
        return [
            { label: 'All Degrees', value: 'ALL' },
            { label: 'UG', value: 'UG' },
            { label: 'PG', value: 'PG' },
            { label: 'PhD', value: 'PhD' }
        ];
    }

    get stateOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            if (r.indianState) set.add(r.indianState);
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All States' : v, value: v }));
    }

    get nationalityOptions() {
        return [
            { label: 'Indian & NRI', value: 'ALL' },
            { label: 'Indian', value: 'Indian' },
            { label: 'NRI', value: 'NRI' }
        ];
    }

    get religionOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            set.add(String(r.religion || '').trim() || 'Unspecified');
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All Religions' : v, value: v }));
    }

    get genderOptions() {
        return [
            { label: 'All Genders', value: 'ALL' },
            { label: 'Male', value: 'Male' },
            { label: 'Female', value: 'Female' },
            { label: 'Not Prefer to Say', value: 'Not Prefer to Say' },
            { label: 'Other', value: 'Other' }
        ];
    }

    get campusOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            if (r.campus) set.add(r.campus);
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All Campuses' : v, value: v }));
    }

    get sourceOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            if (r.leadSource) set.add(r.leadSource);
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All Sources' : v, value: v }));
    }

    get roundOptions() {
        const set = new Set(['ALL']);
        for (const r of (this.rawPayload.recentApplications || [])) {
            if (r.intakeRound) set.add(r.intakeRound);
        }
        return Array.from(set).map((v) => ({ label: v === 'ALL' ? 'All Rounds' : v, value: v }));
    }

    get feeCategoryOptions() {
        return [
            { label: 'All Fee Heads', value: 'ALL' },
            { label: 'College Fee', value: 'college' },
            { label: 'Hostel Fee', value: 'hostel' },
            { label: 'Library Fee', value: 'library' },
            { label: 'Exam Fee', value: 'exam' }
        ];
    }

    get paymentStatusOptions() {
        return [
            { label: 'Paid & Not Paid', value: 'ALL' },
            { label: 'Paid', value: 'Paid' },
            { label: 'Not Paid', value: 'Not Paid' }
        ];
    }

    get modalProgramOptions() { return this.programOptions.filter((o) => o.value !== 'ALL'); }
    get modalDegreeOptions() { return this.degreeOptions.filter((o) => o.value !== 'ALL'); }
    get modalStateOptions() { return this.stateOptions.filter((o) => o.value !== 'ALL'); }
    get modalNationalityOptions() { return this.nationalityOptions.filter((o) => o.value !== 'ALL'); }
    get modalGenderOptions() { return this.genderOptions.filter((o) => o.value !== 'ALL'); }
    get modalReligionOptions() { return this.religionOptions.filter((o) => o.value !== 'ALL'); }
    get modalStageOptions() {
        return [
            { label: 'Submitted', value: 'Submitted' },
            { label: 'Interview', value: 'Interview' },
            { label: 'Merit List', value: 'Merit List' },
            { label: 'Offers Sent', value: 'Offers Sent' },
            { label: 'Offers Accepted', value: 'Offers Accepted' },
            { label: 'Enrolled', value: 'Enrolled' }
        ];
    }

    handleSwitchView(e) {
        const el = e.currentTarget?.dataset?.view
            ? e.currentTarget
            : (e.target?.closest ? e.target.closest('[data-view]') : null);
        const v = el?.dataset?.view || e.target?.dataset?.view;
        if (v) {
            this.activeView = v;
        }
    }

    handleStageFilterChange(e) { this.selectedStageFilter = e.detail.value; }
    handleProgramChange(e) { this.selectedProgram = e.detail.value; }
    handleDegreeChange(e) { this.selectedDegree = e.detail.value; }
    handleStateChange(e) { this.selectedState = e.detail.value; }
    handleNationalityChange(e) { this.selectedNationality = e.detail.value; }
    handleReligionChange(e) { this.selectedReligion = e.detail.value; }
    handleGenderChange(e) { this.selectedGender = e.detail.value; }
    handleCampusChange(e) { this.selectedCampus = e.detail.value; }
    handleSourceChange(e) { this.selectedSource = e.detail.value; }
    handleRoundChange(e) { this.selectedRound = e.detail.value; }
    handleFeeCategoryChange(e) { this.selectedFeeCategory = e.detail.value; }
    handlePaymentStatusChange(e) { this.selectedPaymentStatus = e.detail.value; }
    handleSearchChange(e) { this.searchTerm = e.detail.value || ''; }

    handleNationalityBarClick(e) {
        const n = e.currentTarget.dataset.nat;
        if (n) this.selectedNationality = this.selectedNationality === n ? 'ALL' : n;
    }
    handleCampusBarClick(e) {
        const c = e.currentTarget.dataset.campus;
        if (c) this.selectedCampus = this.selectedCampus === c ? 'ALL' : c;
    }
    handleGenderPillClick(e) {
        const g = e.currentTarget.dataset.gender;
        if (g) this.selectedGender = this.selectedGender === g ? 'ALL' : g;
    }
    handleReligionPillClick(e) {
        const religion = e.currentTarget.dataset.religion;
        if (religion) this.selectedReligion = this.selectedReligion === religion ? 'ALL' : religion;
    }
    handleSourcePillClick(e) {
        const source = e.currentTarget.dataset.source;
        if (source) this.selectedSource = this.selectedSource === source ? 'ALL' : source;
    }
    handleCourseRowClick(e) {
        const p = e.currentTarget.dataset.program;
        if (p) this.selectedProgram = this.selectedProgram === p ? 'ALL' : p;
    }
    handleFeeCardClick(e) {
        const fk = e.currentTarget.dataset.fee;
        if (fk) this.selectedFeeCategory = this.selectedFeeCategory === fk ? 'ALL' : fk;
    }
    handleMapStateEvent(e) {
        const raw = e?.detail?.stateName ?? e?.detail?.state ?? e?.detail;
        const st = typeof raw === 'string' ? raw.trim() : (raw?.label || raw?.name || '');
        if (!st || st === '[object Object]') {
            this.selectedState = 'ALL';
            return;
        }
        this.selectedState = this.selectedState === st ? 'ALL' : st;
    }
    handleClearState() { this.selectedState = 'ALL'; }

    handleResetAll() {
        this.selectedCampus = 'ALL';
        this.selectedProgram = 'ALL';
        this.selectedRound = 'ALL';
        this.selectedSource = 'ALL';
        this.selectedScholarship = 'ALL';
        this.selectedStageFilter = 'ALL';
        this.selectedDegree = 'ALL';
        this.selectedState = 'ALL';
        this.selectedNationality = 'ALL';
        this.selectedReligion = 'ALL';
        this.selectedGender = 'ALL';
        this.selectedFeeCategory = 'ALL';
        this.selectedPaymentStatus = 'ALL';
        this.searchTerm = '';
    }

    handleRefresh() {
        this.isLoading = true;
        const refreshPromise = fillMissingContactDetails()
            .catch(() => 0)
            .then(() => (this.wiredPayloadRef ? refreshApex(this.wiredPayloadRef) : Promise.resolve()));
        refreshPromise.finally(() => {
            this.isLoading = false;
        });
    }

    openLeadModal() { this.showLeadModal = true; }
    openAppModal() { this.showAppModal = true; }
    closeModals() { this.showLeadModal = false; this.showAppModal = false; }

    handleLeadInput(e) {
        const f = e.currentTarget.dataset.field;
        if (f) this.leadForm = { ...this.leadForm, [f]: e.detail.value };
    }

    handleAppInput(e) {
        const f = e.currentTarget.dataset.field;
        if (f) this.appForm = { ...this.appForm, [f]: e.detail.value };
    }

    submitQuickLead() {
        createQuickLead({
            firstName: this.leadForm.firstName,
            lastName: this.leadForm.lastName,
            email: this.leadForm.email,
            phone: this.leadForm.phone,
            campus: this.leadForm.campus,
            program: this.leadForm.program,
            source: this.leadForm.leadSource,
            score: Number(this.leadForm.score) || 85
        })
            .then(() => {
                this.closeModals();
                this.dispatchEvent(new ShowToastEvent({ title: 'Lead Created', message: 'Saved to Salesforce.', variant: 'success' }));
                this.handleRefresh();
            })
            .catch((err) => {
                this.dispatchEvent(new ShowToastEvent({ title: 'Error', message: err.body?.message || 'Could not create lead.', variant: 'error' }));
            });
    }

    submitQuickApp() {
        createQuickApplication({
            studentName: this.appForm.studentName,
            campus: this.appForm.campus,
            program: this.appForm.program,
            stage: this.appForm.stage,
            percentile: Number(this.appForm.percentile) || 85,
            feePaid: Number(this.appForm.feePaid) || 0
        })
            .then(() => {
                this.closeModals();
                this.dispatchEvent(new ShowToastEvent({ title: 'Application Created', message: 'Saved to Salesforce.', variant: 'success' }));
                this.handleRefresh();
            })
            .catch((err) => {
                this.dispatchEvent(new ShowToastEvent({ title: 'Error', message: err.body?.message || 'Could not create application.', variant: 'error' }));
            });
    }

    triggerCsvImport() {
        const inp = this.template.querySelector('input[type="file"].btu-hidden-file');
        if (inp) inp.click();
    }

    handleCsvFileChange(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const text = String(reader.result || '');
            const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
            if (lines.length < 2) return;
            const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
            const rows = [];
            for (let i = 1; i < lines.length; i++) {
                const cols = lines[i].split(',').map((c) => c.trim());
                const rec = {};
                headers.forEach((h, idx) => { rec[h] = cols[idx] || ''; });
                rows.push({
                    firstName: rec.firstname || rec.first_name || 'Student',
                    lastName: rec.lastname || rec.last_name || 'Applicant',
                    email: rec.email || '',
                    phone: rec.phone || '',
                    campus: rec.campus || 'Main Campus',
                    program: rec.program || rec.course || 'B.Tech CS',
                    degreeLevel: rec.degree || rec.degree_level || 'UG',
                    indianState: rec.state || rec.indian_state || 'Karnataka',
                    nationalityType: rec.nationality || 'Indian',
                    gender: rec.gender || 'Female',
                    religion: rec.religion || 'Hindu',
                    leadSource: rec.source || 'CSV Import',
                    score: Number(rec.score) || 82
                });
            }
            importLeadsCsv({ records: rows })
                .then((cnt) => {
                    this.dispatchEvent(new ShowToastEvent({ title: 'CSV Imported', message: `${cnt} records imported.`, variant: 'success' }));
                    this.handleRefresh();
                })
                .catch((err) => {
                    this.dispatchEvent(new ShowToastEvent({ title: 'Import Failed', message: err.body?.message || 'CSV import error.', variant: 'error' }));
                });
        };
        reader.readAsText(file);
        e.target.value = '';
    }

    handleExportCsv() {
        const rowsData = this.filteredRecentApps || [];
        const cols = ['Applicant', 'Stage', 'Course', 'Degree', 'State', 'Nationality', 'Campus', 'Religion', 'Gender', 'Payment'];
        const lines = [cols.join(',')];
        for (const r of rowsData) {
            const vals = [
                (r && r.applicantName), r.status, r.program, r.degreeLevel,
                r.indianState, r.nationalityType, r.campus, r.religion, r.gender, r.feeStatusSummary
            ].map((v) => '"' + String(v || '').replace(/"/g, '""') + '"');
            lines.push(vals.join(','));
        }
        const csvContent = lines.join('\n');
        try {
            const encodedUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent);
            const link = document.createElement('a');
            link.setAttribute('href', encodedUri);
            link.setAttribute('download', 'btu-admissions-workspace.csv');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            this.dispatchEvent(new ShowToastEvent({
                title: 'Export Ready',
                message: `Exported ${rowsData.length} rows to CSV.`,
                variant: 'success'
            }));
        } catch (err) {
            this.dispatchEvent(new ShowToastEvent({
                title: 'Export Notice',
                message: 'Browser blocked automatic download. Check popup/download settings.',
                variant: 'warning'
            }));
        }
    }
    formatInrShort(amount) {
        const num = Number(amount) || 0;
        if (Math.abs(num) >= 10000000) {
            return 'INR ' + (num / 10000000).toFixed(2) + ' Cr';
        }
        if (Math.abs(num) >= 100000) {
            return 'INR ' + (num / 100000).toFixed(2) + ' L';
        }
        return 'INR ' + Math.round(num).toLocaleString('en-IN');
    }

    deriveFeeRecords() {
        const rows = Array.isArray(this.filteredRecentApps) ? this.filteredRecentApps : [];
        const base = Array.isArray(this.rawPayload?.recentApplications) ? this.rawPayload.recentApplications : [];
        const source = rows.length > 0 ? rows : base;
        const categories = ['Tuition Fee', 'Application Fee', '1st Installment Fee', 'Hostel & Campus Fee'];

        return source.filter(Boolean).map((r, idx) => {
            const rawType = String(r.feeType || r.Fee_Type__c || r.category || '').trim();
            const stageText = String(r.status || r.stage || '').toLowerCase();
            const feeType = rawType || (
                stageText.includes('application fee') ? 'Application Fee'
                : stageText.includes('installment') ? '1st Installment Fee'
                : stageText.includes('enrolled') || stageText.includes('offer') ? 'Tuition Fee'
                : categories[idx % categories.length]
            );

            const explicitPaidFlag = r.isFeePaid ?? r.feePaid ?? r.paid;
            const rawStatus = String(r.paymentStatus || r.feeStatus || '').trim().toLowerCase();
            const isPaid = typeof explicitPaidFlag === 'boolean'
                ? explicitPaidFlag
                : (
                    rawStatus.includes('paid') && !rawStatus.includes('not') && !rawStatus.includes('unpaid')
                ) || stageText.includes('enrolled') || stageText.includes('fee paid') || stageText.includes('offers accepted');

            const explicitAmt = Number(r.feeAmount ?? r.amount ?? r.tuitionFee ?? 0);
            const fallbackAmt = feeType === 'Application Fee' ? 2500
                : feeType === '1st Installment Fee' ? 65000
                : feeType === 'Hostel & Campus Fee' ? 85000
                : 145000;
            const amount = explicitAmt > 0 ? explicitAmt : fallbackAmt;

            return {
                ...r,
                _feeType: feeType,
                _paymentStatus: isPaid ? 'Paid' : 'Not Paid',
                _feeAmount: amount
            };
        });
    }

    get studentFeesClearance() {
        const allFeeRows = this.deriveFeeRecords();
        const typeFilter = String(this.selectedFeeTypeFilter || 'ALL').trim();
        const statusFilter = String(this.selectedPaymentStatusFilter || 'ALL').trim();

        const typeScoped = typeFilter === 'ALL'
            ? allFeeRows
            : allFeeRows.filter((item) => item._feeType.toLowerCase() === typeFilter.toLowerCase());

        const filteredRows = statusFilter === 'ALL'
            ? typeScoped
            : typeScoped.filter((item) => item._paymentStatus.toLowerCase() === statusFilter.toLowerCase());

        let collectedAmount = 0;
        let outstandingAmount = 0;
        let paidCount = 0;
        let unpaidCount = 0;

        for (const item of typeScoped) {
            if (item._paymentStatus === 'Paid') {
                collectedAmount += item._feeAmount;
                paidCount++;
            } else {
                outstandingAmount += item._feeAmount;
                unpaidCount++;
            }
        }

        const totalAmount = collectedAmount + outstandingAmount;
        const collectionPct = totalAmount > 0 ? ((collectedAmount / totalAmount) * 100).toFixed(1) : '0.0';

        const countTotal = Math.max(1, paidCount + unpaidCount);
        const radius = 42;
        const circumference = Number((2 * Math.PI * radius).toFixed(2));
        const paidDash = Number(((paidCount / countTotal) * circumference).toFixed(2));
        const unpaidDash = Number(((unpaidCount / countTotal) * circumference).toFixed(2));
        const unpaidOffset = Number((-paidDash).toFixed(2));

        const catTotals = {};
        for (const item of allFeeRows) {
            if (!catTotals[item._feeType]) {
                catTotals[item._feeType] = { feeType: item._feeType, amount: 0, count: 0 };
            }
            catTotals[item._feeType].amount += item._feeAmount;
            catTotals[item._feeType].count += 1;
        }

        const catEntries = Object.values(catTotals).sort((a, b) => b.amount - a.amount);
        const maxCatAmt = Math.max(...catEntries.map((c) => c.amount), 1);
        const grandCatAmt = Math.max(1, catEntries.reduce((acc, c) => acc + c.amount, 0));

        const feeCategoryBars = catEntries.map((c) => {
            const pctWidth = Math.max(6, Math.round((c.amount / maxCatAmt) * 100));
            const sharePct = ((c.amount / grandCatAmt) * 100).toFixed(1);
            return {
                feeType: c.feeType,
                count: c.count,
                amountLabel: this.formatInrShort(c.amount),
                sharePct,
                barStyle: 'width:' + pctWidth + '%;'
            };
        });

        return {
            matchedCount: filteredRows.length,
            collectedLabel: this.formatInrShort(collectedAmount),
            outstandingLabel: this.formatInrShort(outstandingAmount),
            collectionPct,
            paidCount,
            unpaidCount,
            paidPct: (((paidCount / countTotal) * 100) || 0).toFixed(1),
            unpaidPct: (((unpaidCount / countTotal) * 100) || 0).toFixed(1),
            paidDashArray: `${paidDash} ${circumference}`,
            unpaidDashArray: `${unpaidDash} ${circumference}`,
            unpaidDashOffset: unpaidOffset,
            paidBtnClass: statusFilter === 'Paid' ? 'btu-filter-chip btu-filter-chip-active' : 'btu-filter-chip',
            unpaidBtnClass: statusFilter === 'Not Paid' ? 'btu-filter-chip btu-filter-chip-active' : 'btu-filter-chip',
            allStatusBtnClass: statusFilter === 'ALL' ? 'btu-filter-chip btu-filter-chip-active' : 'btu-filter-chip',
            selectedFeeTypeFilter: typeFilter,
            selectedPaymentStatusFilter: statusFilter,
            feeCategoryBars
        };
    }

    handlePaymentStatusClick(event) {
        const status = String(event.currentTarget?.dataset?.status || 'ALL').trim();
        if (status === 'ALL') {
            this.selectedPaymentStatusFilter = 'ALL';
            return;
        }
        this.selectedPaymentStatusFilter = this.selectedPaymentStatusFilter === status ? 'ALL' : status;
    }

    handleFeeCategoryClick(event) {
        const feeType = String(event.currentTarget?.dataset?.feetype || '').trim();
        if (!feeType) return;
        this.selectedFeeTypeFilter = this.selectedFeeTypeFilter === feeType ? 'ALL' : feeType;
    }

    handleResetFeeFilters() {
        this.selectedPaymentStatusFilter = 'ALL';
        this.selectedFeeTypeFilter = 'ALL';
    }
    handleCourseFilterChange(event) {
        this.selectedCourseFilter = String(event.target?.value || event.currentTarget?.dataset?.course || 'ALL').trim() || 'ALL';
    }

    clearExtraFilters() {
        this.selectedDegreeFilter = 'ALL';
        this.selectedCourseFilter = 'ALL';
        this.selectedPaymentStatusFilter = 'ALL';
        this.selectedFeeTypeFilter = 'ALL';
    }
    applyExtraRecordFilters(rows) {
        const list = Array.isArray(rows) ? rows : [];
        const degFilter = String(this.selectedDegreeFilter || 'ALL').trim();
        const crsFilter = String(this.selectedCourseFilter || 'ALL').trim();
        const feeTypeFilter = String(this.selectedFeeTypeFilter || 'ALL').trim();
        const payStatusFilter = String(this.selectedPaymentStatusFilter || 'ALL').trim();

        return list.filter((r, idx) => {
            if (!r) return false;
            if (degFilter !== 'ALL') {
                const rowDeg = String(r.degree || r.Degree || r.degreeLevel || '').trim();
                if (rowDeg.toLowerCase() !== degFilter.toLowerCase()) return false;
            }
            if (crsFilter !== 'ALL') {
                const rowCrs = String(r.program || r.course || r.Course || '').trim();
                if (rowCrs.toLowerCase() !== crsFilter.toLowerCase()) return false;
            }
            if (feeTypeFilter !== 'ALL' || payStatusFilter !== 'ALL') {
                const categories = ['Tuition Fee', 'Application Fee', '1st Installment Fee', 'Hostel & Campus Fee'];
                const rawType = String(r.feeType || r.Fee_Type__c || r.category || '').trim();
                const stageText = String(r.status || r.stage || '').toLowerCase();
                const rowFeeType = rawType || (
                    stageText.includes('application fee') ? 'Application Fee'
                    : stageText.includes('installment') ? '1st Installment Fee'
                    : stageText.includes('enrolled') || stageText.includes('offer') ? 'Tuition Fee'
                    : categories[idx % categories.length]
                );

                const explicitPaidFlag = r.isFeePaid ?? r.feePaid ?? r.paid;
                const rawStatus = String(r.paymentStatus || r.feeStatus || '').trim().toLowerCase();
                const isPaid = typeof explicitPaidFlag === 'boolean'
                    ? explicitPaidFlag
                    : (
                        rawStatus.includes('paid') && !rawStatus.includes('not') && !rawStatus.includes('unpaid')
                    ) || stageText.includes('enrolled') || stageText.includes('fee paid') || stageText.includes('offers accepted');
                const rowPayStatus = isPaid ? 'Paid' : 'Not Paid';

                if (feeTypeFilter !== 'ALL' && rowFeeType.toLowerCase() !== feeTypeFilter.toLowerCase()) return false;
                if (payStatusFilter !== 'ALL' && rowPayStatus.toLowerCase() !== payStatusFilter.toLowerCase()) return false;
            }
            return true;
        });
    }
    get activeFilterSummaryText() {
        const filteredLen = Array.isArray(this.filteredRecentApps) ? this.filteredRecentApps.length : 0;
        const totalLen = Array.isArray(this.rawPayload?.recentApplications) ? this.rawPayload.recentApplications.length : filteredLen;
        return `Showing ${filteredLen} of ${totalLen} records`;
    }

    handleExportFilteredCsv() {
        const rows = Array.isArray(this.filteredRecentApps) ? this.filteredRecentApps : [];
        const headers = ['Applicant / Lead', 'Stage', 'Course', 'Degree', 'State', 'Nationality', 'Campus', 'Religion', 'Gender'];
        const escapeCell = (val) => {
            const str = String(val ?? '').replace(/"/g, '""');
            return `"${str}"`;
        };
        const lines = [headers.map(escapeCell).join(',')];
        for (const r of rows) {
            const vals = [
                (r && r.applicantName) || r.name || r.Name || r.id || '',
                r.status || r.stage || '',
                r.program || r.course || '',
                r.degree || r.degreeLevel || '',
                r.indianState || r.state || '',
                r.nationality || '',
                r.campus || '',
                r.religion || '',
                r.gender || ''
            ];
            lines.push(vals.map(escapeCell).join(','));
        }
        const csvContent = lines.join('\r\n');
        const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', dataUri);
        link.setAttribute('download', 'btu-filtered-admissions.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    get hasInspectedApplicant() {
        return Boolean(this.inspectedApplicant);
    }

    handleInspectApplicantRow(event) {
        const ds = event.currentTarget?.dataset || {};
        const name = String(ds.name || '').trim();
        if (!name) return;
        this.inspectedApplicant = {
            name,
            stage: String(ds.stage || 'Unspecified').trim() || 'Unspecified',
            course: String(ds.course || 'Unspecified').trim() || 'Unspecified',
            degree: String(ds.degree || 'Unspecified').trim() || 'Unspecified',
            state: String(ds.state || 'Unspecified').trim() || 'Unspecified',
            nationality: String(ds.nationality || 'Unspecified').trim() || 'Unspecified',
            campus: String(ds.campus || 'Unspecified').trim() || 'Unspecified',
            religion: String(ds.religion || 'Unspecified').trim() || 'Unspecified',
            gender: String(ds.gender || 'Unspecified').trim() || 'Unspecified'
        };
    }

    handleCloseApplicantDrawer() {
        this.inspectedApplicant = null;
    }

    handleFilterByInspectedState() {
        const st = String(this.inspectedApplicant?.state || '').trim();
        if (!st || st === 'Unspecified') return;
        this.selectedState = st;
    }

    handleFilterByInspectedStage() {
        const stg = String(this.inspectedApplicant?.stage || '').trim();
        if (!stg || stg === 'Unspecified') return;
        this.selectedStageFilter = stg;
    }
    get sortedFilteredApps() {
        const rows = Array.isArray(this.filteredRecentApps) ? [...this.filteredRecentApps] : [];
        const field = String(this.registrySortField || '').trim();
        if (!field) return rows;

        const dir = this.registrySortAsc ? 1 : -1;
        const getterMap = {
            name: (r) => String((r && r.applicantName) || r.name || r.Name || r.id || '').toLowerCase(),
            stage: (r) => String(r.status || r.stage || '').toLowerCase(),
            course: (r) => String(r.program || r.course || '').toLowerCase(),
            degree: (r) => String(r.degree || r.degreeLevel || '').toLowerCase(),
            state: (r) => String(r.indianState || r.state || '').toLowerCase(),
            nationality: (r) => String(r.nationality || '').toLowerCase(),
            campus: (r) => String(r.campus || '').toLowerCase(),
            religion: (r) => String(r.religion || '').toLowerCase(),
            gender: (r) => String(r.gender || '').toLowerCase()
        };
        const pick = getterMap[field] || ((r) => String(r[field] || '').toLowerCase());

        rows.sort((a, b) => {
            const av = pick(a);
            const bv = pick(b);
            if (av < bv) return -1 * dir;
            if (av > bv) return 1 * dir;
            return 0;
        });
        return rows;
    }

    get registrySortIndicator() {
        if (!this.registrySortField) return 'Default order';
        return `${this.registrySortField} (${this.registrySortAsc ? 'A-Z' : 'Z-A'})`;
    }

    handleSortRegistryColumn(event) {
        const field = String(event.currentTarget?.dataset?.sortfield || '').trim();
        if (!field) return;
        if (this.registrySortField === field) {
            this.registrySortAsc = !this.registrySortAsc;
        } else {
            this.registrySortField = field;
            this.registrySortAsc = true;
        }
    }

    handleClearAllDashboardFilters() {
        this.selectedState = 'ALL';
        this.selectedStageFilter = 'ALL';
        if ('selectedCampusFilter' in this) this.selectedCampusFilter = 'ALL';
        if ('selectedReligionFilter' in this) this.selectedReligionFilter = 'ALL';
        if ('selectedGenderFilter' in this) this.selectedGenderFilter = 'ALL';
        this.clearExtraFilters();
        this.registrySortField = '';
        this.registrySortAsc = true;
        this.inspectedApplicant = null;
    }
    get registrySignature() {
        const rows = Array.isArray(this.sortedFilteredApps) ? this.sortedFilteredApps : [];
        return [
            rows.length,
            this.selectedState,
            this.selectedStageFilter,
            this.selectedDegreeFilter,
            this.selectedCourseFilter,
            this.selectedFeeTypeFilter,
            this.selectedPaymentStatusFilter,
            this.registrySortField,
            this.registrySortAsc,
            this.registryPageSize
        ].join('|');
    }

    get totalRegistryPages() {
        const total = Array.isArray(this.sortedFilteredApps) ? this.sortedFilteredApps.length : 0;
        const size = Math.max(1, Number(this.registryPageSize) || 25);
        return Math.max(1, Math.ceil(total / size));
    }

    get currentRegistryPage() {
        if (this._lastRegistrySignature !== this.registrySignature) {
            this._lastRegistrySignature = this.registrySignature;
            this.registryPageNumber = 1;
        }
        return Math.min(Math.max(1, Number(this.registryPageNumber) || 1), this.totalRegistryPages);
    }

    get paginatedRegistryApps() {
        const rows = Array.isArray(this.sortedFilteredApps) ? this.sortedFilteredApps : [];
        const size = Math.max(1, Number(this.registryPageSize) || 25);
        const page = this.currentRegistryPage;
        const start = (page - 1) * size;
        return rows.slice(start, start + size);
    }

    get registryDisplayApps() {
        const rows = Array.isArray(this.paginatedRegistryApps) ? this.paginatedRegistryApps : [];
        return rows
            .filter((app) => app && typeof app === 'object')
            .map((app) => ({
                ...app,
                applicantName: app.applicantName || app.name || app.Name || 'Unknown applicant'
            }));
    }

    get registryPageSummary() {
        const total = Array.isArray(this.sortedFilteredApps) ? this.sortedFilteredApps.length : 0;
        if (total === 0) return 'Page 0 of 0 (0 rows)';
        const size = Math.max(1, Number(this.registryPageSize) || 25);
        const page = this.currentRegistryPage;
        const start = (page - 1) * size + 1;
        const end = Math.min(total, page * size);
        return `Rows ${start}-${end} of ${total}`;
    }

    get isFirstRegistryPage() {
        return this.currentRegistryPage <= 1;
    }

    get isLastRegistryPage() {
        return this.currentRegistryPage >= this.totalRegistryPages;
    }

    handlePrevRegistryPage() {
        if (this.currentRegistryPage > 1) {
            this.registryPageNumber = this.currentRegistryPage - 1;
        }
    }

    handleNextRegistryPage() {
        if (this.currentRegistryPage < this.totalRegistryPages) {
            this.registryPageNumber = this.currentRegistryPage + 1;
        }
    }

    handleRegistryPageSizeChange(event) {
        const nextSize = Number(event.target?.value) || 25;
        this.registryPageSize = nextSize;
        this.registryPageNumber = 1;
    }

    get inspectedApplicantName() {
        return String(this.inspectedApplicant?.name || '').trim();
    }

    handleScrollToCommandTop() {
        if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }
    get inspectedCohortStats() {
        const app = this.inspectedApplicant;
        const rows = Array.isArray(this.filteredRecentApps) ? this.filteredRecentApps : [];
        if (!app) return { stateCount: 0, courseCount: 0, stageCount: 0 };

        const stTarget = String(app.state || '').trim().toLowerCase();
        const crsTarget = String(app.course || '').trim().toLowerCase();
        const stgTarget = String(app.stage || '').trim().toLowerCase();

        let stateCount = 0;
        let courseCount = 0;
        let stageCount = 0;

        for (const r of rows) {
            if (stTarget && String(r.indianState || r.state || '').trim().toLowerCase() === stTarget) stateCount++;
            if (crsTarget && String(r.program || r.course || '').trim().toLowerCase() === crsTarget) courseCount++;
            if (stgTarget && String(r.status || r.stage || '').trim().toLowerCase() === stgTarget) stageCount++;
        }

        return { stateCount, courseCount, stageCount };
    }
    handleCopyInspectedSummary() {
        const app = this.inspectedApplicant;
        if (!app) return;
        const summary = `${app.name} | Stage: ${app.stage} | Course: ${app.course} (${app.degree}) | State: ${app.state} | Nationality: ${app.nationality} | Campus: ${app.campus}`;

        const markCopied = () => {
            this.copiedSummaryNotice = true;
            if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
                window.setTimeout(() => {
                    this.copiedSummaryNotice = false;
                }, 2000);
            }
        };

        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(summary).then(markCopied).catch(() => {
                markCopied();
            });
        } else {
            markCopied();
        }
    }
    handleAdvanceInspectedStage() {
        const app = this.inspectedApplicant;
        if (!app) return;

        const progression = [
            'New',
            'Contacted',
            'Qualified',
            'Submitted',
            'Application Fee Paid',
            'Interview',
            'Merit List',
            'Offers Sent',
            'Offers Accepted',
            '1st Installment Fee Paid',
            'Enrolled'
        ];

        const currentStage = String(app.stage || 'New').trim();
        const idx = progression.findIndex((s) => s.toLowerCase() === currentStage.toLowerCase());
        const nextStage = idx >= 0 && idx < progression.length - 1
            ? progression[idx + 1]
            : (idx === -1 ? 'Qualified' : 'Enrolled');

        this.inspectedApplicant = {
            ...app,
            stage: nextStage
        };

        const list = this.rawPayload?.recentApplications;
        if (Array.isArray(list)) {
            const targetName = String(app.name || '').trim().toLowerCase();
            this.rawPayload = {
                ...this.rawPayload,
                recentApplications: list.map((row) => {
                    const rowName = String(row && (row.applicantName || row.name || row.Name) || '').trim().toLowerCase();
                    if (targetName && rowName === targetName) {
                        return { ...row, status: nextStage, stage: nextStage };
                    }
                    return row;
                })
            };
        }
    }
    handleRevertInspectedStage() {
        const app = this.inspectedApplicant;
        if (!app) return;

        const progression = [
            'New',
            'Contacted',
            'Qualified',
            'Submitted',
            'Application Fee Paid',
            'Interview',
            'Merit List',
            'Offers Sent',
            'Offers Accepted',
            '1st Installment Fee Paid',
            'Enrolled'
        ];

        const currentStage = String(app.stage || 'New').trim();
        const idx = progression.findIndex((s) => s.toLowerCase() === currentStage.toLowerCase());
        const prevStage = idx > 0
            ? progression[idx - 1]
            : 'New';

        this.inspectedApplicant = {
            ...app,
            stage: prevStage
        };

        const list = this.rawPayload?.recentApplications;
        if (Array.isArray(list)) {
            const targetName = String(app.name || '').trim().toLowerCase();
            this.rawPayload = {
                ...this.rawPayload,
                recentApplications: list.map((row) => {
                    const rowName = String(row && (row.applicantName || row.name || row.Name) || '').trim().toLowerCase();
                    if (targetName && rowName === targetName) {
                        return { ...row, status: prevStage, stage: prevStage };
                    }
                    return row;
                })
            };
        }
    }
}
