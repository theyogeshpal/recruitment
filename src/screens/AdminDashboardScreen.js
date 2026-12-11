import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Linking,
  Platform,
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Ionicons,
  Feather,
  MaterialCommunityIcons,
  FontAwesome5,
} from '@expo/vector-icons';
import { colors } from '../theme/colors';
import {
  getAdminDashboardApi,
  getBackendAdminDashboardApi,
  getAdminCategoriesApi,
  createAdminCategoryApi,
  updateAdminCategoryApi,
  deleteAdminCategoryApi,
  getAdminJobApplicantsApi,
  getAdminApplicantFeeReceiptApi,
  createAdminJobApi,
  updateAdminJobApi,
  deleteAdminJobApi,
  uploadMarksApi,
  getMarksListApi,
  getMeritListApi,
  getConsolidateListApi,
  buildPdfUrl,
} from '../services/api';
import { useAlert } from '../context/AlertContext';
import AdminJobModal from '../components/AdminJobModal';
import AdminApplicantDetailModal from '../components/AdminApplicantDetailModal';
import FeeReceiptModal from '../components/FeeReceiptModal';
import PdfViewerModal from '../components/PdfViewerModal';
import AdminExamSection from '../components/AdminExamSection';
import AdminUploadMarksSection from '../components/AdminUploadMarksSection';
import AdminMarksListSection from '../components/AdminMarksListSection';
import AdminMeritListSection from '../components/AdminMeritListSection';
import AdminConsolidateListSection from '../components/AdminConsolidateListSection';
import AdminReportSection from '../components/AdminReportSection';
import AdminCandidatePasswordSection from '../components/AdminCandidatePasswordSection';
import AdminChangeExamDateSection from '../components/AdminChangeExamDateSection';
import AdminAdmitCardScheduleSection from '../components/AdminAdmitCardScheduleSection';
import AdminChangeVenueSection from '../components/AdminChangeVenueSection';
import AdminActivateLoginSection from '../components/AdminActivateLoginSection';
import AdminChangePasswordSection from '../components/AdminChangePasswordSection';
import AdminRemoveRollNumberSection from '../components/AdminRemoveRollNumberSection';
import { resolveGender } from '../utils/genderHelper';


export default function AdminDashboardScreen({
  currentUser,
  onLogout,
  onNavigateToHome,
}) {
  const insets = useSafeAreaInsets();
  // Dynamic responsive bottom padding:
  // - On swipe/gesture navigation (insets.bottom ~12-24dp): uses exact inset + 6dp (clean, modern native look, eliminates large dead gap)
  // - On 3-button navigation (insets.bottom ~48dp): elevates safely above system buttons with +4dp
  // - On devices where insets.bottom is 0: uses clean 10dp padding
  const bottomInset = insets.bottom > 0
    ? insets.bottom + (insets.bottom > 30 ? 4 : 6)
    : (Platform.OS === 'ios' ? 12 : 10);
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'jobs' | 'exam' | 'results' | 'more' | 'category'
  const [examSubTab, setExamSubTab] = useState('exam_details');
  const [moreSubTab, setMoreSubTab] = useState('report'); // 'report' | 'utilities'
  const [selectedUtility, setSelectedUtility] = useState(null); // 'candidate_password' | null
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedJobForApplicants, setSelectedJobForApplicants] = useState(null);
  const [pdfModalVisible, setPdfModalVisible] = useState(false);
  const [activePdfUrl, setActivePdfUrl] = useState('');
  const [activePdfHtml, setActivePdfHtml] = useState(null);
  const [activePdfTitle, setActivePdfTitle] = useState('Notification PDF');
  const [activePdfSubtitle, setActivePdfSubtitle] = useState('');

  const [stats, setStats] = useState({
    totalCategory: 0,
    totalJobs: 0,
    totalPaidApplicants: 0,
  });
  const [jobWiseDetails, setJobWiseDetails] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Tab 2 Job Management State
  const [jobsFilter, setJobsFilter] = useState('all'); // 'all' | 'live' | 'closed'
  const [jobsSearch, setJobsSearch] = useState('');
  const [isJobModalVisible, setIsJobModalVisible] = useState(false);
  const [jobToEdit, setJobToEdit] = useState(null);

  // Tab 3 Applicants Management State
  const [applicantPaymentTab, setApplicantPaymentTab] = useState('paid'); // 'paid' | 'pending'
  const [paidApplicants, setPaidApplicants] = useState([]);
  const [pendingApplicants, setPendingApplicants] = useState([]);
  const [selectedApplicantForDetail, setSelectedApplicantForDetail] = useState(null);
  const [isApplicantDetailVisible, setIsApplicantDetailVisible] = useState(false);
  const [selectedReceiptApplicant, setSelectedReceiptApplicant] = useState(null);
  const [isFeeReceiptVisible, setIsFeeReceiptVisible] = useState(false);
  const [isApplicantsLoading, setIsApplicantsLoading] = useState(false);
  const [applicantPage, setApplicantPage] = useState(1);
  const [applicantGenderFilter, setApplicantGenderFilter] = useState('ALL');

  
  const [categoriesList, setCategoriesList] = useState([]);
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryFilterFee, setCategoryFilterFee] = useState('all'); // 'all' | '1200' | '300' | '0'
  const [catInputName, setCatInputName] = useState('');
  const [catInputCode, setCatInputCode] = useState('');
  const [catInputFee, setCatInputFee] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  // Tab 4: Results & Merit State
  const [resultsSubTab, setResultsSubTab] = useState('upload'); // 'upload' | 'marks' | 'merit' | 'consolidate'
  const [selectedJobForResults, setSelectedJobForResults] = useState(null);
  const [resultsSearch, setResultsSearch] = useState('');
  const [selectedResultCategory, setSelectedResultCategory] = useState('All');
  const [testType, setTestType] = useState('written'); // 'written' | 'screening' | 'evaluation'
  const [uploadedMarksFile, setUploadedMarksFile] = useState('');
  const [manualRollNo, setManualRollNo] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualMarks, setManualMarks] = useState('');
  const [resultsData, setResultsData] = useState([]);

  const loadDashboardData = async () => {
    try {
      const beRes = await getBackendAdminDashboardApi();
      if (beRes.success && beRes.stats) {
        setStats({
          totalCategory: beRes.stats.total_categories ?? 0,
          totalJobs: beRes.stats.total_jobs ?? 0,
          totalPaidApplicants: beRes.stats.total_paid_applications ?? 0,
        });
        if (beRes.recent_jobs && beRes.recent_jobs.length > 0) {
          const mappedJobs = beRes.recent_jobs.map((j) => ({
            id: `VAC-${j.id}`,
            dbId: j.id,
            title: j.post_name || 'Recruitment Post',
            advertisementNo: j.advt_no || '03/2026',
            postCode: String(j.post_code || '802'),
            startDate: j.start_date || '',
            endDate: j.end_date || '',
            pdfUrl: buildPdfUrl(j.pdf_url || j.document || j.file),
            totalPaidApplicants: j.paid_applicants_count ?? 0,
            totalAppliedCount: j.total_applied_count ?? j.apply_applications_count ?? 0,
            submittedApplications: j.submitted_applications_count ?? j.total_applied_count ?? 0,
          }));
          setJobWiseDetails(mappedJobs);
          if (!selectedJobForApplicants && mappedJobs.length > 0) {
            setSelectedJobForApplicants(mappedJobs[0]);
          }
        }
      } else {
        const res = await getAdminDashboardApi(currentUser?.token);
        if (res.success) {
          setStats(res.stats);
          setJobWiseDetails(res.jobs);
          if (!selectedJobForApplicants && res.jobs?.length > 0) {
            setSelectedJobForApplicants(res.jobs[0]);
          }
        }
      }
    } catch (e) {
      console.warn('Error loading admin dashboard:', e);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const loadCategoriesData = async () => {
    try {
      const res = await getAdminCategoriesApi(categorySearch);
      if (res.success && Array.isArray(res.categories)) {
        setCategoriesList(res.categories);
      } else {
        setCategoriesList([]);
      }
    } catch (e) {
      console.warn('Error loading categories:', e);
      setCategoriesList([]);
    }
  };

  const loadApplicantsData = async (job) => {
    const targetJob = job || selectedJobForApplicants || (jobWiseDetails.length > 0 ? jobWiseDetails[0] : null);
    if (!targetJob) return;

    setIsApplicantsLoading(true);
    setApplicantPage(1);
    try {
      const jobId = targetJob.dbId || targetJob.id || '74';
      const [paidRes, pendingRes] = await Promise.all([
        getAdminJobApplicantsApi(jobId, 'paid', searchQuery),
        getAdminJobApplicantsApi(jobId, 'pending', searchQuery),
      ]);

      const paidList = paidRes.success && Array.isArray(paidRes.applicants) ? paidRes.applicants : [];
      const pendingList = pendingRes.success && Array.isArray(pendingRes.applicants) ? pendingRes.applicants : [];

      setPaidApplicants(paidList);
      setPendingApplicants(pendingList);
    } catch (err) {
      console.warn('Error loading applicants data:', err);
      setPaidApplicants([]);
      setPendingApplicants([]);
    } finally {
      setIsApplicantsLoading(false);
    }
  };

  const loadResultsData = async (job) => {
    const targetJob = job || selectedJobForResults || (jobWiseDetails.length > 0 ? jobWiseDetails[0] : null);
    if (!targetJob) return;

    try {
      const jobId = targetJob.dbId || targetJob.id;
      if (resultsSubTab === 'marks') {
        if (typeof getMarksListApi === 'function') {
          const res = await getMarksListApi(jobId);
          const list = res.marks_list || res.marksList || [];
          if (res.success && list.length > 0) {
            setResultsData(list.map((m, idx) => ({
              id: `RES-${m.applied_id || idx}`,
              rollNo: m.roll_no,
              candidateName: m.applicant_name,
              fatherName: m.father_name,
              category: m.category,
              writtenMarks: parseFloat(m.marks) || 0,
              maxMarks: 85,
              evaluationMarks: 0,
              totalMarks: parseFloat(m.marks) || 0,
              overallRank: idx + 1,
              categoryRank: 1,
              status: 'Qualified',
              isRecommended: true,
            })));
          } else {
            setResultsData([]);
          }
        }
      } else if (resultsSubTab === 'merit') {
        if (typeof getMeritListApi === 'function') {
          const res = await getMeritListApi(jobId, selectedResultCategory);
          const rawList = res.merit_list || res.meritList || [];
          const list = [...rawList].sort((a, b) => (parseFloat(b.marks) || 0) - (parseFloat(a.marks) || 0));
          if (res.success && list.length > 0) {
            setResultsData(list.map((m, idx) => ({
              id: `MERIT-${m.applied_id}`,
              rollNo: m.roll_no,
              candidateName: m.applicant_name,
              fatherName: m.father_name,
              category: m.category,
              writtenMarks: parseFloat(m.marks) || 0,
              maxMarks: 85,
              evaluationMarks: 0,
              totalMarks: parseFloat(m.marks) || 0,
              overallRank: idx + 1,
              categoryRank: idx + 1,
              status: idx < 3 ? 'Selected' : 'Waiting',
              isRecommended: idx < 3,
            })));
          } else {
            setResultsData([]);
          }
        }
      } else if (resultsSubTab === 'consolidate') {
        if (typeof getConsolidateListApi === 'function') {
          const res = await getConsolidateListApi(jobId);
          const list = res.consolidate_list || res.consolidateList || [];
          if (res.success && list.length > 0) {
            setResultsData(list.map((m) => ({
              id: `CONS-${m.applied_id}`,
              rollNo: m.roll_no,
              candidateName: m.applicant_name,
              fatherName: m.father_name,
              category: m.category,
              writtenMarks: parseFloat(m.written_marks) || 0,
              maxMarks: 85,
              evaluationMarks: 15,
              totalMarks: (parseFloat(m.written_marks) || 0) + 15,
              overallRank: m.overall_rank,
              categoryRank: m.overall_rank,
              status: m.is_selected ? 'Selected' : 'Waiting',
              isRecommended: m.is_selected,
            })));
          } else {
            setResultsData([]);
          }
        }
      }
    } catch (e) {
      console.warn('Error loading results data:', e);
      setResultsData([]);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboardData();
    loadCategoriesData();
  }, []);

  useEffect(() => {
    if (activeTab === 'category') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadCategoriesData();
    } else if (activeTab === 'applicants') {
      loadApplicantsData(selectedJobForApplicants);
    } else if (activeTab === 'results') {
      loadResultsData(selectedJobForResults);
    }
  }, [activeTab, resultsSubTab, selectedResultCategory]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const handleOpenPdf = (pdfUrl, title = 'Notification PDF', subtitle = '') => {
    if (!pdfUrl) {
      showAlert({
        type: 'info',
        title: 'PDF Not Available',
        message: 'Advertisement notification PDF not uploaded yet for this post.',
      });
      return;
    }
    setActivePdfUrl(pdfUrl);
    setActivePdfTitle(title || 'Notification PDF');
    setActivePdfSubtitle(subtitle || 'Official Circular');
    setPdfModalVisible(true);
  };

  const handleViewApplicants = (job, initialTab = 'paid') => {
    setSelectedJobForApplicants(job);
    setApplicantPaymentTab(initialTab);
    setApplicantPage(1);
    setApplicantGenderFilter('ALL');
    setSearchQuery('');
    setActiveTab('applicants');
    loadApplicantsData(job);
  };

  /* ---------------------------------------------------- */
  /* TAB 1: DASHBOARD VIEW                                */
  /* ---------------------------------------------------- */
  const renderDashboardView = () => (
    <>
      {/* Quick Metrics Cards Row (Total Category & Total Job) */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <View style={styles.metricTopRow}>
            <Text style={styles.metricValue}>{categoriesList.length}</Text>
            <View style={[styles.metricIconWrap, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="document-text-outline" size={20} color="#0284C7" />
            </View>
          </View>
          <Text style={styles.metricLabel}>Total Category</Text>
        </View>

        <View style={styles.metricCard}>
          <View style={styles.metricTopRow}>
            <Text style={styles.metricValue}>{stats.totalJobs}</Text>
            <View style={[styles.metricIconWrap, { backgroundColor: '#DCFCE7' }]}>
              <MaterialCommunityIcons name="briefcase-outline" size={20} color="#15803D" />
            </View>
          </View>
          <Text style={styles.metricLabel}>Total Job</Text>
        </View>
      </View>

      {/* Section: Job wise Candidate Detail Table */}
      <View style={styles.bodySection}>
        <View style={styles.sectionHeadingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionHeading}>Job wise Candidate Detail</Text>
            <Text style={styles.sectionSubheading}>
              Click any post to view applied candidates
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => {
                setMoreSubTab('report');
                setActiveTab('more');
              }}
              style={styles.fullReportPillBtn}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="table" size={13} color="#FFFFFF" />
              <Text style={styles.fullReportPillText}>Web Table</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onRefresh}
              style={styles.refreshIconBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="reload" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loaderText}>Loading recruitment overview...</Text>
          </View>
        ) : (
          jobWiseDetails.map((item, index) => {
            const isClosed = item.isPast;

            return (
              <View key={item.id || index} style={styles.jobDetailCard}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.srBadge}>
                    <Text style={styles.srBadgeText}>#{index + 1}</Text>
                  </View>

                  <View style={styles.advtBadge}>
                    <Text style={styles.advtText}>Advt: {item.advertisementNo}</Text>
                  </View>

                  <View style={styles.codeBadge}>
                    <Text style={styles.codeText}>Code: {item.postCode}</Text>
                  </View>

                  {isClosed ? (
                    <View style={styles.closedBadge}>
                      <Text style={styles.closedBadgeText}>Closed</Text>
                    </View>
                  ) : (
                    <View style={styles.activeBadge}>
                      <View style={styles.activeDot} />
                      <Text style={styles.activeBadgeText}>Live</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.jobTitleText}>{item.title}</Text>

                <View style={styles.datesGrid}>
                  <View style={styles.dateBlock}>
                    <Text style={styles.dateLabel}>Start Date</Text>
                    <Text style={styles.dateValue}>{item.startDate || '-'}</Text>
                  </View>
                  <View style={styles.dateDivider} />
                  <View style={styles.dateBlock}>
                    <Text style={styles.dateLabel}>End Date</Text>
                    <Text style={[styles.dateValue, isClosed && { color: '#DC2626' }]}>
                      {item.endDate || '-'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooterRow}>
                  <TouchableOpacity
                    style={styles.viewPdfBtn}
                    onPress={() =>
                      handleOpenPdf(
                        item.pdfUrl,
                        item.title || item.postTitle || 'Notification PDF',
                        item.advtNo ? `Advt: ${item.advtNo}` : 'Official Notification'
                      )
                    }
                    activeOpacity={0.8}
                  >
                    <Ionicons name="document-text-outline" size={14} color="#0284C7" />
                    <Text style={styles.viewPdfBtnText}>Notification PDF</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.applicantCountPill}
                    onPress={() => handleViewApplicants(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.applicantCountLabel}>Paid</Text>
                    <Text style={styles.applicantCountNum}>
                      {item.totalPaidApplicants ?? 0}
                    </Text>
                    <Ionicons name="chevron-forward" size={14} color="#0284C7" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>
    </>
  );

  const handleSaveJob = async (jobData) => {
    try {
      if (jobToEdit) {
        // Update existing via backend API
        await updateAdminJobApi(jobToEdit.dbId || jobToEdit.id, jobData);
        showAlert({
          type: 'success',
          title: 'Post Updated',
          message: `Vacancy "${jobData.title}" details have been updated successfully.`,
        });
      } else {
        // Add new via backend API
        await createAdminJobApi(jobData);
        showAlert({
          type: 'success',
          title: 'Recruitment Post Published',
          message: `New recruitment vacancy for "${jobData.title}" (Post Code: ${jobData.postCode}) has been published.`,
        });
      }
      loadDashboardData();
    } catch (e) {
      console.warn('Error saving job:', e);
    }
    setJobToEdit(null);
  };

  const handleDeleteJob = (job) => {
    showAlert({
      type: 'warning',
      title: 'Delete / Archive Vacancy?',
      message: `Are you sure you want to remove "${job.title}" (Code: ${job.postCode}) from the portal?`,
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAdminJobApi(job.dbId || job.id);
              loadDashboardData();
              showAlert({
                type: 'info',
                title: 'Post Removed',
                message: 'Vacancy has been archived.',
              });
            } catch (e) {
              console.warn('Error deleting job:', e);
            }
          },
        },
      ],
    });
  };

  /* ---------------------------------------------------- */
  /* CATEGORY MASTER HANDLERS & VIEW                     */
  /* Web: ysp.nccfdemo.com/Admin/Category                */
  /* ---------------------------------------------------- */
  const handleSaveCategory = async () => {
    if (!catInputName.trim()) {
      showAlert({ type: 'warning', title: 'Name Required', message: 'Enter category name.' });
      return;
    }
    if (!catInputCode.trim()) {
      showAlert({ type: 'warning', title: 'Code Required', message: 'Enter numeric category code (e.g. 01, 27).' });
      return;
    }
    if (!catInputFee.trim()) {
      showAlert({ type: 'warning', title: 'Fee Required', message: 'Enter application fee in rupees (e.g. 1200, 300, 0).' });
      return;
    }

    const feeNum = parseInt(catInputFee.trim(), 10) || 0;

    try {
      if (editingCategoryId) {
        const res = await updateAdminCategoryApi(editingCategoryId, {
          name: catInputName.trim(),
          code: catInputCode.trim(),
          fee: feeNum,
        });
        if (res.success) {
          showAlert({
            type: 'success',
            title: 'Category Updated',
            message: `Category "${catInputName.trim()}" updated successfully in database.`,
          });
        }
      } else {
        const res = await createAdminCategoryApi({
          name: catInputName.trim(),
          code: catInputCode.trim(),
          fee: feeNum,
        });
        if (res.success) {
          showAlert({
            type: 'success',
            title: 'Category Added',
            message: `Category "${catInputName.trim()}" added to portal database.`,
          });
        }
      }
      loadCategoriesData();
    } catch (e) {
      console.warn('Error saving category:', e);
    }

    setEditingCategoryId(null);
    setCatInputName('');
    setCatInputCode('');
    setCatInputFee('');
  };

  const handleEditCategory = (item) => {
    setEditingCategoryId(item.id);
    setCatInputName(item.name);
    setCatInputCode(item.code);
    setCatInputFee(String(item.fee));
  };

  const handleDeleteCategory = (item) => {
    showAlert({
      type: 'warning',
      title: 'Delete Category?',
      message: `Are you sure you want to delete category "${item.name}" (Code: ${item.code})?`,
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAdminCategoryApi(item.id);
              loadCategoriesData();
              showAlert({
                type: 'info',
                title: 'Category Deleted',
                message: `Category "${item.name}" has been removed from database.`,
              });
            } catch (e) {
              console.warn('Error deleting category:', e);
            }
          },
        },
      ],
    });
  };

  const handleCancelCategoryEdit = () => {
    setEditingCategoryId(null);
    setCatInputName('');
    setCatInputCode('');
    setCatInputFee('');
  };

  const renderCategoryView = () => {
    const filteredCategories = categoriesList.filter((cat) => {
      const q = categorySearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        String(cat.code).toLowerCase().includes(q) ||
        String(cat.fee).includes(q);
      if (!matchSearch) return false;
      if (categoryFilterFee === '1200') return cat.fee === 1200;
      if (categoryFilterFee === '300') return cat.fee === 300;
      if (categoryFilterFee === '0') return cat.fee === 0;
      return true;
    });

    return (
      <View style={styles.catContainer}>
        {/* Top Back Breadcrumb Bar */}
        <View style={styles.catBreadcrumbBar}>
          <TouchableOpacity
            style={styles.catBackBtn}
            onPress={() => setActiveTab('dashboard')}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={16} color="#0F172A" />
            <Text style={styles.catBackBtnText}>Dashboard</Text>
          </TouchableOpacity>
        </View>

        {/* 1. Add Category Card (Exact match with Web top card) */}
        <View style={styles.catCardBox}>
          <View style={styles.catCardHeader}>
            <View>
              <Text style={styles.catCardHeading}>
                {editingCategoryId ? `Edit Category (Code: ${catInputCode})` : 'Add Category'}
              </Text>
              <Text style={styles.catCardSub}>
                {editingCategoryId ? 'Modify category name, code or fee' : 'Define new reservation quota & exam fee'}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {editingCategoryId && (
                <TouchableOpacity
                  style={styles.catCancelEditBtn}
                  onPress={handleCancelCategoryEdit}
                  activeOpacity={0.8}
                >
                  <Text style={styles.catCancelEditBtnText}>Cancel</Text>
                </TouchableOpacity>
              )}
              {/* Table and View Setup */}
              <TouchableOpacity
                style={styles.catWebSaveBtn}
                onPress={handleSaveCategory}
                activeOpacity={0.85}
              >
                <Feather name="check" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.catWebSaveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Form Inputs (Name, Code, Fee in 1 Row / responsive) */}
          <View style={styles.catFormGrid}>
            <View style={{ flex: 1.6 }}>
              <Text style={styles.catFieldLabel}>Name</Text>
              <TextInput
                style={styles.catInputField}
                placeholder="Name"
                placeholderTextColor="#94A3B8"
                value={catInputName}
                onChangeText={setCatInputName}
              />
            </View>

            <View style={{ flex: 0.9 }}>
              <Text style={styles.catFieldLabel}>Code</Text>
              <TextInput
                style={styles.catInputField}
                placeholder="Code"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={catInputCode}
                onChangeText={setCatInputCode}
              />
            </View>

            <View style={{ flex: 0.9 }}>
              <Text style={styles.catFieldLabel}>Fee</Text>
              <TextInput
                style={styles.catInputField}
                placeholder="Fee"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={catInputFee}
                onChangeText={setCatInputFee}
              />
            </View>
          </View>
        </View>

        {/* 2. Category List Card (Exact match with Web Table card) */}
        <View style={styles.catCardBox}>
          <View style={styles.catListHeader}>
            <View>
              <Text style={styles.catCardHeading}>Category List</Text>
              <Text style={styles.catCardSub}>
                {categoriesList.length} total categories registered
              </Text>
            </View>

            {/* Quick Fee Filter Badges */}
            <View style={styles.catFeePillRow}>
              {[
                { id: 'all', label: 'All' },
                { id: '1200', label: '₹1200' },
                { id: '300', label: '₹300' },
                { id: '0', label: '₹0' },
              ].map((pill) => (
                <TouchableOpacity
                  key={pill.id}
                  style={[
                    styles.catFeePill,
                    categoryFilterFee === pill.id && styles.catFeePillActive,
                  ]}
                  onPress={() => setCategoryFilterFee(pill.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.catFeePillText,
                      categoryFilterFee === pill.id && styles.catFeePillTextActive,
                    ]}
                  >
                    {pill.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Search Box */}
          <View style={styles.catSearchBox}>
            <Ionicons name="search" size={15} color="#64748B" style={{ marginRight: 6 }} />
            <TextInput
              style={styles.catSearchInput}
              placeholder="Search category name, code (e.g. 01) or fee..."
              placeholderTextColor="#94A3B8"
              value={categorySearch}
              onChangeText={setCategorySearch}
            />
            {categorySearch ? (
              <TouchableOpacity onPress={() => setCategorySearch('')}>
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Table Header: # | Name | Code | Fee | Action */}
          <View style={styles.catTableHeadRow}>
            <Text style={[styles.catTableHeadCell, { flex: 0.4 }]}>#</Text>
            <Text style={[styles.catTableHeadCell, { flex: 2.2 }]}>Name</Text>
            <Text style={[styles.catTableHeadCell, { flex: 0.7, textAlign: 'center' }]}>Code</Text>
            <Text style={[styles.catTableHeadCell, { flex: 0.8, textAlign: 'center' }]}>Fee</Text>
            <Text style={[styles.catTableHeadCell, { flex: 1.1, textAlign: 'center' }]}>Action</Text>
          </View>

          {/* Table Data Rows */}
          {filteredCategories.map((item, index) => {
            const isEditingThis = editingCategoryId === item.id;
            return (
              <View
                key={item.id}
                style={[
                  styles.catTableRow,
                  index % 2 === 1 && styles.catTableRowOdd,
                  isEditingThis && styles.catTableRowActive,
                ]}
              >
                <Text style={[styles.catColIndex, { flex: 0.4 }]}>{index + 1}</Text>
                <Text style={[styles.catColName, { flex: 2.2 }]}>{item.name}</Text>
                <View style={{ flex: 0.7, alignItems: 'center' }}>
                  <Text style={styles.catColCode}>{item.code}</Text>
                </View>
                <Text style={[styles.catColFee, { flex: 0.8, textAlign: 'center' }]}>
                  {item.fee}
                </Text>

                {/* Actions: Teal Edit & Red Delete matching web buttons */}
                <View style={[styles.catActionGroup, { flex: 1.1 }]}>
                  <TouchableOpacity
                    style={styles.catEditBtn}
                    onPress={() => handleEditCategory(item)}
                    activeOpacity={0.8}
                  >
                    <Feather name="edit" size={13} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.catDeleteBtn}
                    onPress={() => handleDeleteCategory(item)}
                    activeOpacity={0.8}
                  >
                    <Feather name="trash-2" size={13} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          {filteredCategories.length === 0 && (
            <View style={styles.catEmptyWrap}>
              <Ionicons name="folder-open-outline" size={32} color="#94A3B8" />
              <Text style={styles.catEmptyText}>No matching categories found</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  /* ---------------------------------------------------- */
  /* TAB 2: JOBS MANAGEMENT                              */
  /* ---------------------------------------------------- */
  const renderJobsView = () => {
    // Filter jobs based on filter tab and search text
    const filteredJobs = jobWiseDetails.filter((job) => {
      if (jobsFilter === 'live' && job.isPast) return false;
      if (jobsFilter === 'closed' && !job.isPast) return false;

      if (jobsSearch.trim()) {
        const q = jobsSearch.toLowerCase().trim();
        const titleMatch = (job.title || '').toLowerCase().includes(q);
        const codeMatch = String(job.postCode || '').toLowerCase().includes(q);
        const advtMatch = (job.advertisementNo || '').toLowerCase().includes(q);
        return titleMatch || codeMatch || advtMatch;
      }
      return true;
    });

    const liveCount = jobWiseDetails.filter((j) => !j.isPast).length;
    const closedCount = jobWiseDetails.filter((j) => j.isPast).length;

    return (
      <View style={styles.bodySection}>
        {/* Top Action Heading */}
        <View style={styles.sectionHeadingRow}>
          <View>
            <Text style={styles.sectionHeading}>Manage Recruitment Posts</Text>
            <Text style={styles.sectionSubheading}>
              Publish, edit & monitor job openings
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addJobBtn}
            onPress={() => {
              setJobToEdit(null);
              setIsJobModalVisible(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addJobBtnText}>New Job</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar for Vacancies */}
        <View style={styles.searchBarContainer}>
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.searchTextInput}
            placeholder="Search by post name, code or advt..."
            placeholderTextColor="#94A3B8"
            value={jobsSearch}
            onChangeText={setJobsSearch}
          />
          {jobsSearch.length > 0 && (
            <TouchableOpacity onPress={() => setJobsSearch('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* 3-Way Filter Pills: All, Live, Closed */}
        <View style={styles.jobsFilterPillsRow}>
          <TouchableOpacity
            style={[styles.jobsFilterPill, jobsFilter === 'all' && styles.jobsFilterPillActive]}
            onPress={() => setJobsFilter('all')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.jobsFilterPillText,
                jobsFilter === 'all' && styles.jobsFilterPillTextActive,
              ]}
            >
              All ({jobWiseDetails.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.jobsFilterPill, jobsFilter === 'live' && styles.jobsFilterPillActive]}
            onPress={() => setJobsFilter('live')}
            activeOpacity={0.8}
          >
            <View style={[styles.statusDotSmall, { backgroundColor: '#16A34A' }]} />
            <Text
              style={[
                styles.jobsFilterPillText,
                jobsFilter === 'live' && styles.jobsFilterPillTextActive,
              ]}
            >
              Live ({liveCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.jobsFilterPill, jobsFilter === 'closed' && styles.jobsFilterPillActive]}
            onPress={() => setJobsFilter('closed')}
            activeOpacity={0.8}
          >
            <View style={[styles.statusDotSmall, { backgroundColor: '#DC2626' }]} />
            <Text
              style={[
                styles.jobsFilterPillText,
                jobsFilter === 'closed' && styles.jobsFilterPillTextActive,
              ]}
            >
              Closed ({closedCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Vacancies List */}
        {filteredJobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons name="briefcase-search-outline" size={42} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Jobs Found</Text>
            <Text style={styles.emptySub}>
              No recruitment posts match &quot;{jobsSearch}&quot;. Try another keyword or create a new job post.
            </Text>
          </View>
        ) : (
          filteredJobs.map((job, idx) => (
            <View key={job.id || idx} style={styles.jobDetailCard}>
              {/* Header Badges */}
              <View style={styles.cardHeaderRow}>
                <View style={styles.codeBadge}>
                  <Text style={styles.codeText}>Code: {job.postCode}</Text>
                </View>
                <View style={styles.advtBadge}>
                  <Text style={styles.advtText}>Advt: {job.advertisementNo}</Text>
                </View>

                {job.isPast ? (
                  <View style={styles.closedBadge}>
                    <Text style={styles.closedBadgeText}>Closed</Text>
                  </View>
                ) : (
                  <View style={styles.activeBadge}>
                    <View style={styles.activeDot} />
                    <Text style={styles.activeBadgeText}>Live</Text>
                  </View>
                )}
              </View>

              {/* Title */}
              <Text style={styles.jobTitleText}>{job.title}</Text>

              {/* Details Grid (Salary, Age, No of posts) */}
              <View style={styles.jobMetaPillRow}>
                <View style={styles.jobMetaPill}>
                  <MaterialCommunityIcons name="currency-inr" size={13} color="#059669" />
                  <Text style={styles.jobMetaPillText}>{job.salary || '₹18,000 - ₹56,900'}</Text>
                </View>
                <View style={styles.jobMetaPill}>
                  <Feather name="calendar" size={12} color="#64748B" />
                  <Text style={styles.jobMetaPillText}>
                    {job.startDate || '-'} to {job.endDate || '-'}
                  </Text>
                </View>
              </View>

              {/* Action Buttons Row */}
              <View style={styles.jobsCardActionRow}>
                {/* View Applicants button */}
                <TouchableOpacity
                  style={styles.jobsApplicantBtn}
                  onPress={() => handleViewApplicants(job)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="account-group-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.jobsApplicantBtnText}>
                    Applicants ({job.totalPaidApplicants ?? 0})
                  </Text>
                </TouchableOpacity>

                {/* View Notification PDF */}
                <TouchableOpacity
                  style={styles.jobsIconActionBtn}
                  onPress={() =>
                    handleOpenPdf(
                      job.pdfUrl,
                      job.title || job.postTitle || 'Notification PDF',
                      job.advtNo ? `Advt: ${job.advtNo}` : 'Official Notification'
                    )
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons name="document-text-outline" size={15} color="#0284C7" />
                  <Text style={[styles.jobsIconActionText, { color: '#0284C7' }]}>PDF</Text>
                </TouchableOpacity>

                {/* Edit Button */}
                <TouchableOpacity
                  style={styles.jobsIconActionBtn}
                  onPress={() => {
                    setJobToEdit(job);
                    setIsJobModalVisible(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Feather name="edit-2" size={14} color="#D97706" />
                  <Text style={[styles.jobsIconActionText, { color: '#D97706' }]}>Edit</Text>
                </TouchableOpacity>

                {/* Delete Button */}
                <TouchableOpacity
                  style={[styles.jobsIconActionBtn, { borderColor: '#FEE2E2', backgroundColor: '#FEF2F2' }]}
                  onPress={() => handleDeleteJob(job)}
                  activeOpacity={0.8}
                >
                  <Feather name="trash-2" size={14} color="#DC2626" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>
    );
  };

  /* ---------------------------------------------------- */
  /* TAB 3: APPLICANTS VIEW */
  /* ---------------------------------------------------- */
  const renderApplicantsView = () => {
    const currentPostTitle = selectedJobForApplicants?.title || 'Field Assistant Gr-I (Job Trainee)';
    const currentPostCode = selectedJobForApplicants?.postCode || '74';

    const sourceData = applicantPaymentTab === 'paid' ? paidApplicants : pendingApplicants;

    const filteredApplicants = sourceData.filter((app) => {
      if (applicantGenderFilter !== 'ALL') {
        const g = resolveGender(app).toLowerCase();
        if (applicantGenderFilter === 'Male' && g !== 'male') return false;
        if (applicantGenderFilter === 'Female' && g !== 'female') return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = String(app.name || '').toLowerCase().includes(q);
        const mobMatch = String(app.mobile || '').includes(q);
        const catMatch = String(app.category || '').toLowerCase().includes(q);
        const emailMatch = String(app.email || '').toLowerCase().includes(q);
        const appNoMatch = String(app.app_no || app.appNo || '').includes(q);
        const rollMatch = String(app.roll_no || app.rollNo || '').includes(q);
        return nameMatch || mobMatch || catMatch || emailMatch || appNoMatch || rollMatch;
      }
      return true;
    });

    const PAGE_SIZE = 20;
    const totalItems = filteredApplicants.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const safePage = Math.min(Math.max(applicantPage, 1), totalPages);
    const startIndex = (safePage - 1) * PAGE_SIZE;
    const paginatedApplicants = filteredApplicants.slice(startIndex, startIndex + PAGE_SIZE);

    const renderPaginationBar = (position = 'top') => {
      if (totalItems <= PAGE_SIZE) return null;
      return (
        <View style={[styles.applicantPaginationCard, position === 'bottom' && { marginTop: 10, marginBottom: 16 }]}>
          <View style={styles.applicantPaginationTop}>
            <Text style={styles.applicantPaginationInfo}>
              Showing {startIndex + 1}–{Math.min(startIndex + paginatedApplicants.length, totalItems)} of {totalItems} candidates
            </Text>
            <View style={styles.applicantPaginationCountBadge}>
              <Text style={styles.applicantPaginationCountText}>Page {safePage} of {totalPages}</Text>
            </View>
          </View>
          <View style={styles.applicantPageControls}>
            <TouchableOpacity
              style={[styles.applicantPageBtn, safePage <= 1 && styles.applicantPageBtnDisabled]}
              disabled={safePage <= 1}
              onPress={() => setApplicantPage((p) => Math.max(1, p - 1))}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={14} color={safePage <= 1 ? '#94A3B8' : '#0F172A'} />
              <Text style={[styles.applicantPageBtnText, safePage <= 1 && { color: '#94A3B8' }]}>Previous</Text>
            </TouchableOpacity>

            <View style={styles.pagePillsRow}>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pNum = i + 1;
                if (totalPages > 5 && safePage > 3) {
                  pNum = safePage - 3 + i;
                  if (pNum > totalPages) pNum = totalPages - (4 - i);
                }
                const isCurr = pNum === safePage;
                return (
                  <TouchableOpacity
                    key={pNum}
                    style={[styles.pageNumberBtn, isCurr && styles.pageNumberBtnActive]}
                    onPress={() => setApplicantPage(pNum)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.pageNumberText, isCurr && styles.pageNumberTextActive]}>
                      {pNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.applicantPageBtn, safePage >= totalPages && styles.applicantPageBtnDisabled]}
              disabled={safePage >= totalPages}
              onPress={() => setApplicantPage((p) => Math.min(totalPages, p + 1))}
              activeOpacity={0.7}
            >
              <Text style={[styles.applicantPageBtnText, safePage >= totalPages && { color: '#94A3B8' }]}>Next</Text>
              <Ionicons name="chevron-forward" size={14} color={safePage >= totalPages ? '#94A3B8' : '#0F172A'} />
            </TouchableOpacity>
          </View>
        </View>
      );
    };

    return (
      <View style={styles.bodySection}>
        {/* Navigation Breadcrumb Bar */}
        <View style={styles.applicantsNavHeader}>
          <TouchableOpacity
            style={styles.applicantsBackBtn}
            onPress={() => setActiveTab('dashboard')}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={16} color="#0F172A" />
            <Text style={styles.applicantsBackBtnText}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.applicantsBackJobsBtn}
            onPress={() => setActiveTab('jobs')}
            activeOpacity={0.8}
          >
            <Feather name="briefcase" size={13} color="#0284C7" style={{ marginRight: 4 }} />
            <Text style={styles.applicantsBackJobsBtnText}>Back to Jobs</Text>
          </TouchableOpacity>
        </View>

        {/* Section Heading & Stats */}
        <View style={styles.sectionHeadingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionHeading}>{currentPostTitle}</Text>
            <Text style={styles.sectionSubheading}>
              Post Code: {currentPostCode}  •  Advt: {selectedJobForApplicants?.advertisementNo || '03/2026'}
            </Text>
          </View>
        </View>

        {/* 2 Primary Tabs: FEE PAID vs FEE INCOMPLETE */}
        <View style={styles.applicantPaymentTabsRow}>
          {/* Tab 1: FEE PAID */}
          <TouchableOpacity
            style={[
              styles.paymentTabBtn,
              applicantPaymentTab === 'paid' && styles.paymentTabBtnActivePaid,
            ]}
            onPress={() => {
              setApplicantPaymentTab('paid');
              setApplicantPage(1);
            }}
            activeOpacity={0.8}
          >
            <View style={styles.paymentTabInner}>
              <View
                style={[
                  styles.paymentTabIconBadge,
                  applicantPaymentTab === 'paid'
                    ? { backgroundColor: '#DCFCE7' }
                    : { backgroundColor: '#F1F5F9' },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={applicantPaymentTab === 'paid' ? '#15803D' : '#64748B'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.paymentTabTitle,
                    applicantPaymentTab === 'paid' && styles.paymentTabTitleActivePaid,
                  ]}
                >
                  Fee Paid
                </Text>
                <Text style={styles.paymentTabSub}>Verified ({paidApplicants.length})</Text>
              </View>
              <View
                style={[
                  styles.paymentTabCountPill,
                  applicantPaymentTab === 'paid'
                    ? styles.paymentTabCountPillActivePaid
                    : styles.paymentTabCountPillInactive,
                ]}
              >
                <Text
                  style={[
                    styles.paymentTabCountText,
                    applicantPaymentTab === 'paid' && styles.paymentTabCountTextActivePaid,
                  ]}
                >
                  {paidApplicants.length}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Tab 2: FEE INCOMPLETE / PENDING */}
          <TouchableOpacity
            style={[
              styles.paymentTabBtn,
              applicantPaymentTab === 'pending' && styles.paymentTabBtnActivePending,
            ]}
            onPress={() => {
              setApplicantPaymentTab('pending');
              setApplicantPage(1);
            }}
            activeOpacity={0.8}
          >
            <View style={styles.paymentTabInner}>
              <View
                style={[
                  styles.paymentTabIconBadge,
                  applicantPaymentTab === 'pending'
                    ? { backgroundColor: '#FEF3C7' }
                    : { backgroundColor: '#F1F5F9' },
                ]}
              >
                <Ionicons
                  name="alert-circle"
                  size={16}
                  color={applicantPaymentTab === 'pending' ? '#D97706' : '#64748B'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.paymentTabTitle,
                    applicantPaymentTab === 'pending' && styles.paymentTabTitleActivePending,
                  ]}
                >
                  Fee Incomplete
                </Text>
                <Text style={styles.paymentTabSub}>Pending ({pendingApplicants.length})</Text>
              </View>
              <View
                style={[
                  styles.paymentTabCountPill,
                  applicantPaymentTab === 'pending'
                    ? styles.paymentTabCountPillActivePending
                    : styles.paymentTabCountPillInactive,
                ]}
              >
                <Text
                  style={[
                    styles.paymentTabCountText,
                    applicantPaymentTab === 'pending' && styles.paymentTabCountTextActivePending,
                  ]}
                >
                  {pendingApplicants.length}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={styles.searchBarContainer}>
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.searchTextInput}
            placeholder={
              applicantPaymentTab === 'paid'
                ? 'Search paid candidates by name, roll no, mobile...'
                : 'Search incomplete applicants by name, mobile, email...'
            }
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setApplicantPage(1);
            }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => {
              setSearchQuery('');
              setApplicantPage(1);
            }}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Quick Filter Badges (Gender / Total) */}
        <View style={styles.applicantFilterChipsRow}>
          {[
            { id: 'ALL', label: `All (${sourceData.length})` },
            { id: 'Male', label: `Male (${sourceData.filter((a) => resolveGender(a).toLowerCase() === 'male').length})` },
            { id: 'Female', label: `Female (${sourceData.filter((a) => resolveGender(a).toLowerCase() === 'female').length})` },
          ].map((chip) => {
            const isActive = applicantGenderFilter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                style={[styles.applicantGenderChip, isActive && styles.applicantGenderChipActive]}
                onPress={() => {
                  setApplicantGenderFilter(chip.id);
                  setApplicantPage(1);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.applicantGenderChipText, isActive && styles.applicantGenderChipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Applicants Card List */}
        {isApplicantsLoading ? (
          <View style={{ padding: 30, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ marginTop: 10, fontSize: 13, color: '#64748B' }}>Fetching applicants from database...</Text>
          </View>
        ) : filteredApplicants.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons name="account-search-outline" size={42} color="#94A3B8" />
            <Text style={styles.emptyTitle}>
              {applicantPaymentTab === 'paid' ? 'No Paid Candidates Found' : 'No Incomplete Payments Found'}
            </Text>
            <Text style={styles.emptySub}>
              {applicantPaymentTab === 'paid'
                ? 'No candidates with verified fee payment match your search query or filter.'
                : 'No candidates with incomplete fee payment match your search query or filter.'}
            </Text>
          </View>
        ) : (
          <>
            {renderPaginationBar('top')}

            {paginatedApplicants.map((item, index) => {
              const serialNumber = startIndex + index + 1;
              return (
                <TouchableOpacity
                  key={item.id || item.applied_id || index}
                  style={styles.applicantCard}
                  activeOpacity={0.92}
                  onPress={() => {
                    setSelectedApplicantForDetail(item);
                    setIsApplicantDetailVisible(true);
                  }}
                >
                  {/* Top Row: Sr. No., Name & Father, Payment Status Badge */}
                  <View style={styles.applicantCardTop}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <View style={styles.srNoBadge}>
                          <Text style={styles.srNoBadgeText}>#{serialNumber}</Text>
                        </View>
                        <Text style={styles.applicantName}>{item.name}</Text>
                      </View>
                      <Text style={styles.applicantFather}>Father: {item.fatherName || item.father_name || '-'}</Text>
                    </View>

                    {applicantPaymentTab === 'paid' ? (
                      <View style={styles.feePaidBadge}>
                        <Ionicons name="checkmark-circle" size={12} color="#15803D" />
                        <Text style={styles.feePaidText}>{item.fee_status || 'Fee Paid'}</Text>
                      </View>
                    ) : (
                      <View style={styles.feePendingBadge}>
                        <Ionicons name="time-outline" size={12} color="#B45309" />
                        <Text style={styles.feePendingText}>{item.fee_status || 'Payment Incomplete'}</Text>
                      </View>
                    )}
                  </View>

                  {/* Meta Grid 1: Category & Gender */}
                  <View style={styles.applicantMetaGrid}>
                    <View style={styles.metaItem}>
                      <Text style={styles.metaLabel}>Category</Text>
                      <Text style={styles.metaVal}>{item.category || '-'}</Text>
                    </View>
                    <View style={[styles.metaItem, { flex: 0.45 }]}>
                      <Text style={styles.metaLabel}>Gender</Text>
                      <Text style={styles.metaVal}>{resolveGender(item)}</Text>
                    </View>
                  </View>

                  {/* Meta Grid 2: Email-Id & Mobile */}
                  <View style={[styles.applicantMetaGrid, { marginTop: -4 }]}>
                    <View style={styles.metaItem}>
                      <Text style={styles.metaLabel}>Email-Id</Text>
                      <Text style={styles.metaVal} numberOfLines={1}>{item.email || '-'}</Text>
                    </View>
                    <View style={[styles.metaItem, { flex: 0.8 }]}>
                      <Text style={styles.metaLabel}>Mobile No</Text>
                      <Text style={styles.metaVal}>+91 {item.mobile || '-'}</Text>
                    </View>
                  </View>

                  {/* Action Row */}
                  <View style={styles.applicantActionRow}>
                    {applicantPaymentTab === 'paid' ? (
                      <TouchableOpacity
                        style={styles.cardFeeReceiptBtn}
                        onPress={async () => {
                          try {
                            const res = await getAdminApplicantFeeReceiptApi(item.applied_id || item.id);
                            if (res.success && res.receipt) {
                              setSelectedReceiptApplicant(res.receipt);
                            } else {
                              setSelectedReceiptApplicant(item);
                            }
                          } catch (e) {
                            setSelectedReceiptApplicant(item);
                          }
                          setIsFeeReceiptVisible(true);
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="receipt-outline" size={15} color="#0D9488" />
                        <Text style={styles.cardFeeReceiptBtnText}>Fee Receipt (Click Here)</Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <View style={styles.cardPendingNoticePill}>
                          <Ionicons name="alert-circle-outline" size={14} color="#B45309" />
                          <Text style={styles.cardPendingNoticeText}>Fee Incomplete / Unpaid</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.cardViewCandidateBtn}
                          onPress={() => {
                            setSelectedApplicantForDetail(item);
                            setIsApplicantDetailVisible(true);
                          }}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="person-outline" size={14} color="#0284C7" />
                          <Text style={styles.cardViewCandidateBtnText}>View Details</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}

            {renderPaginationBar('bottom')}
          </>
        )}
      </View>
    );
  };

  /* ---------------------------------------------------- */
  /* TAB 4: EXAM / ADMIT CARD MANAGEMENT                  */
  /* ---------------------------------------------------- */
  const renderExamView = () => (
    <AdminExamSection
      jobs={jobWiseDetails}
      initialSubTab={examSubTab}
      showAlert={showAlert}
      onOpenPdf={(url, title, sub, html) => {
        setActivePdfUrl(url || '');
        setActivePdfHtml(html || null);
        setActivePdfTitle(title || 'Document');
        setActivePdfSubtitle(sub || '');
        setPdfModalVisible(true);
      }}
    />
  );

  /* ---------------------------------------------------- */
  /* TAB 4: RESULTS & MERIT                               */
  /* ---------------------------------------------------- */
  const renderResultsView = () => {
    const activeJob =
      selectedJobForResults || (jobWiseDetails.length > 0 ? jobWiseDetails[0] : null);

    const filteredMarksData = resultsData.filter((item) => {
      const q = resultsSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.rollNo.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (selectedResultCategory !== 'All' && !item.category.includes(selectedResultCategory)) {
        return false;
      }
      return true;
    });

    const handleUploadSpreadsheet = () => {
      setUploadedMarksFile('evaluated_marks_batch_032026.xlsx');
      showAlert({
        type: 'success',
        title: 'Marks Sheet Attached',
        message: 'Successfully attached evaluated_marks_batch_032026.xlsx. Ready to import scores.',
      });
    };

    const handleProcessBatchMarks = () => {
      showAlert({
        type: 'success',
        title: 'Scores Processed',
        message: `Evaluation marks for "${activeJob?.title || 'Selected Post'}" have been processed and compiled into Merit Lists.`,
      });
      setResultsSubTab('marks');
    };

    const handleAddSingleScore = async () => {
      if (!manualRollNo.trim() || !manualMarks.trim()) {
        showAlert({
          type: 'warning',
          title: 'Missing Fields',
          message: 'Please provide both Roll Number and Marks Obtained.',
        });
        return;
      }

      const scoreNum = parseFloat(manualMarks.trim()) || 0;
      try {
        await uploadMarksApi({
          roll_no: manualRollNo.trim(),
          marks: scoreNum,
        });
        loadResultsData();
      } catch (e) {
        console.warn('Marks upload error:', e);
      }

      const rollVal = manualRollNo.trim();
      setManualRollNo('');
      setManualName('');
      setManualMarks('');
      showAlert({
        type: 'success',
        title: 'Score Recorded',
        message: `Marks recorded in database for Roll No: ${rollVal}`,
      });
    };

    return (
      <View style={styles.resultsContainer}>
        {/* Header Title */}
        <View style={styles.resultsHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.resultsHeaderTitle}>Results & Merit Portal</Text>
            <Text style={styles.resultsHeaderSub}>
              Evaluation scores, category-wise merit & selection lists
            </Text>
          </View>
          <View style={styles.resultsTrophyBadge}>
            <Ionicons name="trophy" size={20} color="#D97706" />
          </View>
        </View>

        {/* 4-Pill Sub-Navigation */}
        <View style={styles.resultsSubNav}>
          {[
            { id: 'upload', label: 'Upload Marks', icon: 'cloud-upload-outline' },
            { id: 'marks', label: 'Marks List', icon: 'stats-chart-outline' },
            { id: 'merit', label: 'Merit List', icon: 'ribbon-outline' },
            { id: 'consolidate', label: 'Consolidate', icon: 'documents-outline' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.resultsSubNavItem,
                resultsSubTab === tab.id && styles.resultsSubNavItemActive,
              ]}
              onPress={() => setResultsSubTab(tab.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={tab.icon}
                size={13}
                color={resultsSubTab === tab.id ? '#FFFFFF' : '#64748B'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.resultsSubNavText,
                  resultsSubTab === tab.id && styles.resultsSubNavTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ==================================================== */}
        {/* Table and View Setup */}
        {/* ==================================================== */}
        {resultsSubTab === 'upload' && (
          <AdminUploadMarksSection
            jobs={jobWiseDetails}
            showAlert={showAlert}
            onMarksUploaded={() => {
              loadResultsData();
              setResultsSubTab('marks');
            }}
          />
        )}

        {/* ==================================================== */}
        {/* Table and View Setup */}
        {/* ==================================================== */}
        {resultsSubTab === 'marks' && (
          <AdminMarksListSection
            jobs={jobWiseDetails}
            showAlert={showAlert}
          />
        )}

        {/* ==================================================== */}
        {/* Table and View Setup */}
        {/* ==================================================== */}
        {resultsSubTab === 'merit' && (
          <AdminMeritListSection
            jobs={jobWiseDetails}
            showAlert={showAlert}
          />
        )}

        {/* ==================================================== */}
        
        {/* ==================================================== */}
        {resultsSubTab === 'consolidate' && (
          <AdminConsolidateListSection
            jobs={jobWiseDetails}
            showAlert={showAlert}
          />
        )}
      </View>
    );
  };

  /* ---------------------------------------------------- */
  /* TAB 5: MORE (REPORT & ADMIN UTILITIES)               */
  /* ---------------------------------------------------- */
  const renderMoreView = () => (
    <View style={{ paddingTop: 10 }}>
      {/* Sub-navigation tabs inside More page */}
      <View style={styles.moreSubTabNav}>
        <TouchableOpacity
          style={[styles.moreSubTabBtn, moreSubTab === 'report' && styles.moreSubTabBtnActive]}
          onPress={() => {
            setMoreSubTab('report');
            setSelectedUtility(null);
          }}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="file-document-outline"
            size={16}
            color={moreSubTab === 'report' ? '#0F766E' : '#64748B'}
          />
          <Text
            style={[
              styles.moreSubTabBtnText,
              moreSubTab === 'report' && styles.moreSubTabBtnTextActive,
            ]}
          >
            Job Report
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.moreSubTabBtn, moreSubTab === 'utilities' && styles.moreSubTabBtnActive]}
          onPress={() => setMoreSubTab('utilities')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="tools"
            size={16}
            color={moreSubTab === 'utilities' ? '#0F766E' : '#64748B'}
          />
          <Text
            style={[
              styles.moreSubTabBtnText,
              moreSubTab === 'utilities' && styles.moreSubTabBtnTextActive,
            ]}
          >
            Admin Utilities
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sub-view 1: Job Report (/Admin/Report) */}
      {moreSubTab === 'report' && (
        <AdminReportSection
          jobs={jobWiseDetails}
          showAlert={showAlert}
          onSelectApplicantDetail={(applicant) => {
            setSelectedApplicantForDetail(applicant);
            setIsApplicantDetailVisible(true);
          }}
        />
      )}

      {/* Sub-view 2: Admin Utilities */}
      {moreSubTab === 'utilities' && (
        selectedUtility === 'candidate_password' ? (
          <AdminCandidatePasswordSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
          />
        ) : selectedUtility === 'change_exam_date' ? (
          <AdminChangeExamDateSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
            onExamDateUpdated={loadDashboardData}
            jobs={jobWiseDetails}
          />
        ) : selectedUtility === 'change_venue' ? (
          <AdminChangeVenueSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
            onVenueUpdated={loadDashboardData}
            jobs={jobWiseDetails}
          />
        ) : selectedUtility === 'admit_card_schedule' ? (
          <AdminAdmitCardScheduleSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
            jobs={jobWiseDetails}
          />
        ) : selectedUtility === 'activate_login' ? (
          <AdminActivateLoginSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
          />
        ) : selectedUtility === 'admin_change_password' ? (
          <AdminChangePasswordSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
            currentUser={currentUser}
          />
        ) : selectedUtility === 'remove_roll_number' ? (
          <AdminRemoveRollNumberSection
            showAlert={showAlert}
            onBack={() => setSelectedUtility(null)}
            onRollNumbersRemoved={loadDashboardData}
            jobs={jobWiseDetails}
          />
        ) : (
          <View style={styles.bodySection}>
            <Text style={styles.sectionHeading}>Admin Utilities & Candidate Support</Text>
            <Text style={styles.sectionSubheading}>Account recovery & examination tools</Text>

            <View style={{ marginTop: 14, gap: 10 }}>
              {[
                {
                  icon: 'stats-chart-outline',
                  title: 'Report',
                  sub: 'Job wise candidate summary and detailed report',
                  action: () => {
                    setSelectedUtility(null);
                    setMoreSubTab('report');
                  },
                },
                {
                  icon: 'calendar-number-outline',
                  title: 'Admit Card Schedule',
                  sub: 'Configure candidate admit card download dates',
                  action: () => setSelectedUtility('admit_card_schedule'),
                },
                {
                  icon: 'calendar-outline',
                  title: 'Change Exam Date',
                  sub: 'Reschedule examination date & time',
                  action: () => setSelectedUtility('change_exam_date'),
                },
                {
                  icon: 'business-outline',
                  title: 'Change Venues',
                  sub: 'Update examination venue for scheduled jobs',
                  action: () => setSelectedUtility('change_venue'),
                },
                {
                  icon: 'trash-bin-outline',
                  title: 'Remove Roll Number',
                  sub: 'Reset roll numbers & exam details for a job',
                  action: () => setSelectedUtility('remove_roll_number'),
                },
                {
                  icon: 'shield-checkmark-outline',
                  title: 'Activate Login',
                  sub: 'Manually verify & unlock candidate account',
                  action: () => setSelectedUtility('activate_login'),
                },
                {
                  icon: 'key-outline',
                  title: 'Candidate Change Password',
                  sub: 'Reset candidate account credentials',
                  action: () => setSelectedUtility('candidate_password'),
                },
                {
                  icon: 'key',
                  title: 'Change Password',
                  sub: 'Update administrator account password',
                  action: () => setSelectedUtility('admin_change_password'),
                },
                {
                  icon: 'pricetag-outline',
                  title: 'Category Master',
                  sub: 'Configure reservation categories & fees',
                  action: () => setActiveTab('category'),
                },
                {
                  icon: 'reader-outline',
                  title: 'Attendance Sheet',
                  sub: 'Generate & print candidate attendance sheets',
                  action: () => {
                    setExamSubTab('attendance_sheet');
                    setActiveTab('exam');
                  },
                },
                { icon: 'card-outline', title: 'Single Transaction ID Updation', sub: 'Manually verify SBI ePay transaction' },
              ].map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.utilityItem}
                  onPress={
                    item.action
                      ? item.action
                      : () =>
                          showAlert({
                            type: 'info',
                            title: item.title,
                            message: `${item.sub}.`,
                          })
                  }
                  activeOpacity={0.7}
                >
                  <Ionicons name={item.icon} size={20} color={colors.primary} style={{ marginRight: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.utilityTitle}>{item.title}</Text>
                    <Text style={styles.utilitySub}>{item.sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={[styles.utilityItem, { marginTop: 10, borderColor: '#FCA5A5' }]}
                onPress={onLogout}
                activeOpacity={0.7}
              >
                <Feather name="log-out" size={18} color="#DC2626" style={{ marginRight: 12 }} />
                <Text style={[styles.utilityTitle, { color: '#DC2626', fontWeight: '800' }]}>
                  Logout Administrator
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.screenWrapper}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor="#FFFFFF"
            />
          }
        >
          {/* Admin Header with Gradient Banner */}
          <LinearGradient
            colors={['#06381D', '#0A5C30', '#107C42']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            {/* Top Control Bar */}
            <View style={styles.topBar}>
              <TouchableOpacity
                onPress={onNavigateToHome}
                style={styles.headerPillBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="globe-outline" size={14} color="#FFFFFF" />
                <Text style={styles.headerPillText}>Public Portal</Text>
              </TouchableOpacity>

              <View style={styles.headerRightGroup}>
                <View style={styles.adminRoleBadge}>
                  <MaterialCommunityIcons name="shield-check" size={13} color="#86EFAC" />
                  <Text style={styles.adminRoleText}>ADMIN</Text>
                </View>

                <TouchableOpacity
                  onPress={onLogout}
                  style={styles.logoutBtn}
                  activeOpacity={0.8}
                >
                  <Feather name="log-out" size={13} color="#FCA5A5" />
                  <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Title */}
            <View style={styles.titleSection}>
              <Text style={styles.mainTitle}>Recruitment Management System</Text>
              <Text style={styles.subTitle}>
                Dr. YS Parmar University of Horticulture & Forestry, Nauni
              </Text>
            </View>

            {/* Logged in admin card */}
            <View style={styles.adminProfileCard}>
              <View style={styles.adminAvatarCircle}>
                <Text style={styles.adminAvatarText}>
                  {currentUser?.fullName ? currentUser.fullName.charAt(0).toUpperCase() : 'A'}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.adminName}>
                  {currentUser?.fullName || 'University Administrator'}
                </Text>
                <Text style={styles.adminEmail}>
                  {currentUser?.email || 'admin@yspuniversity.ac.in'}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* Tab Content Switching */}
          {activeTab === 'dashboard' && renderDashboardView()}
          {activeTab === 'category' && renderCategoryView()}
          {activeTab === 'jobs' && renderJobsView()}
          {activeTab === 'applicants' && renderApplicantsView()}
          {activeTab === 'exam' && renderExamView()}
          {activeTab === 'results' && renderResultsView()}
          {activeTab === 'more' && renderMoreView()}
        </ScrollView>

        {/* ---------------------------------------------------- */}
        {/* PERSISTENT MODERN BOTTOM TAB BAR                    */}
        {/* ---------------------------------------------------- */}
        <View style={[styles.bottomTabBar, { paddingBottom: bottomInset }]}>
          {/* Tab 1: Dashboard */}
          <TouchableOpacity
            style={styles.tabBarItem}
            onPress={() => setActiveTab('dashboard')}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={activeTab === 'dashboard' ? 'view-dashboard' : 'view-dashboard-outline'}
              size={22}
              color={activeTab === 'dashboard' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabBarLabel,
                activeTab === 'dashboard' && styles.tabBarLabelActive,
              ]}
            >
              Dashboard
            </Text>
          </TouchableOpacity>

          {/* Tab 2: Jobs */}
          <TouchableOpacity
            style={styles.tabBarItem}
            onPress={() => setActiveTab('jobs')}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={activeTab === 'jobs' ? 'briefcase' : 'briefcase-outline'}
              size={22}
              color={activeTab === 'jobs' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabBarLabel,
                activeTab === 'jobs' && styles.tabBarLabelActive,
              ]}
            >
              Jobs
            </Text>
          </TouchableOpacity>

          {/* Tab 3: Exam/Admit */}
          <TouchableOpacity
            style={styles.tabBarItem}
            onPress={() => setActiveTab('exam')}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={activeTab === 'exam' ? 'card-account-details' : 'card-account-details-outline'}
              size={22}
              color={activeTab === 'exam' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabBarLabel,
                activeTab === 'exam' && styles.tabBarLabelActive,
              ]}
            >
              Exam/Admit
            </Text>
          </TouchableOpacity>

          {/* Tab 4: Results & Merit */}
          <TouchableOpacity
            style={styles.tabBarItem}
            onPress={() => setActiveTab('results')}
            activeOpacity={0.7}
          >
            <Ionicons
              name={activeTab === 'results' ? 'trophy' : 'trophy-outline'}
              size={22}
              color={activeTab === 'results' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabBarLabel,
                activeTab === 'results' && styles.tabBarLabelActive,
              ]}
            >
              Results
            </Text>
          </TouchableOpacity>

          {/* Tab 5: More */}
          <TouchableOpacity
            style={styles.tabBarItem}
            onPress={() => setActiveTab('more')}
            activeOpacity={0.7}
          >
            <Ionicons
              name={activeTab === 'more' ? 'ellipsis-horizontal-circle' : 'ellipsis-horizontal-circle-outline'}
              size={22}
              color={activeTab === 'more' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabBarLabel,
                activeTab === 'more' && styles.tabBarLabelActive,
              ]}
            >
              More
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Admin Add/Edit Job Modal Form */}
      <AdminJobModal
        key={jobToEdit ? `edit-${jobToEdit.id}` : `new-${isJobModalVisible}`}
        visible={isJobModalVisible}
        jobToEdit={jobToEdit}
        onClose={() => {
          setIsJobModalVisible(false);
          setJobToEdit(null);
        }}
        onSaveJob={handleSaveJob}
        showAlert={showAlert}
      />

      {/* Admin Candidate Application Detail & PDF Modal */}
      <AdminApplicantDetailModal
        visible={isApplicantDetailVisible}
        applicant={selectedApplicantForDetail}
        postName={selectedJobForApplicants?.title}
        onClose={() => {
          setIsApplicantDetailVisible(false);
          setSelectedApplicantForDetail(null);
        }}
        onOpenFeeReceipt={async (app) => {
          try {
            const res = await getAdminApplicantFeeReceiptApi(app.applied_id || app.id);
            if (res.success && res.receipt) {
              setSelectedReceiptApplicant(res.receipt);
            } else {
              setSelectedReceiptApplicant(app);
            }
          } catch {
            setSelectedReceiptApplicant(app);
          }
          setIsFeeReceiptVisible(true);
        }}
        onOpenEdit={(app) => {
          showAlert({
            type: 'info',
            title: 'Edit Candidate Form',
            message: `Admin correction window for "${app.name}" (#${app.appNo}) will allow modifying entered academic marks, address and domicile status.`,
          });
        }}
        showAlert={showAlert}
      />

      
      <FeeReceiptModal
        visible={isFeeReceiptVisible}
        applicant={selectedReceiptApplicant}
        postTitle={selectedJobForApplicants?.title || 'Field Assistant Gr-I (Job Trainee)'}
        postCode={selectedJobForApplicants?.postCode || '802'}
        onClose={() => {
          setIsFeeReceiptVisible(false);
          setSelectedReceiptApplicant(null);
        }}
      />
      {/* In-App PDF Document Viewer with Explicit Close Option */}
      <PdfViewerModal
        visible={pdfModalVisible}
        pdfUrl={activePdfUrl}
        htmlContent={activePdfHtml}
        title={activePdfTitle}
        subtitle={activePdfSubtitle}
        onClose={() => {
          setPdfModalVisible(false);
          setActivePdfHtml(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#06381D',
  },
  screenWrapper: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    paddingBottom: 24,
  },
  headerGradient: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 36 : 14,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  headerPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.4)',
  },
  adminRoleText: {
    color: '#86EFAC',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  logoutText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
  },
  titleSection: {
    marginTop: 2,
    marginBottom: 12,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  subTitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
    fontWeight: '500',
  },
  adminProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  adminAvatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminAvatarText: {
    color: '#0A5C30',
    fontWeight: '800',
    fontSize: 14,
  },
  adminName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  adminEmail: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
  },

  /* Metrics Cards (Row of 3 cards) */
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: -16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  metricTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
  },
  metricIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },

  /* Body Section */
  bodySection: {
    paddingHorizontal: 16,
    marginTop: 18,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubheading: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  refreshIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EAF6EE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Job Detail Card */
  jobDetailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  srBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  srBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  advtBadge: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  advtText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  codeBadge: {
    backgroundColor: '#EAF6EE',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  codeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 'auto',
    gap: 4,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16A34A',
  },
  closedBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 'auto',
  },
  closedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
  },
  jobTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 20,
    marginBottom: 10,
  },
  datesGrid: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  dateBlock: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  dateValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  dateDivider: {
    width: 1,
    height: '100%',
    backgroundColor: '#E2E8F0',
    marginHorizontal: 10,
  },

  /* Footer action row */
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  viewPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  viewPdfBtnText: {
    color: '#0284C7',
    fontSize: 11,
    fontWeight: '700',
  },
  applicantCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 5,
  },
  applicantCountLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  applicantCountNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0284C7',
  },
  addJobBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  addJobBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  /* Jobs Tab Specific Styles */
  jobsFilterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  jobsFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 5,
  },
  jobsFilterPillActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  jobsFilterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  jobsFilterPillTextActive: {
    color: colors.primary,
  },
  statusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  jobMetaPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  jobMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  jobMetaPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  jobsCardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  jobsApplicantBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 5,
  },
  jobsApplicantBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  jobsIconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 4,
  },
  jobsIconActionText: {
    fontSize: 11,
    fontWeight: '700',
  },

  /* Applicants Tab Styles */
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
    gap: 8,
  },
  searchTextInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  applicantCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  jobSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
    maxWidth: 220,
  },
  jobSelectChipActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  jobSelectChipCode: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
  },
  jobSelectChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  jobSelectChipTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  applicantCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  applicantName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  applicantFather: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  feePaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  feePaidText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  feePendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  feePendingText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  applicantMetaGrid: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 8,
    marginBottom: 10,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  metaVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 1,
  },
  applicantActionRow: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionPillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF6EE',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  actionPillBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },

  /* Modules / More list */
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  moduleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  moduleSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  utilityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  utilityTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  utilitySub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },

  /* Modern Persistent Bottom Tab Bar */
  bottomTabBar: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 12,
    paddingTop: 8,
  },
  tabBarItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 3,
  },
  tabBarLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },

  /* Loader */
  loaderWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loaderText: {
    marginTop: 10,
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
  },

  /* Category Shortcut Banner on Dashboard */
  categoryShortcutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 14,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 14,
    gap: 10,
  },
  categoryShortcutIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryShortcutTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0369A1',
  },
  categoryShortcutSub: {
    fontSize: 11,
    color: '#0284C7',
    marginTop: 2,
  },
  categoryShortcutBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    gap: 3,
  },
  categoryShortcutBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },

  /* Category Screen Container */
  catContainer: {
    padding: 16,
  },
  catBreadcrumbBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  catBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  catBackBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  catUrlPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  catUrlText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },

  /* Category Card Boxes */
  catCardBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  catCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  catCardHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  catCardSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  catCancelEditBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  catCancelEditBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  catWebSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0EA5E9', 
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
  },
  catWebSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  /* Form Grid */
  catFormGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  catFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  catInputField: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#0F172A',
  },

  /* List Header */
  catListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  catFeePillRow: {
    flexDirection: 'row',
    gap: 4,
  },
  catFeePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catFeePillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catFeePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  catFeePillTextActive: {
    color: '#FFFFFF',
  },

  /* Search */
  catSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 12,
  },
  catSearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
  },

  /* Table */
  catTableHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 4,
  },
  catTableHeadCell: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  catTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  catTableRowOdd: {
    backgroundColor: '#FAFAFA',
  },
  catTableRowActive: {
    backgroundColor: '#EAF6EE',
  },
  catColIndex: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  catColName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
    lineHeight: 16,
    paddingRight: 6,
  },
  catColCode: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catColFee: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  catActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  catEditBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#14B8A6', 
    alignItems: 'center',
    justifyContent: 'center',
  },
  catDeleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#EF4444', 
    alignItems: 'center',
    justifyContent: 'center',
  },
  catEmptyWrap: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  catEmptyText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 6,
    fontWeight: '600',
  },

  /* TAB 4: RESULTS & MERIT STYLES */
  resultsContainer: {
    padding: 16,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  resultsHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  resultsHeaderSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  resultsTrophyBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsSubNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    gap: 4,
  },
  resultsSubNavItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  resultsSubNavItemActive: {
    backgroundColor: colors.primary,
  },
  resultsSubNavText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  resultsSubNavTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  postSelectorWrap: {
    marginBottom: 12,
  },
  postSelectorLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  postChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 130,
  },
  postChipActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  postChipCode: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284C7',
  },
  postChipCodeActive: {
    color: colors.primary,
  },
  postChipTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  postChipTitleActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  resultsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  resultsCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  resultsCardSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10,
  },
  resultsCardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  testTypeRow: {
    gap: 8,
    marginTop: 6,
  },
  testTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  testTypeChipActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  testTypeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  testTypeChipTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  uploadMarksDropBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginTop: 4,
  },
  uploadMarksIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadMarksFileName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  uploadMarksFileHint: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  chooseSpreadsheetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  chooseSpreadsheetBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  templateDownloadRow: {
    marginTop: 10,
    alignItems: 'flex-start',
  },
  templateDownloadText: {
    fontSize: 11,
    color: '#0284C7',
    fontWeight: '700',
  },
  processMarksBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    marginTop: 14,
    elevation: 2,
  },
  processMarksBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  manualEntryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  manualFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
  },
  manualInputField: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 12,
    color: '#0F172A',
  },
  addScoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284C7',
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 12,
  },
  addScoreBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  resultsMetricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  resultsMiniMetric: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  resultsMiniValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  resultsMiniLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  resultsSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 10,
  },
  resultsSearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
  },
  resultsFilterPillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  resultsFilterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  resultsFilterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  resultsFilterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  resultsFilterPillTextActive: {
    color: '#FFFFFF',
  },
  exportPdfLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  scoreItemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scoreItemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scoreCandName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  scoreCandSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  scoreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  scoreBadgePass: {
    backgroundColor: '#DCFCE7',
  },
  scoreBadgeWait: {
    backgroundColor: '#FEF3C7',
  },
  scoreBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scoreBadgeTextPass: {
    color: '#15803D',
  },
  scoreBadgeTextWait: {
    color: '#D97706',
  },
  scoreDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scoreCell: {
    flex: 1,
    alignItems: 'center',
  },
  scoreCellLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#64748B',
  },
  scoreCellValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 1,
  },
  scoreCellDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#E2E8F0',
  },
  cutoffBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  cutoffIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cutoffTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#14532D',
  },
  cutoffSub: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 2,
    fontWeight: '600',
  },
  pdfDownloadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0284C7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  pdfDownloadPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  meritItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  meritItemCardGold: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  meritItemCardSilver: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
  },
  meritItemCardBronze: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  meritRankBadgeWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  meritRankNumber: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  meritCandName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  meritCandSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  meritStatusText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  meritScoreBox: {
    alignItems: 'flex-end',
  },
  meritScoreNum: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  meritScoreLabel: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '600',
  },
  consolidateSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  consolidateMetric: {
    flex: 1,
    alignItems: 'center',
  },
  consolidateMetricVal: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  consolidateMetricLbl: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  consolidateMetricDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
  },
  consolidateActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  consolidatePdfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 10,
    paddingVertical: 11,
  },
  consolidatePdfBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  publishWebBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
  },
  publishWebBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  consolidateRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  consolidateRowCardOdd: {
    backgroundColor: '#FAFAFA',
  },
  consolidateRankWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consolidateRankText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  consolidateName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  consolidateMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  recommendPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  recommendPillYes: {
    backgroundColor: '#DCFCE7',
  },
  recommendPillWait: {
    backgroundColor: '#FEF3C7',
  },
  recommendPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  recommendPillTextYes: {
    color: '#15803D',
  },
  recommendPillTextWait: {
    color: '#D97706',
  },
  consolidateScoreNum: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  consolidateScoreLbl: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '600',
  },
  applicantsNavHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  applicantsBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  applicantsBackBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  applicantsBackJobsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  applicantsBackJobsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  webUrlBadge: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  webUrlBadgeText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  webApplicantsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  webApplicantsCardHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  webApplicantsHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  webApplicantsSubheading: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  webTableContainer: {
    minWidth: 920,
    paddingBottom: 8,
  },
  webTableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#E2E8F0',
  },
  webTableHeaderCell: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    paddingHorizontal: 6,
  },
  webTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  webTableRowOdd: {
    backgroundColor: '#FBFDFD',
  },
  webTableCellText: {
    fontSize: 12.5,
    color: '#334155',
    paddingHorizontal: 6,
  },
  feeReceiptBtn: {
    backgroundColor: '#20B2AA', 
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feeReceiptBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  srNoBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  srNoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },
  cardFeeReceiptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 9,
    borderRadius: 8,
    gap: 6,
  },
  cardFeeReceiptBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  /* Applicant Payment Status 2-Tabs */
  applicantPaymentTabsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  paymentTabBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentTabBtnActivePaid: {
    borderColor: '#16A34A',
    backgroundColor: '#F0FDF4',
  },
  paymentTabBtnActivePending: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
  },
  paymentTabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentTabIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentTabTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  paymentTabTitleActivePaid: {
    color: '#15803D',
  },
  paymentTabTitleActivePending: {
    color: '#B45309',
  },
  paymentTabSub: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 1,
  },
  paymentTabCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  paymentTabCountPillInactive: {
    backgroundColor: '#F1F5F9',
  },
  paymentTabCountPillActivePaid: {
    backgroundColor: '#DCFCE7',
  },
  paymentTabCountPillActivePending: {
    backgroundColor: '#FEF3C7',
  },
  paymentTabCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
  },
  paymentTabCountTextActivePaid: {
    color: '#15803D',
  },
  paymentTabCountTextActivePending: {
    color: '#B45309',
  },
  cardPendingNoticePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEB',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  cardPendingNoticeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  cardViewCandidateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0F9FF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  cardViewCandidateBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  // Applicants Pagination & Chip Styles
  applicantFilterChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  applicantGenderChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  applicantGenderChipActive: {
    backgroundColor: '#0A5C30',
    borderColor: '#0A5C30',
  },
  applicantGenderChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  applicantGenderChipTextActive: {
    color: '#FFFFFF',
  },
  applicantPaginationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  applicantPaginationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  applicantPaginationInfo: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  applicantPaginationCountBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  applicantPaginationCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },
  applicantPageControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  applicantPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  applicantPageBtnDisabled: {
    opacity: 0.4,
  },
  applicantPageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  pagePillsRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  pageNumberBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumberBtnActive: {
    backgroundColor: '#0A5C30',
  },
  pageNumberText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  pageNumberTextActive: {
    color: '#FFFFFF',
  },
  fullReportPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0F766E',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  fullReportPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  moreSubTabNav: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  moreSubTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 9,
    gap: 6,
  },
  moreSubTabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  moreSubTabBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  moreSubTabBtnTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },
});
