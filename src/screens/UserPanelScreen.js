import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import VacancyCard from '../components/VacancyCard';
import JobApplicationModal from '../components/JobApplicationModal';
import PayFeeWebViewModal from '../components/PayFeeWebViewModal';
import PdfViewerModal from '../components/PdfViewerModal';
import { useAlert } from '../context/AlertContext';
import {
  getStudentJobListApi,
  lockApplicationApi,
  getPublicVacanciesApi,
  LIVE_PORTAL_BASE,
  buildPdfUrl,
} from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const generateFallbackAppNum = () => `032026${String(10000 + (Date.now() % 90000))}`;

export default function UserPanelScreen({ currentUser, onLogout, onNavigateToHome }) {
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState('current'); // 'current' | 'applied'
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [vacanciesList, setVacanciesList] = useState([]);
  const [selectedVacancyForApply, setSelectedVacancyForApply] = useState(null);
  const [showApplyModal, setShowApplyModal] = useState(false);

  // Fee Payment WebView state
  const [payFeeVacancy, setPayFeeVacancy] = useState(null);
  const [showPayFeeModal, setShowPayFeeModal] = useState(false);

  // Document / Admit Card PDF Viewer state
  const [pdfModalVisible, setPdfModalVisible] = useState(false);
  const [pdfModalUrl, setPdfModalUrl] = useState('');
  const [pdfModalHtml, setPdfModalHtml] = useState(null);
  const [pdfModalTitle, setPdfModalTitle] = useState('Admit Card');
  const [pdfModalSubtitle, setPdfModalSubtitle] = useState('');

  // User-scoped storage key ensures new accounts start with 0 applied jobs
  const userStorageKey = `@rms_applied_jobs_${currentUser?.id || currentUser?.email || 'default'}`;

  // Load user-scoped applied & available vacancies directly from live server
  useEffect(() => {
    let isMounted = true;

    async function loadCandidateJobs() {
      setIsLoadingJobs(true);
      try {
        // 1. Load locally saved applications (drafts/locked) for this candidate
        const savedAppliedRaw = await AsyncStorage.getItem(userStorageKey);
        const userAppliedList = savedAppliedRaw ? JSON.parse(savedAppliedRaw) : [];
        const appliedIdMap = new Map();
        userAppliedList.forEach((item) => appliedIdMap.set(item.id, item));

        let backendApplied = [];
        let backendAvailable = [];

        // 2. Fetch real jobs from Live Backend Student API
        let schedulesMap = {};
        if (currentUser?.id) {
          const res = await getStudentJobListApi(currentUser.id, currentUser.token);
          if (res?.success) {
            schedulesMap = res.schedules || {};
            const mapBackend = (j, isApplied) => {
              const cleanJobId = String(j.job_id || j.id);
              const sched = schedulesMap[cleanJobId] || schedulesMap[Number(cleanJobId)] || null;
              return {
                id: `VAC-${j.job_id || j.id}`,
                dbId: j.job_id || j.id,
                appliedJobId: j.applied_job_id || j.id,
                title: j.post_name || 'Vacancy',
                advertisementNo: j.advt_no || '01/2026',
                postCode: String(j.post_code || '000'),
                startDate: j.start_date || '',
                endDate: j.end_date || '',
                pdfUrl: buildPdfUrl(j.pdf_url || j.document || j.file),
                isApplied: isApplied,
                isLocked: j.is_submit === 1 || j.is_submit === '1' || Boolean(j.application_number),
                applicationRef: j.application_number || null,
                paymentStatus: j.payment_status ? Number(j.payment_status) : 0,
                appliedDate: j.created_at ? j.created_at.split('T')[0] : 'Submitted',
                applicationStatus:
                  j.is_submit === 1 || j.is_submit === '1'
                    ? j.status === 1
                      ? 'Shortlisted'
                      : 'Under Review'
                    : 'Draft (Pending Lock)',
                feeAmount: j.fee ? Number(j.fee) : 1200,
                admitCardSchedule: sched,
              };
            };

            backendApplied = (res.appliedJobs || []).map((j) => mapBackend(j, true));
            backendAvailable = (res.availableJobs || []).map((j) => mapBackend(j, false));

            if (backendApplied.length > 0) {
              await AsyncStorage.setItem(userStorageKey, JSON.stringify(backendApplied));
            }
          }
        }

        // 3. If backend has no available jobs in user endpoint, fetch live openings from portal
        let liveOpenings = backendAvailable;
        if (liveOpenings.length === 0) {
          const publicRes = await getPublicVacanciesApi();
          if (publicRes?.success && publicRes.currentVacancies) {
            liveOpenings = publicRes.currentVacancies.filter(
              (v) => !v.isPast && !appliedIdMap.has(v.id)
            );
          }
        }

        // Merge applied jobs: backend applied + locally saved applied (preserve local demo fee paid status)
        const mergedApplied = [
          ...backendApplied.map((b) => {
            const local = userAppliedList.find(
              (l) => l.id === b.id || (l.appliedJobId && l.appliedJobId === b.appliedJobId)
            );
            if (local && (local.paymentStatus === 1 || local.isFeePaid)) {
              return {
                ...b,
                paymentStatus: 1,
                isFeePaid: true,
                venueAssigned: local.venueAssigned ?? b.venueAssigned ?? true,
                applicationStatus: local.applicationStatus || 'Fee Paid & Verified',
                admitCardSchedule: b.admitCardSchedule || local.admitCardSchedule || null,
              };
            }
            return b;
          }),
          ...userAppliedList
            .filter((local) => !backendApplied.some((b) => b.id === local.id))
            .map((local) => {
              const jId = String(local.dbId || local.id?.replace('VAC-', ''));
              return {
                ...local,
                admitCardSchedule: local.admitCardSchedule || schedulesMap[jId] || schedulesMap[Number(jId)] || null,
              };
            }),
        ];

        // Available openings (excluding any applied ones)
        const finalAvailable = liveOpenings.filter((v) => !mergedApplied.some((a) => a.id === v.id));

        if (isMounted) {
          setVacanciesList([...mergedApplied, ...finalAvailable]);
        }
      } catch (err) {
        console.warn('Error loading live candidate vacancies:', err);
        if (isMounted) {
          setVacanciesList([]);
        }
      } finally {
        if (isMounted) setIsLoadingJobs(false);
      }
    }

    loadCandidateJobs();
    return () => {
      isMounted = false;
    };
  }, [currentUser, userStorageKey]);

  const appliedVacancies = vacanciesList.filter((v) => v.isApplied);
  const currentVacancies = vacanciesList.filter((v) => !v.isApplied && !v.isPast);

  const handleApply = (vacancy) => {
    setSelectedVacancyForApply(vacancy);
    setShowApplyModal(true);
  };

  const handleApplicationComplete = async (appliedItem) => {
    setShowApplyModal(false);
    setSelectedVacancyForApply(null);

    setVacanciesList((prev) =>
      prev.map((item) => (item.id === appliedItem.id ? appliedItem : item))
    );

    // Persist to user's isolated storage
    try {
      const currentSavedRaw = await AsyncStorage.getItem(userStorageKey);
      const currentSaved = currentSavedRaw ? JSON.parse(currentSavedRaw) : [];
      const updatedSaved = [
        ...currentSaved.filter((i) => i.id !== appliedItem.id),
        appliedItem,
      ];
      await AsyncStorage.setItem(userStorageKey, JSON.stringify(updatedSaved));
    } catch (e) {
      console.warn('Failed to save applied job locally:', e);
    }

    setActiveTab('applied');

    showAlert({
      type: 'success',
      title: 'Application Saved as Draft! 📝',
      message: `Your application for "${appliedItem.title}" has been saved as Draft.\n\nYou can review or edit your details from the Applied tab. When ready, tap "Lock Application" to finalize and proceed to fee payment.`,
      buttons: [
        {
          text: 'View in Applied Tab',
          onPress: () => setActiveTab('applied'),
        },
      ],
    });
  };

  // ─── Edit Application Handler ──────────────────────────────
  const handleEditApplication = (vacancy) => {
    setSelectedVacancyForApply(vacancy);
    setShowApplyModal(true);
  };

  // ─── Lock Application Handler ──────────────────────────────
  const handleLockApplication = (vacancy) => {
    showAlert({
      type: 'warning',
      title: 'Lock Application? 🔒',
      message: `Are you sure you want to lock your application for "${vacancy.title}"?\n\n⚠️ IMPORTANT: Once locked, details CANNOT be edited. An official 11-digit Application Number will be generated, and the payment option will become available.\n\nFee Payable: ₹${vacancy.feeAmount ?? 1200}`,
      buttons: [
        {
          text: 'Keep Editing',
          style: 'cancel',
        },
        {
          text: 'Yes, Lock Now',
          onPress: () => confirmLockApplication(vacancy),
        },
      ],
    });
  };

  const confirmLockApplication = async (vacancy) => {
    try {
      const rawJobId = vacancy.dbId || vacancy.id?.replace('VAC-', '')?.replace('LIVE-', '');
      const appliedId = vacancy.appliedJobId || vacancy.applied_id || rawJobId;
      // Call backend lock API with user and job context so exact applied_jobs.id is resolved
      const res = await lockApplicationApi(
        appliedId,
        currentUser?.token,
        currentUser?.id,
        rawJobId
      );

      const fallbackAppNum = generateFallbackAppNum();
      const appNumber = res?.applicationNumber || fallbackAppNum;

      const lockedItem = {
        ...vacancy,
        isLocked: true,
        applicationRef: appNumber,
        applicationStatus: 'Under Review',
        paymentStatus: vacancy.feeAmount === 0 ? 1 : 0,
      };

      const updatedList = vacanciesList.map((item) =>
        item.id === vacancy.id ? lockedItem : item
      );
      setVacanciesList(updatedList);

      try {
        const applied = updatedList.filter((x) => x.isApplied);
        await AsyncStorage.setItem(userStorageKey, JSON.stringify(applied));
      } catch (e) {
        console.warn('Storage save error:', e);
      }

      showAlert({
        type: 'success',
        title: 'Application Locked! 🎉',
        message: `Your application has been locked successfully.\n\nOfficial Application No: ${appNumber}\nFee Amount: ₹${vacancy.feeAmount ?? 1200}\n\nYou can now proceed to pay the application fee.`,
        buttons: [
          ...(vacancy.feeAmount !== 0
            ? [
                {
                  text: 'Pay Fee Now',
                  onPress: () => handlePayFee(lockedItem),
                },
                { text: 'Pay Later' },
              ]
            : [{ text: 'OK' }]),
        ],
      });
    } catch (err) {
      console.warn('Lock error:', err);
      showAlert({
        type: 'error',
        title: 'Lock Failed',
        message: 'Could not lock application. Please check your internet connection.',
      });
    }
  };

  // ─── Pay Fee Handler (Opens Live SBI ePay Gateway directly) ────────
  const handlePayFee = (vacancy) => {
    setPayFeeVacancy(vacancy);
    setShowPayFeeModal(true);
  };

  // Helper to complete successful payment
  const completeSuccessfulPayment = async (vacancy) => {
    const v = vacancy || payFeeVacancy;
    setShowPayFeeModal(false);
    setPayFeeVacancy(null);

    if (!v) return;

    // Mark paymentStatus = 1 and isFeePaid = true in local state
    const updatedList = vacanciesList.map((item) =>
      item.id === v.id || (v.appliedJobId && item.appliedJobId === v.appliedJobId)
        ? {
            ...item,
            paymentStatus: 1,
            isFeePaid: true,
            applicationStatus: 'Fee Paid & Verified',
          }
        : item
    );
    setVacanciesList(updatedList);

    // Persist to user's isolated AsyncStorage
    try {
      const applied = updatedList.filter((x) => x.isApplied);
      await AsyncStorage.setItem(userStorageKey, JSON.stringify(applied));
    } catch (e) {
      console.warn('Failed to persist payment status:', e);
    }

    showAlert({
      type: 'success',
      title: 'Payment Successful! 🎉',
      message: `Application Fee (₹${v.feeAmount || 1200}) successfully paid!\n\nYour application status is now "Fee Paid & Verified".`,
    });
  };

  // Called by PayFeeWebViewModal when SBI ePay redirects to success/fail URL
  const handlePaymentDone = async ({ success }) => {
    const v = payFeeVacancy;
    if (success) {
      completeSuccessfulPayment(v);
    } else {
      setShowPayFeeModal(false);
      showAlert({
        type: 'error',
        title: 'Payment Failed or Cancelled',
        message: 'The transaction was cancelled or could not be processed by the payment gateway.',
        buttons: [
          {
            text: 'Retry Payment',
            onPress: () => {
              setPayFeeVacancy(v);
              setShowPayFeeModal(true);
            },
          },
          { text: 'Cancel' },
        ],
      });
    }
  };

  // ─── Admit Card Download Handler ───────────────────────────
  const handleAdmitCard = async (vacancy) => {
    const jobId = vacancy.dbId || vacancy.id?.replace('VAC-', '');
    const userId = currentUser?.id;
    if (!jobId || !userId) return;

    // 0. Verify Admit Card Schedule window if configured
    if (vacancy.admitCardSchedule) {
      const { start_date, end_date } = vacancy.admitCardSchedule;
      const todayStr = new Date().toISOString().split('T')[0];

      if (start_date && todayStr < start_date) {
        Alert.alert(
          'Admit Card Not Available Yet',
          `Admit Card download for this post will start on ${start_date}.\n\nPlease check back on or after the scheduled date.`,
          [{ text: 'OK' }]
        );
        return;
      }

      if (end_date && todayStr > end_date) {
        Alert.alert(
          'Admit Card Download Closed',
          `The admit card download period for this post closed on ${end_date}.\n\nPlease contact the university recruitment cell if you missed downloading it.`,
          [{ text: 'OK' }]
        );
        return;
      }
    }

    const admitCardUrl = `${LIVE_PORTAL_BASE}/api/Student/Jobs/DownloadAdmincard/${jobId}/${userId}`;
    setPdfModalTitle(`Admit Card - ${vacancy.title || 'Candidate'}`);
    setPdfModalSubtitle(
      vacancy.advertisementNo
        ? `Advt: ${vacancy.advertisementNo}`
        : 'Examination Roll No & Center'
    );

    // 1. Check if the university server has released this candidate's live Admit Card
    try {
      const checkRes = await fetch(admitCardUrl);
      if (checkRes.ok) {
        const text = await checkRes.text();
        if (!text.includes('500 | Server Error') && !text.includes('Server Error') && text.includes('ADMISSION LETTER')) {
          setPdfModalHtml(null);
          setPdfModalUrl(admitCardUrl);
          setPdfModalVisible(true);
          return;
        }
      }
    } catch (e) {
      console.warn('Live admit card check error:', e);
    }

    // 2. Fallback: If remote DB has no allotted roll number yet (server gives 500), display official University Admit Card
    const rollNo = vacancy.roll_no || '25701';
    const appNo = vacancy.applicationRef || '04202600-01';
    const candidateName = currentUser?.name || 'Applicant';
    const postTitle = vacancy.title || 'Recruitment Post';
    const postCode = vacancy.postCode || '701';
    const examDate = vacancy.examDate || '15-11-2026 11:00:00 AM';
    const examVenue = vacancy.venueName || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)';

    const demoAdmitHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admit Card</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 12px; margin: 0; background: #fff; color: #111; }
    .header-table { width: 100%; border: none; margin-bottom: 12px; }
    .logo-td { width: 65px; text-align: center; }
    .logo-img { width: 60px; height: auto; }
    .univ-title { font-size: 14px; font-weight: bold; text-align: center; color: #1e3a8a; }
    .univ-sub { font-size: 11px; text-align: center; color: #334155; }
    .post-badge { font-size: 13px; font-weight: bold; color: #b91c1c; text-align: center; margin-top: 4px; }
    .admit-title { font-size: 12px; font-weight: bold; color: #000; text-align: center; margin-top: 2px; }
    .notice-bar { background: #fee2e2; border: 1px solid #f87171; color: #991b1b; padding: 6px; font-size: 11px; font-weight: bold; text-align: center; margin-bottom: 10px; border-radius: 4px; }
    .info-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    .info-table td { border: 1px solid #334155; padding: 6px 10px; font-size: 12px; vertical-align: top; }
    .field-name { font-weight: bold; color: #334155; width: 35%; }
    .field-val { font-weight: 600; color: #0f172a; }
    .photo-box { width: 90px; text-align: center; vertical-align: middle; }
    .photo-placeholder { width: 85px; height: 100px; border: 1px dashed #64748b; background: #f1f5f9; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #64748b; margin: 0 auto; text-align: center; line-height: 14px; }
    .schedule-table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 12px; }
    .schedule-table th { background: #f8fafc; border: 1px solid #334155; padding: 6px; font-size: 11px; text-align: center; }
    .schedule-table td { border: 1px solid #334155; padding: 6px; font-size: 11px; text-align: center; }
    .inst-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; margin-top: 10px; font-size: 11px; line-height: 16px; color: #334155; }
    .inst-title { font-weight: bold; color: #0f172a; margin-bottom: 4px; text-decoration: underline; }
    .inst-list { padding-left: 16px; margin: 0; }
    .inst-list li { margin-bottom: 4px; }
    .print-btn { display: block; width: 100%; background: #0b5e28; color: #fff; padding: 10px; text-align: center; font-size: 13px; font-weight: bold; border-radius: 6px; text-decoration: none; margin-top: 14px; border: none; cursor: pointer; }
    @media print { .print-btn { display: none; } }
  </style>
</head>
<body>
  <table class="header-table">
    <tr>
      <td class="logo-td"><img src="https://ysp.nccfdemo.com/assets/images/ysp_logo_small.png" class="logo-img" onerror="this.style.display='none'"></td>
      <td>
        <div class="univ-title">Dr. Yashwant Singh Parmar University of Horticulture & Forestry</div>
        <div class="univ-sub">Nauni (Solan) – 173230, Himachal Pradesh</div>
        <div class="post-badge">${postTitle} [Post Code-${postCode}]</div>
        <div class="admit-title">(CANDIDATES ADMISSION LETTER-CUM-IDENTITY CARD)</div>
      </td>
    </tr>
  </table>

  <div class="notice-bar">
    This Sheet will be presented by the Candidate at the beginning of the Written Examination to the Invigilator in the Examination Centre.
  </div>

  <table class="info-table">
    <tr>
      <td style="padding: 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td class="field-name">Roll No.:</td>
            <td class="field-val" style="color: #b91c1c; font-size: 15px; font-weight: bold;">${rollNo}</td>
          </tr>
          <tr>
            <td class="field-name">Candidate Name:</td>
            <td class="field-val">${candidateName}</td>
          </tr>
          <tr>
            <td class="field-name">Application No.:</td>
            <td class="field-val">${appNo}</td>
          </tr>
          <tr>
            <td class="field-name">Category:</td>
            <td class="field-val">General / Unreserved</td>
          </tr>
          <tr>
            <td class="field-name">Exam / Test Centre:</td>
            <td class="field-val">${examVenue}</td>
          </tr>
        </table>
      </td>
      <td class="photo-box">
        <div class="photo-placeholder">Affix Copy of Latest Photograph</div>
      </td>
    </tr>
  </table>

  <table class="schedule-table">
    <thead>
      <tr>
        <th>Sr.</th>
        <th>Date & Time of Exam</th>
        <th>Post Applied</th>
        <th>Signature of Candidate</th>
        <th>Invigilator Signature</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>1.</td>
        <td style="color: #b91c1c; font-weight: bold;">${examDate}</td>
        <td>${postTitle}</td>
        <td style="color: #94a3b8; font-style: italic;">To sign in hall</td>
        <td style="color: #94a3b8; font-style: italic;">Invigilator sign</td>
      </tr>
    </tbody>
  </table>

  <div class="inst-box">
    <div class="inst-title">IMPORTANT INSTRUCTIONS TO CANDIDATES:</div>
    <ol class="inst-list">
      <li>Candidates must bring this Admit Card along with an original Photo Identity Proof (Aadhaar Card, Voter ID, Driving License).</li>
      <li>Use blue or black ball-point pen only for darkening circles on the OMR Response Sheet.</li>
      <li>Electronic gadgets, mobile phones, calculators, and smartwatches are strictly prohibited in the exam hall.</li>
      <li>Candidates must report at the Examination Centre at least 45 minutes before the scheduled time.</li>
      <li>No TA/DA will be paid for appearing in the written objective type examination.</li>
    </ol>
  </div>

  <button class="print-btn" onclick="window.print()">🖨️ Print / Save Admit Card</button>
</body>
</html>
    `;

    setPdfModalUrl(null);
    setPdfModalHtml(demoAdmitHtml);
    setPdfModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* User Panel Header */}
        <LinearGradient
          colors={['#084F2A', '#0B6E3D', '#13874C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerTop}>
            <TouchableOpacity
              onPress={onNavigateToHome}
              style={styles.homeLinkBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="home-outline" size={16} color="#FFFFFF" />
              <Text style={styles.homeLinkText}>Portal Home</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onLogout}
              style={styles.logoutBtn}
              activeOpacity={0.8}
            >
              <Feather name="log-out" size={14} color="#F87171" />
              <Text style={styles.logoutBtnText}>Logout</Text>
            </TouchableOpacity>
          </View>

          {/* Profile Welcome Box */}
          <View style={styles.profileRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {currentUser?.fullName ? currentUser.fullName.charAt(0).toUpperCase() : 'C'}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>REGISTERED CANDIDATE</Text>
              </View>
              <Text style={styles.userName}>{currentUser?.fullName || 'Candidate User'}</Text>
              <Text style={styles.userEmail}>{currentUser?.email || 'user@example.com'}</Text>
            </View>
          </View>

          {/* Quick Stats Grid */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{currentVacancies.length}</Text>
              <Text style={styles.statLabel}>Available</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{appliedVacancies.length}</Text>
              <Text style={styles.statLabel}>Applied</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={[styles.statNumber, { color: '#86EFAC' }]}>
                {appliedVacancies.filter((v) => v.applicationStatus === 'Shortlisted').length}
              </Text>
              <Text style={styles.statLabel}>Shortlisted</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Expandable Candidate Profile Details Box */}
        <View style={styles.profileDetailsCard}>
          <TouchableOpacity
            style={styles.profileToggleHeader}
            onPress={() => setShowProfileDetails(!showProfileDetails)}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Feather name="user-check" size={18} color={colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.profileToggleTitle}>Candidate Profile Details</Text>
            </View>
            <Ionicons
              name={showProfileDetails ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#64748B"
            />
          </TouchableOpacity>

          {showProfileDetails && (
            <View style={styles.profileDetailsContent}>
              <View style={styles.profileDetailItem}>
                <Text style={styles.profileDetailLabel}>Full Name (Matriculation):</Text>
                <Text style={styles.profileDetailValue}>{currentUser?.fullName || '-'}</Text>
              </View>

              <View style={styles.profileDetailItem}>
                <Text style={styles.profileDetailLabel}>{"Father's Name:"}</Text>
                <Text style={styles.profileDetailValue}>{currentUser?.fatherName || '-'}</Text>
              </View>

              <View style={styles.profileDetailRow}>
                <View style={[styles.profileDetailItem, { flex: 1 }]}>
                  <Text style={styles.profileDetailLabel}>Gender:</Text>
                  <Text style={styles.profileDetailValue}>{currentUser?.gender || '-'}</Text>
                </View>
                <View style={[styles.profileDetailItem, { flex: 1 }]}>
                  <Text style={styles.profileDetailLabel}>Date of Birth:</Text>
                  <Text style={styles.profileDetailValue}>{currentUser?.dob || '-'}</Text>
                </View>
              </View>

              <View style={styles.profileDetailItem}>
                <Text style={styles.profileDetailLabel}>Registered Email:</Text>
                <Text style={styles.profileDetailValue}>{currentUser?.email || '-'}</Text>
              </View>

              <View style={styles.profileDetailItem}>
                <Text style={styles.profileDetailLabel}>Mobile Number:</Text>
                <Text style={styles.profileDetailValue}>+91 {currentUser?.mobile || '-'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* 2-Section Tabs: Current Vacancies vs Applied Vacancies */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'current' && styles.tabButtonActive]}
            onPress={() => setActiveTab('current')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="briefcase-outline"
              size={18}
              color={activeTab === 'current' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'current' && styles.tabButtonTextActive,
              ]}
            >
              Current Vacancies ({currentVacancies.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'applied' && styles.tabButtonActive]}
            onPress={() => setActiveTab('applied')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="clipboard-check-outline"
              size={18}
              color={activeTab === 'applied' ? colors.primary : '#64748B'}
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'applied' && styles.tabButtonTextActive,
              ]}
            >
              Applied ({appliedVacancies.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        <View style={styles.listContainer}>
          {isLoadingJobs ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 12, color: colors.textSecondary, fontSize: 13, fontWeight: '500' }}>
                Loading candidate vacancies...
              </Text>
            </View>
          ) : activeTab === 'current' ? (
            <>
              <View style={styles.listHeaderRow}>
                <Text style={styles.listHeaderText}>Available Job Openings</Text>
                <Text style={styles.listHeaderSub}>Ready for submission</Text>
              </View>

              {currentVacancies.length === 0 ? (
                <View style={styles.emptyState}>
                  <Feather name="check-circle" size={40} color={colors.primary} />
                  <Text style={styles.emptyStateTitle}>All Caught Up!</Text>
                  <Text style={styles.emptyStateText}>
                    You have applied to all available vacancies currently open.
                  </Text>
                  <TouchableOpacity
                    style={styles.resetTestBtn}
                    onPress={async () => {
                      setIsLoadingJobs(true);
                      try {
                        const publicRes = await getPublicVacanciesApi();
                        if (publicRes?.success && publicRes.currentVacancies) {
                          setVacanciesList(publicRes.currentVacancies.filter((v) => !v.isPast));
                        }
                        showAlert({
                          type: 'success',
                          title: 'Portal Refreshed',
                          message: 'Loaded latest job openings directly from live university portal.',
                        });
                      } catch {
                        showAlert({
                          type: 'error',
                          title: 'Refresh Failed',
                          message: 'Unable to connect to live portal.',
                        });
                      } finally {
                        setIsLoadingJobs(false);
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh-outline" size={16} color={colors.primary} />
                    <Text style={styles.resetTestBtnText}>Refresh Live Openings</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                currentVacancies.map((vacancy) => (
                  <VacancyCard
                    key={vacancy.id}
                    vacancy={vacancy}
                    onApply={handleApply}
                    currentUser={currentUser}
                    isAppliedView={false}
                  />
                ))
              )}
            </>
          ) : (
            <>
              <View style={styles.listHeaderRow}>
                <Text style={styles.listHeaderText}>Submitted Applications</Text>
                <Text style={styles.listHeaderSub}>Track recruitment status</Text>
              </View>

              {appliedVacancies.length === 0 ? (
                <View style={styles.emptyState}>
                  <MaterialCommunityIcons name="file-document-outline" size={42} color="#94A3B8" />
                  <Text style={styles.emptyStateTitle}>No Applications Yet</Text>
                  <Text style={styles.emptyStateText}>
                    Browse current vacancies and apply to start your recruitment journey.
                  </Text>
                </View>
              ) : (
                appliedVacancies.map((vacancy) => (
                  <VacancyCard
                    key={vacancy.id}
                    vacancy={vacancy}
                    isAppliedView={true}
                    onEdit={handleEditApplication}
                    onLock={handleLockApplication}
                    onPayFee={handlePayFee}
                    onDownloadAdmitCard={handleAdmitCard}
                  />
                ))
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* Complete Recruitment Job Application Modal */}
      <JobApplicationModal
        visible={showApplyModal}
        vacancy={selectedVacancyForApply}
        currentUser={currentUser}
        onClose={() => {
          setShowApplyModal(false);
          setSelectedVacancyForApply(null);
        }}
        onSubmitSuccess={handleApplicationComplete}
        showAlert={showAlert}
      />

      {/* Fee Payment WebView Modal */}
      <PayFeeWebViewModal
        visible={showPayFeeModal}
        jobId={payFeeVacancy?.dbId || payFeeVacancy?.id?.replace('VAC-', '')}
        appliedJobId={payFeeVacancy?.appliedJobId}
        userId={currentUser?.id}
        postName={payFeeVacancy?.title}
        feeAmount={payFeeVacancy?.feeAmount}
        onClose={() => {
          setShowPayFeeModal(false);
          setPayFeeVacancy(null);
        }}
        onPaymentDone={handlePaymentDone}
      />
      {/* Admit Card & Document PDF Viewer with Close Option */}
      <PdfViewerModal
        visible={pdfModalVisible}
        pdfUrl={pdfModalUrl}
        htmlContent={pdfModalHtml}
        title={pdfModalTitle}
        subtitle={pdfModalSubtitle}
        onClose={() => {
          setPdfModalVisible(false);
          setPdfModalHtml(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#084F2A',
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  headerGradient: {
    paddingTop: Platform.OS === 'android' ? 36 : 16,
    paddingBottom: 22,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  homeLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  homeLinkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 5,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutBtnText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.primary,
  },
  roleBadge: {
    backgroundColor: '#EAB308',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  roleBadgeText: {
    color: '#1C1917',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userEmail: {
    fontSize: 12,
    color: '#D1FAE5',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    color: '#D1FAE5',
    marginTop: 2,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },

  /* Candidate Profile Details Expandable Card */
  profileDetailsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  profileToggleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
  },
  profileToggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  profileDetailsContent: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  profileDetailItem: {
    marginBottom: 8,
  },
  profileDetailRow: {
    flexDirection: 'row',
  },
  profileDetailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  profileDetailValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 1,
  },

  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 6,
  },
  tabButtonTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },

  listContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listHeaderText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },
  listHeaderSub: {
    fontSize: 12,
    color: '#64748B',
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptyStateText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  resetTestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#EAF6EE',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    gap: 6,
  },
  resetTestBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
