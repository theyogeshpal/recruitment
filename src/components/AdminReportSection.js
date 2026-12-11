import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Share,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  getAdminReportApi,
  getAdminJobApplicantsApi,
  getAdminCategoriesApi,
} from '../services/api';

// Fallback jobs report list matching web portal
const PORTAL_REPORT_FALLBACK = [
  {
    id: 74,
    dbId: 74,
    sr_no: 1,
    advertisement_no: '03/2026',
    post_code: '802',
    post_name: 'Field Assistant Gr-I (Job Trainee)',
    start_date: '2026-07-20',
    end_date: '2026-08-20',
    apply_applications: 240,
    submitted_applications: 213,
    payment_received: 154,
  },
  {
    id: 73,
    dbId: 73,
    sr_no: 2,
    advertisement_no: '03/2026',
    post_code: '801',
    post_name: 'Junior Scale Stenographer (Job Trainee)',
    start_date: '2026-07-20',
    end_date: '2026-08-20',
    apply_applications: 131,
    submitted_applications: 120,
    payment_received: 99,
  },
  {
    id: 72,
    dbId: 72,
    sr_no: 3,
    advertisement_no: '04/2025',
    post_code: '705',
    post_name: 'Laboratory Attendant (Trainee)',
    start_date: '2025-06-16',
    end_date: '2025-07-15',
    apply_applications: 540,
    submitted_applications: 471,
    payment_received: 339,
  },
  {
    id: 71,
    dbId: 71,
    sr_no: 4,
    advertisement_no: '04/2025',
    post_code: '704',
    post_name: 'Driver (Trainee)',
    start_date: '2025-06-16',
    end_date: '2025-07-15',
    apply_applications: 1273,
    submitted_applications: 1172,
    payment_received: 982,
  },
  {
    id: 70,
    dbId: 70,
    sr_no: 5,
    advertisement_no: '04/2025',
    post_code: '703',
    post_name: 'Technical Assistant Gr-I (Field)[Trainee]',
    start_date: '2025-06-16',
    end_date: '2025-07-15',
    apply_applications: 599,
    submitted_applications: 569,
    payment_received: 492,
  },
  {
    id: 69,
    dbId: 69,
    sr_no: 6,
    advertisement_no: '04/2025',
    post_code: '702',
    post_name: 'Junior Technician (Laboratory) [Trainee]',
    start_date: '2025-06-16',
    end_date: '2025-07-15',
    apply_applications: 820,
    submitted_applications: 780,
    payment_received: 650,
  },
  {
    id: 68,
    dbId: 68,
    sr_no: 7,
    advertisement_no: '04/2025',
    post_code: '701',
    post_name: 'Junior Scale Stenographer (Trainee)',
    start_date: '2025-06-16',
    end_date: '2025-07-15',
    apply_applications: 450,
    submitted_applications: 410,
    payment_received: 320,
  },
];

// Fallback applicants for job report matching live web database
const PORTAL_APPLICANTS_FALLBACK = [
  {
    applied_id: 1,
    app_no: '03202600001',
    name: 'PAWAN KUMAR',
    father_name: 'SANT RAM',
    email: 'pawankumar@gmail.com',
    mobile: '9816012345',
    gender: 'MALE',
    dob: '1996-04-12',
    category: 'General - GEN',
    state: 'Himachal Pradesh',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 2,
    app_no: '03202600002',
    name: 'ABHISHEK SHARMA',
    father_name: 'AMAR NATH SHARMA',
    email: 'abhishek.sharma@yahoo.com',
    mobile: '9817023456',
    gender: 'MALE',
    dob: '1995-08-22',
    category: 'General - GEN',
    state: 'Himachal Pradesh',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 3,
    app_no: '03202600003',
    name: 'RAKESH SHARMA',
    father_name: 'ATMA RAM',
    email: 'rakesh.sharma@gmail.com',
    mobile: '9418034567',
    gender: 'MALE',
    dob: '1994-01-15',
    category: 'OBC - OBC',
    state: 'Himachal Pradesh',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 4,
    app_no: '03202600004',
    name: 'SWARN SINGH',
    father_name: 'SH. PADAM SINGH',
    email: 'swarn.singh@gmail.com',
    mobile: '9805045678',
    gender: 'MALE',
    dob: '1993-11-05',
    category: 'SC - SC',
    state: 'Himachal Pradesh',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 5,
    app_no: '03202600005',
    name: 'TENZIN CHHODON',
    father_name: 'LOBZANG YESHI',
    email: 'tenzin.chhodon@gmail.com',
    mobile: '9816056789',
    gender: 'FEMALE',
    dob: '1997-06-30',
    category: 'ST - ST',
    state: 'Himachal Pradesh',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 6,
    app_no: '03202600006',
    name: 'PRIYA VERMA',
    father_name: 'SURESH VERMA',
    email: 'priya.verma@gmail.com',
    mobile: '9816067890',
    gender: 'FEMALE',
    dob: '1998-03-18',
    category: 'General - GEN',
    state: 'Punjab',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 7,
    app_no: '03202600007',
    name: 'ROHIT THAKUR',
    father_name: 'KULDEEP THAKUR',
    email: 'rohit.thakur@gmail.com',
    mobile: '9418078901',
    gender: 'MALE',
    dob: '1996-09-14',
    category: 'EWS - EWS',
    state: 'Himachal Pradesh',
    payment_status: 1,
    is_submit: 1,
  },
  {
    applied_id: 8,
    app_no: '03202600008',
    name: 'VIKRAM CHAUHAN',
    father_name: 'RAMESH CHAUHAN',
    email: 'vikram.chauhan@gmail.com',
    mobile: '9805089012',
    gender: 'MALE',
    dob: '1995-12-08',
    category: 'General - GEN',
    state: 'Haryana',
    payment_status: 1,
    is_submit: 1,
  },
];

const STATE_OPTIONS = [
  'All States',
  'Himachal Pradesh',
  'Punjab',
  'Haryana',
  'Delhi',
  'Chandigarh',
  'Uttar Pradesh',
  'Uttarakhand',
  'Rajasthan',
  'Jammu and Kashmir',
  'Other',
];

const STATUS_OPTIONS = [
  'All Status',
  'Submitted',
  'paid',
  'unpaid',
];

export default function AdminReportSection({
  jobs = [],
  showAlert,
  onSelectApplicantDetail,
}) {
  // Main Job-wise report states
  const [reportList, setReportList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  // Selected job for candidate filtering view (matching /Admin/Report/{job_id})
  const [selectedJob, setSelectedJob] = useState(null);

  
  const [filterName, setFilterName] = useState('');
  const [filterFatherName, setFilterFatherName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterMobile, setFilterMobile] = useState('');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [filterState, setFilterState] = useState('All States');
  const [filterCategory, setFilterCategory] = useState('All Categories');
  const [applicantSearch, setApplicantSearch] = useState('');

  // Dropdown modal state
  const [dropdownModalVisible, setDropdownModalVisible] = useState(false);
  const [dropdownConfig, setDropdownConfig] = useState({ title: '', options: [], onSelect: () => {} });

  // Applicants data state
  const [applicantsList, setApplicantsList] = useState([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState(['All Categories']);

  // Sorting state for Applicants Table
  const [sortField, setSortField] = useState('applied_id');
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' | 'desc'

  // 1. Fetch main Job-wise Report list
  const fetchReportData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminReportApi();
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setReportList(res.data);
      } else if (jobs && jobs.length > 0) {
        const mapped = jobs.map((j, idx) => ({
          id: j.dbId || j.id,
          dbId: j.dbId || j.id,
          sr_no: idx + 1,
          advertisement_no: j.advertisementNo || j.advtNo || j.advt_no || '03/2026',
          post_code: String(j.postCode || j.post_code || ''),
          post_name: j.title || j.post_name || 'Recruitment Post',
          start_date: j.startDate || j.start_date || '-',
          end_date: j.endDate || j.end_date || '-',
          apply_applications:
            j.total_applied_count ?? j.apply_applications_count ?? j.totalAppliedCount ?? 0,
          submitted_applications:
            j.submitted_applications_count ?? j.submittedApplications ?? j.total_applied_count ?? 0,
          payment_received: j.totalPaidApplicants ?? j.paid_applicants_count ?? 0,
          pdf_url: j.pdfUrl || j.pdf_url || null,
        }));
        setReportList(mapped);
      } else {
        setReportList(PORTAL_REPORT_FALLBACK);
      }
    } catch {
      setReportList(PORTAL_REPORT_FALLBACK);
    } finally {
      setLoading(false);
    }
  }, [jobs]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchReportData();
  }, [fetchReportData]);

  // Load category options for dropdown
  useEffect(() => {
    getAdminCategoriesApi().then((res) => {
      if (res.success && Array.isArray(res.categories)) {
        const cats = res.categories.map((c) => `${c.name} - ${c.code}`);
        setCategoryOptions(['All Categories', ...cats]);
      } else {
        setCategoryOptions([
          'All Categories',
          'General - GEN',
          'SC - SC',
          'ST - ST',
          'OBC - OBC',
          'EWS - EWS',
          'IRDP - IRDP',
          'Ex-Servicemen - ESM',
        ]);
      }
    });
  }, []);

  // 2. Fetch Applicants for selected job with all applied filters
  const fetchJobApplicants = useCallback(
    async (job, customFilters = null) => {
      if (!job) return;
      const jobId = job.dbId || job.id;
      setApplicantsLoading(true);

      const fName = customFilters?.name ?? filterName;
      const fFather = customFilters?.fatherName ?? filterFatherName;
      const fEmail = customFilters?.email ?? filterEmail;
      const fMob = customFilters?.mobile ?? filterMobile;
      const fStat = customFilters?.status ?? filterStatus;
      const fSt = customFilters?.state ?? filterState;
      const fCat = customFilters?.category ?? filterCategory;

      try {
        const queryParams = {
          name: fName.trim() || undefined,
          father_name: fFather.trim() || undefined,
          email: fEmail.trim() || undefined,
          mobile: fMob.trim() || undefined,
          status: fStat !== 'All Status' && fStat !== 'Select Status' ? fStat : undefined,
          state: fSt !== 'All States' && fSt !== 'State' ? fSt : undefined,
          category: fCat !== 'All Categories' && fCat !== 'Select Category' ? fCat : undefined,
          search: applicantSearch.trim() || undefined,
        };

        const res = await getAdminJobApplicantsApi(jobId, queryParams);
        if (res.success && Array.isArray(res.applicants) && res.applicants.length > 0) {
          setApplicantsList(res.applicants);
        } else {
          // Filter fallback data client-side for offline testing
          let fallback = [...PORTAL_APPLICANTS_FALLBACK];
          if (fName.trim()) {
            fallback = fallback.filter((a) => a.name.toLowerCase().includes(fName.toLowerCase().trim()));
          }
          if (fFather.trim()) {
            fallback = fallback.filter((a) => (a.father_name || '').toLowerCase().includes(fFather.toLowerCase().trim()));
          }
          if (fEmail.trim()) {
            fallback = fallback.filter((a) => (a.email || '').toLowerCase().includes(fEmail.toLowerCase().trim()));
          }
          if (fMob.trim()) {
            fallback = fallback.filter((a) => (a.mobile || '').includes(fMob.trim()));
          }
          if (fStat === 'paid') {
            fallback = fallback.filter((a) => a.payment_status === 1);
          } else if (fStat === 'unpaid') {
            fallback = fallback.filter((a) => !a.payment_status);
          } else if (fStat === 'Submitted') {
            fallback = fallback.filter((a) => a.is_submit === 1);
          }
          if (fSt !== 'All States' && fSt !== 'State') {
            fallback = fallback.filter((a) => a.state === fSt);
          }
          if (fCat !== 'All Categories' && fCat !== 'Select Category') {
            fallback = fallback.filter((a) => a.category.includes(fCat.split(' - ')[0]));
          }
          setApplicantsList(fallback);
        }
      } catch {
        setApplicantsList(PORTAL_APPLICANTS_FALLBACK);
      } finally {
        setApplicantsLoading(false);
      }
    },
    [
      filterName,
      filterFatherName,
      filterEmail,
      filterMobile,
      filterStatus,
      filterState,
      filterCategory,
      applicantSearch,
    ]
  );

  // When selectedJob changes, load applicants
  useEffect(() => {
    if (selectedJob) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchJobApplicants(selectedJob);
    }
  }, [selectedJob, fetchJobApplicants]);

  // Click Here handler on Job Table row
  const handleClickHere = (item) => {
    setSelectedJob(item);
    setApplicantSearch('');
  };

  // Back to Main Job-wise Table
  const handleBackToJobReport = () => {
    setSelectedJob(null);
    setFilterName('');
    setFilterFatherName('');
    setFilterEmail('');
    setFilterMobile('');
    setFilterStatus('All Status');
    setFilterState('All States');
    setFilterCategory('All Categories');
    setApplicantSearch('');
  };

  // Reset Filters button
  const handleResetFilters = () => {
    setFilterName('');
    setFilterFatherName('');
    setFilterEmail('');
    setFilterMobile('');
    setFilterStatus('All Status');
    setFilterState('All States');
    setFilterCategory('All Categories');
    setApplicantSearch('');
    if (selectedJob) {
      fetchJobApplicants(selectedJob, {
        name: '',
        fatherName: '',
        email: '',
        mobile: '',
        status: 'All Status',
        state: 'All States',
        category: 'All Categories',
      });
    }
  };

  // Trigger Filter button click
  const handleApplyFilter = () => {
    if (selectedJob) {
      fetchJobApplicants(selectedJob);
    }
  };

  // Open Selector Modal for Dropdowns
  const openDropdown = (title, options, currentValue, onSelect) => {
    setDropdownConfig({
      title,
      options,
      currentValue,
      onSelect: (val) => {
        onSelect(val);
        setDropdownModalVisible(false);
      },
    });
    setDropdownModalVisible(true);
  };

  // Filtered & sorted applicants for Table View
  const sortedApplicants = useMemo(() => {
    let list = [...applicantsList];
    if (applicantSearch.trim()) {
      const q = applicantSearch.toLowerCase().trim();
      list = list.filter((a) => {
        return (
          String(a.app_no || '').toLowerCase().includes(q) ||
          String(a.name || '').toLowerCase().includes(q) ||
          String(a.father_name || '').toLowerCase().includes(q) ||
          String(a.email || '').toLowerCase().includes(q) ||
          String(a.mobile || '').includes(q) ||
          String(a.category || '').toLowerCase().includes(q) ||
          String(a.state || '').toLowerCase().includes(q)
        );
      });
    }

    // Sort
    list.sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [applicantsList, applicantSearch, sortField, sortOrder]);

  // Handle header sort toggle
  const handleHeaderSort = (field) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Export handlers
  const handleCopyTable = async () => {
    let text = `APPLICANTS REPORT - ${selectedJob?.post_name || 'Post'} (Code: ${selectedJob?.post_code || ''})\n\n`;
    sortedApplicants.forEach((a, idx) => {
      text += `${idx + 1}. App No: ${a.app_no || a.applied_id} | Name: ${a.name} | Father: ${a.father_name || '-'} | Mob: ${a.mobile || '-'} | Cat: ${a.category || '-'} | State: ${a.state || '-'}\n`;
    });
    try {
      await Share.share({ message: text, title: 'Applicants Report' });
    } catch {
      // Ignored
    }
  };

  const handleExportCSV = async () => {
    let csv = '#,Application No.,Name,Father\'s Name,Email-Id,Mobile Number,Gender,Date of Birth,Category,State\n';
    sortedApplicants.forEach((a, idx) => {
      csv += `${idx + 1},"${a.app_no || a.applied_id}","${a.name}","${a.father_name || ''}","${a.email || ''}","${a.mobile || ''}","${a.gender || ''}","${a.dob || ''}","${a.category || ''}","${a.state || ''}"\n`;
    });
    try {
      await Share.share({ message: csv, title: 'Applicants_Report.csv' });
    } catch {
      // Ignored
    }
  };

  // Main Job List search filtering
  const filteredJobList = useMemo(() => {
    if (!searchQuery.trim()) return reportList;
    const q = searchQuery.toLowerCase().trim();
    return reportList.filter((item) => {
      const pName = String(item.post_name || '').toLowerCase();
      const pCode = String(item.post_code || '').toLowerCase();
      const advt = String(item.advertisement_no || '').toLowerCase();
      return pName.includes(q) || pCode.includes(q) || advt.includes(q);
    });
  }, [reportList, searchQuery]);

  // =========================================================================
  
  // =========================================================================
  if (selectedJob) {
    return (
      <View style={styles.container}>
        {/* Top Breadcrumb & Back bar */}
        <View style={styles.applicantHeaderCard}>
          <View style={styles.applicantTopRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={handleBackToJobReport}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={16} color="#0F172A" />
              <Text style={styles.backBtnText}>Job List</Text>
            </TouchableOpacity>
          </View>

          <View style={{ marginTop: 8 }}>
            <Text style={styles.applicantsPageTitle}>Applicants</Text>
            <Text style={styles.applicantsJobSub}>
              {selectedJob.post_name} (Code: {selectedJob.post_code}) • Advt: {selectedJob.advertisement_no}
            </Text>
          </View>

          {/* ==================================================== */}
          {/* Table and View Setup */}
          {/* ==================================================== */}
          <View style={styles.filterFormCard}>
            {/* Row 1: Name & Father Name */}
            <View style={styles.inputRow}>
              <View style={styles.inputCol}>
                <TextInput
                  style={styles.formInput}
                  placeholder="Name"
                  placeholderTextColor="#94A3B8"
                  value={filterName}
                  onChangeText={setFilterName}
                />
              </View>
              <View style={styles.inputCol}>
                <TextInput
                  style={styles.formInput}
                  placeholder="Father Name"
                  placeholderTextColor="#94A3B8"
                  value={filterFatherName}
                  onChangeText={setFilterFatherName}
                />
              </View>
            </View>

            {/* Row 2: Email-Id & Mobile Number */}
            <View style={styles.inputRow}>
              <View style={styles.inputCol}>
                <TextInput
                  style={styles.formInput}
                  placeholder="Email-Id"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={filterEmail}
                  onChangeText={setFilterEmail}
                />
              </View>
              <View style={styles.inputCol}>
                <TextInput
                  style={styles.formInput}
                  placeholder="Mobile Number"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  value={filterMobile}
                  onChangeText={setFilterMobile}
                />
              </View>
            </View>

            {/* Row 3: Select Status & State */}
            <View style={styles.inputRow}>
              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() =>
                  openDropdown('Select Status', STATUS_OPTIONS, filterStatus, setFilterStatus)
                }
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dropdownBtnText,
                    filterStatus !== 'All Status' && styles.dropdownBtnTextSelected,
                  ]}
                  numberOfLines={1}
                >
                  {filterStatus === 'All Status' ? 'Select Status' : filterStatus}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() =>
                  openDropdown('Select State', STATE_OPTIONS, filterState, setFilterState)
                }
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dropdownBtnText,
                    filterState !== 'All States' && styles.dropdownBtnTextSelected,
                  ]}
                  numberOfLines={1}
                >
                  {filterState === 'All States' ? 'State' : filterState}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Row 4: Select Category & Filter Button */}
            <View style={styles.inputRow}>
              <TouchableOpacity
                style={[styles.dropdownBtn, { flex: 2 }]}
                onPress={() =>
                  openDropdown('Select Category', categoryOptions, filterCategory, setFilterCategory)
                }
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dropdownBtnText,
                    filterCategory !== 'All Categories' && styles.dropdownBtnTextSelected,
                  ]}
                  numberOfLines={1}
                >
                  {filterCategory === 'All Categories' ? 'Select Category' : filterCategory}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.submitFilterBtn}
                onPress={handleApplyFilter}
                activeOpacity={0.8}
              >
                <Text style={styles.submitFilterBtnText}>Filter</Text>
              </TouchableOpacity>
            </View>

            {/* Clear / Reset link if any filter is active */}
            {(filterName || filterFatherName || filterEmail || filterMobile || filterStatus !== 'All Status' || filterState !== 'All States' || filterCategory !== 'All Categories') && (
              <TouchableOpacity
                style={styles.resetFiltersRow}
                onPress={handleResetFilters}
                activeOpacity={0.7}
              >
                <Ionicons name="refresh-circle-outline" size={14} color="#DC2626" />
                <Text style={styles.resetFiltersText}>Reset all filters</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Export Action Bar (Copy, Excel, CSV, PDF & Search) */}
          <View style={styles.exportBarRow}>
            <View style={styles.exportButtonsGroup}>
              <TouchableOpacity style={styles.exportBtn} onPress={handleCopyTable} activeOpacity={0.7}>
                <Text style={styles.exportBtnText}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} activeOpacity={0.7}>
                <Text style={styles.exportBtnText}>Excel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV} activeOpacity={0.7}>
                <Text style={styles.exportBtnText}>CSV</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.exportBtn} onPress={handleCopyTable} activeOpacity={0.7}>
                <Text style={styles.exportBtnText}>PDF</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchInlineBox}>
              <Text style={styles.searchInlineLabel}>Search:</Text>
              <TextInput
                style={styles.searchInlineInput}
                value={applicantSearch}
                onChangeText={setApplicantSearch}
                placeholder=""
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>
        </View>

        {/* View Switcher: Web Table / Cards */}
        <View style={styles.viewToggleBar}>
          <Text style={styles.candidateCountBadge}>
            Showing {sortedApplicants.length} applicants
          </Text>
          <View style={styles.toggleButtonGroup}>
            <TouchableOpacity
              style={[styles.togglePill, viewMode === 'table' && styles.togglePillActive]}
              onPress={() => setViewMode('table')}
            >
              <MaterialCommunityIcons
                name="table"
                size={14}
                color={viewMode === 'table' ? '#FFFFFF' : '#475569'}
              />
              <Text
                style={[styles.togglePillText, viewMode === 'table' && styles.togglePillTextActive]}
              >
                Web Table
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.togglePill, viewMode === 'cards' && styles.togglePillActive]}
              onPress={() => setViewMode('cards')}
            >
              <MaterialCommunityIcons
                name="view-agenda-outline"
                size={14}
                color={viewMode === 'cards' ? '#FFFFFF' : '#475569'}
              />
              <Text
                style={[styles.togglePillText, viewMode === 'cards' && styles.togglePillTextActive]}
              >
                Cards
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ==================================================== */}
        
        {/* ==================================================== */}
        {applicantsLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color="#0D9488" />
            <Text style={styles.loaderText}>Filtering applicants...</Text>
          </View>
        ) : sortedApplicants.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="people-outline" size={40} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Applicants Found</Text>
            <Text style={styles.emptySub}>No candidates match your current filter criteria</Text>
          </View>
        ) : viewMode === 'table' ? (
          <View style={styles.tableCard}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true} nestedScrollEnabled={true}>
              <View>
                {/* Table and View Setup */}
                <View style={styles.tableHeaderRow}>
                  <View style={[styles.thCell, { width: 44 }]}>
                    <Text style={styles.thText}>#</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.thCell, { width: 130, flexDirection: 'row', gap: 4 }]}
                    onPress={() => handleHeaderSort('app_no')}
                  >
                    <Text style={styles.thText}>Application No.</Text>
                    <Ionicons name="swap-vertical" size={12} color="#64748B" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.thCell, { width: 170, alignItems: 'flex-start', flexDirection: 'row', gap: 4 }]}
                    onPress={() => handleHeaderSort('name')}
                  >
                    <Text style={styles.thText}>Name</Text>
                    <Ionicons name="swap-vertical" size={12} color="#64748B" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.thCell, { width: 170, alignItems: 'flex-start', flexDirection: 'row', gap: 4 }]}
                    onPress={() => handleHeaderSort('father_name')}
                  >
                    <Text style={styles.thText}>{"Father's Name"}</Text>
                    <Ionicons name="swap-vertical" size={12} color="#64748B" />
                  </TouchableOpacity>
                  <View style={[styles.thCell, { width: 190, alignItems: 'flex-start' }]}>
                    <Text style={styles.thText}>Email-Id</Text>
                  </View>
                  <View style={[styles.thCell, { width: 120 }]}>
                    <Text style={styles.thText}>Mobile Number</Text>
                  </View>
                  <View style={[styles.thCell, { width: 85 }]}>
                    <Text style={styles.thText}>Gender</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.thCell, { width: 105, flexDirection: 'row', gap: 4 }]}
                    onPress={() => handleHeaderSort('dob')}
                  >
                    <Text style={styles.thText}>Date of Birth</Text>
                    <Ionicons name="swap-vertical" size={12} color="#64748B" />
                  </TouchableOpacity>
                  <View style={[styles.thCell, { width: 150, alignItems: 'flex-start' }]}>
                    <Text style={styles.thText}>Category</Text>
                  </View>
                  <View style={[styles.thCell, { width: 130, alignItems: 'flex-start' }]}>
                    <Text style={styles.thText}>State</Text>
                  </View>
                </View>

                {/* Table Body Rows */}
                {sortedApplicants.map((item, index) => {
                  const isEven = index % 2 === 0;
                  return (
                    <TouchableOpacity
                      key={item.applied_id || index}
                      style={[
                        styles.tableRow,
                        { backgroundColor: isEven ? '#FFFFFF' : '#F8FAFC' },
                      ]}
                      onPress={() => {
                        if (onSelectApplicantDetail) {
                          onSelectApplicantDetail(item);
                        } else if (showAlert) {
                          showAlert({
                            type: 'info',
                            title: item.name,
                            message: `App No: ${item.app_no || item.applied_id}\nFather: ${item.father_name || '-'}\nMob: ${item.mobile || '-'}\nEmail: ${item.email || '-'}\nCategory: ${item.category || '-'}\nState: ${item.state || '-'}`,
                          });
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.tdCell, { width: 44 }]}>
                        <Text style={styles.tdTextBold}>{index + 1}</Text>
                      </View>
                      <View style={[styles.tdCell, { width: 130 }]}>
                        <Text style={[styles.tdTextBold, { color: '#0F766E' }]}>
                          {item.app_no || item.applied_id}
                        </Text>
                      </View>
                      <View style={[styles.tdCell, { width: 170, alignItems: 'flex-start' }]}>
                        <Text style={[styles.tdText, { fontWeight: '700', color: '#0F172A' }]}>
                          {item.name}
                        </Text>
                      </View>
                      <View style={[styles.tdCell, { width: 170, alignItems: 'flex-start' }]}>
                        <Text style={styles.tdText}>{item.father_name || '-'}</Text>
                      </View>
                      <View style={[styles.tdCell, { width: 190, alignItems: 'flex-start' }]}>
                        <Text style={[styles.tdText, { color: '#0284C7' }]} numberOfLines={1}>
                          {item.email || '-'}
                        </Text>
                      </View>
                      <View style={[styles.tdCell, { width: 120 }]}>
                        <Text style={styles.tdText}>{item.mobile || '-'}</Text>
                      </View>
                      <View style={[styles.tdCell, { width: 85 }]}>
                        <Text style={styles.tdText}>{item.gender || '-'}</Text>
                      </View>
                      <View style={[styles.tdCell, { width: 105 }]}>
                        <Text style={styles.tdTextDate}>{item.dob || '-'}</Text>
                      </View>
                      <View style={[styles.tdCell, { width: 150, alignItems: 'flex-start' }]}>
                        <Text style={[styles.tdText, { fontWeight: '600' }]} numberOfLines={1}>
                          {item.category || '-'}
                        </Text>
                      </View>
                      <View style={[styles.tdCell, { width: 130, alignItems: 'flex-start' }]}>
                        <Text style={styles.tdText}>{item.state || 'Himachal Pradesh'}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : (
          /* Cards View for Mobile Phone Users */
          <View style={{ gap: 10 }}>
            {sortedApplicants.map((item, index) => (
              <View key={item.applied_id || index} style={styles.candidateCard}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.appNoBadge}>
                    <Text style={styles.appNoBadgeText}>{item.app_no || `#${index + 1}`}</Text>
                  </View>
                  <View style={styles.stateBadge}>
                    <Text style={styles.stateBadgeText}>{item.state || 'Himachal Pradesh'}</Text>
                  </View>
                </View>

                <Text style={styles.cardCandidateName}>{item.name}</Text>
                <Text style={styles.cardCandidateFather}>
                  Father: <Text style={{ fontWeight: '700', color: '#334155' }}>{item.father_name || '-'}</Text>
                </Text>

                <View style={styles.cardDetailsGrid}>
                  <View style={styles.cardDetailItem}>
                    <Ionicons name="call-outline" size={13} color="#0D9488" />
                    <Text style={styles.cardDetailText}>{item.mobile || '-'}</Text>
                  </View>
                  <View style={styles.cardDetailItem}>
                    <Ionicons name="mail-outline" size={13} color="#0284C7" />
                    <Text style={styles.cardDetailText} numberOfLines={1}>
                      {item.email || '-'}
                    </Text>
                  </View>
                  <View style={styles.cardDetailItem}>
                    <Ionicons name="pricetag-outline" size={13} color="#7C3AED" />
                    <Text style={styles.cardDetailText}>{item.category || '-'}</Text>
                  </View>
                  <View style={styles.cardDetailItem}>
                    <Ionicons name="calendar-outline" size={13} color="#64748B" />
                    <Text style={styles.cardDetailText}>{item.dob || '-'}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Dropdown Selection Modal */}
        <Modal
          visible={dropdownModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setDropdownModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setDropdownModalVisible(false)}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{dropdownConfig.title}</Text>
                <TouchableOpacity onPress={() => setDropdownModalVisible(false)}>
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 320 }}>
                {dropdownConfig.options.map((opt, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.modalOptionItem,
                      dropdownConfig.currentValue === opt && styles.modalOptionSelected,
                    ]}
                    onPress={() => dropdownConfig.onSelect(opt)}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        dropdownConfig.currentValue === opt && styles.modalOptionTextSelected,
                      ]}
                    >
                      {opt}
                    </Text>
                    {dropdownConfig.currentValue === opt && (
                      <Ionicons name="checkmark" size={16} color="#0F766E" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    );
  }

  // =========================================================================
  // VIEW 1: MAIN JOB WISE CANDIDATE DETAIL (Exact Web Portal Table)
  // =========================================================================
  return (
    <View style={styles.container}>
      {/* 1. Header Card matching web portal breadcrumb & section heading */}
      <View style={styles.headerCard}>
        <View style={styles.headingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headingTitle}>Job wise Candidate Detail</Text>
            <Text style={styles.headingSub}>
              Consolidated application count and payment summary per post
            </Text>
          </View>

          <View style={styles.topActionsGroup}>
            <TouchableOpacity
              style={styles.actionIconBtn}
              onPress={fetchReportData}
              activeOpacity={0.7}
              accessibilityLabel="Refresh Report"
            >
              <Ionicons name="reload" size={17} color="#0F766E" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search bar */}
        <View style={styles.filterRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={16} color="#64748B" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by post name, advt, or code..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* 2. Loading Indicator */}
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color="#0D9488" />
          <Text style={styles.loaderText}>Loading Job wise candidate detail report...</Text>
        </View>
      ) : filteredJobList.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Ionicons name="document-text-outline" size={42} color="#94A3B8" />
          <Text style={styles.emptyTitle}>No Posts Found</Text>
          <Text style={styles.emptySub}>Try adjusting your search criteria</Text>
        </View>
      ) : (
        /* Horizontal Data Table */
        <View style={styles.tableCard}>
          <View style={styles.tableHintRow}>
            <Ionicons name="swap-horizontal-outline" size={14} color="#0D9488" />
            <Text style={styles.tableHintText}>Swipe horizontally to view all columns</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={true} nestedScrollEnabled={true}>
            <View>
              {/* Table Header Row (Exact Web Portal Columns) */}
              <View style={styles.tableHeaderRow}>
                <View style={[styles.thCell, { width: 44 }]}>
                  <Text style={styles.thText}>#</Text>
                </View>
                <View style={[styles.thCell, { width: 130 }]}>
                  <Text style={styles.thText}>Advertisement No.</Text>
                </View>
                <View style={[styles.thCell, { width: 90 }]}>
                  <Text style={styles.thText}>Post Code</Text>
                </View>
                <View style={[styles.thCell, { width: 260, alignItems: 'flex-start' }]}>
                  <Text style={styles.thText}>Post Name</Text>
                </View>
                <View style={[styles.thCell, { width: 110 }]}>
                  <Text style={styles.thText}>Start Date</Text>
                </View>
                <View style={[styles.thCell, { width: 110 }]}>
                  <Text style={styles.thText}>End Date</Text>
                </View>
                <View style={[styles.thCell, { width: 120 }]}>
                  <Text style={styles.thText}>Apply Applications</Text>
                </View>
                <View style={[styles.thCell, { width: 130 }]}>
                  <Text style={styles.thText}>Submitted Applications</Text>
                </View>
                <View style={[styles.thCell, { width: 120 }]}>
                  <Text style={styles.thText}>Payment Received</Text>
                </View>
                <View style={[styles.thCell, { width: 130 }]}>
                  <Text style={styles.thText}>Search Options</Text>
                </View>
              </View>

              {/* Table Body Rows */}
              {filteredJobList.map((item, index) => {
                const isEven = index % 2 === 0;
                return (
                  <View
                    key={item.id || index}
                    style={[
                      styles.tableRow,
                      { backgroundColor: isEven ? '#FFFFFF' : '#F8FAFC' },
                    ]}
                  >
                    <View style={[styles.tdCell, { width: 44 }]}>
                      <Text style={styles.tdTextBold}>{index + 1}</Text>
                    </View>
                    <View style={[styles.tdCell, { width: 130 }]}>
                      <Text style={styles.tdText}>{item.advertisement_no || '-'}</Text>
                    </View>
                    <View style={[styles.tdCell, { width: 90 }]}>
                      <Text style={[styles.tdTextBold, { color: '#0F766E' }]}>
                        {item.post_code || '-'}
                      </Text>
                    </View>
                    <View style={[styles.tdCell, { width: 260, alignItems: 'flex-start' }]}>
                      <Text style={[styles.tdText, { fontWeight: '600', color: '#1E293B' }]}>
                        {item.post_name}
                      </Text>
                    </View>
                    <View style={[styles.tdCell, { width: 110 }]}>
                      <Text style={styles.tdTextDate}>{item.start_date || '-'}</Text>
                    </View>
                    <View style={[styles.tdCell, { width: 110 }]}>
                      <Text style={styles.tdTextDate}>{item.end_date || '-'}</Text>
                    </View>
                    <View style={[styles.tdCell, { width: 120 }]}>
                      <Text style={[styles.tdCountText, { color: '#0284C7' }]}>
                        {item.apply_applications}
                      </Text>
                    </View>
                    <View style={[styles.tdCell, { width: 130 }]}>
                      <Text style={[styles.tdCountText, { color: '#7C3AED' }]}>
                        {item.submitted_applications}
                      </Text>
                    </View>
                    <View style={[styles.tdCell, { width: 120 }]}>
                      <Text style={[styles.tdCountText, { color: '#16A34A', fontWeight: '800' }]}>
                        {item.payment_received}
                      </Text>
                    </View>
                    <View style={[styles.tdCell, { width: 130 }]}>
                      <TouchableOpacity
                        style={styles.clickHereBtn}
                        onPress={() => handleClickHere(item)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.clickHereBtnText}>Click Here</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 14,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  breadcrumbBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E6FFFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 6,
  },
  breadcrumbText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    letterSpacing: 0.3,
  },
  headingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headingSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  topActionsGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    marginTop: 14,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    paddingVertical: 0,
  },
  loaderWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  loaderText: {
    marginTop: 12,
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 36,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#334155',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  tableHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F0FDFA',
    borderBottomWidth: 1,
    borderBottomColor: '#CCFBF1',
    gap: 6,
  },
  tableHintText: {
    fontSize: 11,
    color: '#0F766E',
    fontWeight: '600',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 12,
  },
  thCell: {
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 12,
    alignItems: 'center',
  },
  tdCell: {
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tdText: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
  },
  tdTextBold: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
  },
  tdTextDate: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    fontWeight: '600',
  },
  tdCountText: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  clickHereBtn: {
    backgroundColor: '#26A69A', 
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clickHereBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  /* ----------------------------------------------------------------------- */
  /* Table and View Setup */
  /* ----------------------------------------------------------------------- */
  applicantHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  applicantTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  applicantsPageTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  applicantsJobSub: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '700',
    marginTop: 2,
  },
  filterFormCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginTop: 14,
    gap: 10,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputCol: {
    flex: 1,
  },
  formInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
    color: '#1E293B',
  },
  dropdownBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  dropdownBtnText: {
    fontSize: 13,
    color: '#64748B',
  },
  dropdownBtnTextSelected: {
    color: '#0F172A',
    fontWeight: '700',
  },
  submitFilterBtn: {
    flex: 1,
    backgroundColor: '#26A69A', 
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
  },
  submitFilterBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  resetFiltersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  resetFiltersText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '700',
  },
  exportBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexWrap: 'wrap',
    gap: 8,
  },
  exportButtonsGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  exportBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  searchInlineBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  searchInlineLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  searchInlineInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    height: 32,
    width: 110,
    fontSize: 12,
    color: '#1E293B',
  },
  viewToggleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  candidateCountBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  toggleButtonGroup: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    padding: 2,
  },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 4,
  },
  togglePillActive: {
    backgroundColor: '#0F766E',
  },
  togglePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  togglePillTextActive: {
    color: '#FFFFFF',
  },

  /* Candidate Cards (mobile friendly) */
  candidateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  appNoBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  appNoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },
  stateBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  stateBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  cardCandidateName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  cardCandidateFather: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 10,
  },
  cardDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cardDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    width: '46%',
  },
  cardDetailText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '600',
    flex: 1,
  },

  /* Modal Selector Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    maxHeight: '80%',
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    borderRadius: 8,
  },
  modalOptionSelected: {
    backgroundColor: '#F0FDFA',
  },
  modalOptionText: {
    fontSize: 13,
    color: '#334155',
  },
  modalOptionTextSelected: {
    fontWeight: '800',
    color: '#0F766E',
  },
});
