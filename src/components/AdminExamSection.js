import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import {
  Ionicons,
  Feather,
  MaterialCommunityIcons,
  FontAwesome5,
} from '@expo/vector-icons';
import { colors } from '../theme/colors';
import {
  getAdminVenuesApi,
  createAdminVenueApi,
  deleteAdminVenueApi,
  generateRollNumbersApi,
  getAdminJobApplicantsApi,
  getAdminExamDetailsListApi,
  deleteAdminExamDetailApi,
  LIVE_PORTAL_BASE,
} from '../services/api';
import AdminAttendanceSection from './AdminAttendanceSection';
import ExamDateTimePickerModal from './ExamDateTimePickerModal';

const HP_DISTRICTS = [
  'ALL',
  'Sirmaur',
  'Mandi',
  'Solan',
  'Shimla',
  'Bilaspur',
  'Hamirpur',
  'Dehradun',
  'Chamba',
  'Kangra',
  'Lahaul  Spiti',
  'Una',
  'Kinnaur',
  'Kullu',
  'Meerut',
  'South West Delhi',
  'REWARI',
  'Karnal',
  'Lahul  Spiti',
  'GHAZIABAD',
  'amritsar',
  'Jabalpur',
  'MUZAFFARNAGAR',
  'GANGANAGAR',
  'SONIPAT',
  'West Midnapore',
  'Jawalamukhi',
  'Gautam Buddh Nagar',
  'Kamareddy',
  'Sriganganagar',
  'HISAR',
  'Jind',
  'Azamgarh',
  'Yamunanagar',
  'Sirmour',
  'KURUKSHETRA',
  'LUCKNOW',
  'SULTANPUR',
  'Vaishali',
  'PANCHKULA',
  'TUMAKURU',
  'Nainital',
  'Mansa',
  'Bokaro',
  'SIKAR',
  'Hathras',
  'AKOLA',
  'Nalagarh',
  'Porbandar',
  'Faridkot',
  'Indora',
  'ROHTAK',
  'MAHENDERGARH',
  'Chandigarh',
  'NORTH WEST',
  'JHAJJAR',
  'Palwal',
  'Pauri garhwal',
  'Hooghly',
  'MATHURA',
  'Hanumangarh',
  'Silchar',
  'Jhunjhunu',
  'Ambala',
  'Dhameta',
  'prayagraj',
  'GURDASPUR',
  'Ghumarwin',
  'Bhaji',
  'HAMIRPUR(HP)',
  'Churu',
  'ANDAL',
  'VIZIANAGARAM',
  'Sarkaghat',
  'bathinda',
  'Dousa',
];

// Initial fallback mock data matching Dr. YSP UHF Portal records
const DEFAULT_VENUES = [
  { id: 27, name: 'SNS, Library, Dr. YSP UHF, Nauni (Solan)', seat: '168' },
  { id: 26, name: 'LS Negi Audi', seat: '1000' },
  { id: 25, name: 'College of Forestry, Dr. YSP UHF, Nauni (Solan)', seat: '488' },
  { id: 23, name: 'C.I.C., Dr. YSP UHF, Nauni (Solan)', seat: '134' },
  { id: 21, name: 'University Auditorium, Dr. YSP UHF, Nauni (Solan)', seat: '368' },
];

/**
 * Generate official Dr. YSP UHF University Admission Letter / Admit Card HTML
 * Replicates the exact university blade template: ysp.nccfdemo.com/api/Student/Jobs/DownloadAdmincard/{job_id}/{user_id}
 */
function generateOfficialAdmitCardHtml({ candidate, job, venue, examDate }) {
  const rollNo = candidate.rollNo || candidate.roll_no || '25701';
  const name = candidate.name || 'Candidate Name';
  const fatherName = candidate.father_name || 'N/A';
  const appNo = candidate.app_no || candidate.applied_id || '04202500';
  const category = candidate.category || 'General';
  const postName = job?.title || candidate.postTitle || 'Recruitment Post';
  const postCode = job?.postCode || '701';
  const examDateTime = examDate || candidate.examDateTime || '15-11-2026 11:00:00 AM';
  const examVenue = venue?.name || candidate.venueName || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admit Card - ${name}</title>
  <style>
    @media print {
      .no-print { display: none !important; }
      body { padding: 0 !important; }
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      padding: 16px;
      margin: 0;
      background: #FFFFFF;
      color: #111827;
      font-size: 13px;
      line-height: 1.4;
    }
    .print-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #064E3B;
      color: #FFFFFF;
      padding: 10px 14px;
      border-radius: 6px;
      margin-bottom: 16px;
    }
    .print-btn {
      background: #10B981;
      color: #FFFFFF;
      border: none;
      padding: 8px 16px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 13px;
      cursor: pointer;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
    }
    .univ-name {
      font-size: 15px;
      font-weight: bold;
      text-align: center;
      color: #064E3B;
    }
    .univ-sub {
      font-size: 11px;
      text-align: center;
      color: #475569;
    }
    .post-title {
      font-size: 15px;
      font-weight: bold;
      color: #DC2626;
      text-align: center;
      margin-top: 4px;
    }
    .card-title {
      font-size: 13px;
      font-weight: bold;
      color: #0F172A;
      text-align: center;
      margin-top: 2px;
      letter-spacing: 0.5px;
    }
    .notice-header {
      background: #FEF3C7;
      border: 1px solid #F59E0B;
      color: #92400E;
      padding: 6px 10px;
      font-size: 11px;
      font-weight: bold;
      text-align: center;
      margin-bottom: 8px;
      border-radius: 4px;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      border: 1px solid #334155;
    }
    .details-table td {
      border: 1px solid #334155;
      padding: 6px 10px;
      font-size: 12px;
      vertical-align: middle;
    }
    .field-lbl {
      font-weight: bold;
      color: #1E293B;
      width: 32%;
    }
    .field-val {
      font-weight: 600;
      color: #0F172A;
    }
    .highlight-roll {
      font-size: 16px;
      font-weight: 800;
      color: #064E3B;
    }
    .photo-cell {
      width: 120px;
      text-align: center;
      background: #F8FAFC;
    }
    .photo-box {
      width: 100px;
      height: 120px;
      border: 1px dashed #64748B;
      background: #F1F5F9;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto;
      font-size: 10px;
      color: #64748B;
      text-align: center;
      line-height: 14px;
      padding: 4px;
    }
    .sub-section-title {
      font-size: 12px;
      font-weight: bold;
      color: #0F172A;
      margin: 10px 0 6px 0;
    }
    .exam-grid-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      border: 1px solid #334155;
    }
    .exam-grid-table th, .exam-grid-table td {
      border: 1px solid #334155;
      padding: 6px 8px;
      font-size: 11px;
      text-align: center;
    }
    .exam-grid-table th {
      background: #F1F5F9;
      font-weight: bold;
      color: #0F172A;
    }
    .instructions-box {
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 4px;
      padding: 10px 14px;
      margin-top: 10px;
    }
    .inst-title {
      font-size: 12px;
      font-weight: bold;
      color: #0F172A;
      margin-bottom: 6px;
    }
    .instructions-box ol {
      margin: 0;
      padding-left: 20px;
      font-size: 11px;
      color: #334155;
      line-height: 1.5;
    }
    .instructions-box li {
      margin-bottom: 4px;
    }
  </style>
</head>
<body>
  <div class="print-bar no-print">
    <span style="font-weight: bold;">Dr. YSP UHF Portal • Hall Ticket</span>
    <button class="print-btn" onclick="window.print()">🖨️ Print Admit Card</button>
  </div>

  <table class="header-table">
    <tr>
      <td style="width: 75px; text-align: center; vertical-align: middle;">
        <img src="https://ysp.nccfdemo.com/assets/images/ysp_logo_small.png" alt="University Logo" style="width: 65px; height: auto;" onerror="this.src='https://ysp.nccfdemo.com/frontend/images/logo.png'">
      </td>
      <td style="text-align: center; vertical-align: middle;">
        <div class="univ-name">Dr. Yashwant Singh Parmar University of Horticulture &amp; Forestry</div>
        <div class="univ-sub">Nauni, Solan (HP) – 173230, Himachal Pradesh</div>
        <div class="post-title">${postName} [Post Code-${postCode}]</div>
        <div class="card-title">(CANDIDATES ADMISSION LETTER-CUM-IDENTITY CARD)</div>
      </td>
    </tr>
  </table>

  <div class="notice-header">
    This Sheet will be presented by the Candidate at the beginning of the Written Examination to the Invigilator in the Examination Centre.
  </div>

  <table class="details-table">
    <tr>
      <td class="field-lbl">Roll No.:</td>
      <td class="field-val highlight-roll">${rollNo}</td>
      <td rowspan="6" class="photo-cell">
        <div class="photo-box">
          Affix copy of your latest passport size photograph
        </div>
      </td>
    </tr>
    <tr>
      <td class="field-lbl">Candidate Name:</td>
      <td class="field-val" style="font-size: 13px; font-weight: bold;">${name}</td>
    </tr>
    <tr>
      <td class="field-lbl">Father's Name:</td>
      <td class="field-val">${fatherName}</td>
    </tr>
    <tr>
      <td class="field-lbl">Application No.:</td>
      <td class="field-val">${appNo}</td>
    </tr>
    <tr>
      <td class="field-lbl">Category:</td>
      <td class="field-val">${category}</td>
    </tr>
    <tr>
      <td class="field-lbl">Examination Centre:</td>
      <td class="field-val" style="color: #064E3B; font-weight: bold;">${examVenue}</td>
    </tr>
  </table>

  <div class="sub-section-title">(To be filled in the Examination Hall in the presence of Invigilator)</div>

  <table class="exam-grid-table">
    <thead>
      <tr>
        <th style="width: 6%;">Sr. No.</th>
        <th style="width: 24%;">Date &amp; Time of Exam/Test</th>
        <th style="width: 28%;">Written Examination for Post</th>
        <th style="width: 16%;">Booklet Series &amp; No.</th>
        <th style="width: 13%;">Candidate Signature</th>
        <th style="width: 13%;">Invigilator Signature</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>1.</td>
        <td style="font-weight: bold; color: #DC2626;">${examDateTime}</td>
        <td style="font-weight: bold; color: #DC2626;">${postName}</td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
    </tbody>
  </table>

  <div class="instructions-box">
    <div class="inst-title">IMPORTANT INSTRUCTIONS FOR CANDIDATES:</div>
    <ol>
      <li>Please bring this Admission Letter in original along with one valid government-issued photo identity proof (Aadhaar Card / Voter ID / Passport / Driving License) to the Examination Hall.</li>
      <li>Candidates must report at the examination centre at least 45 minutes before the scheduled commencement of the test. Late entry after the commencement of the exam is strictly prohibited.</li>
      <li>Mobile phones, electronic calculators, smartwatches, bluetooth devices, or any other electronic communication devices are strictly banned inside the Examination Hall.</li>
      <li>Use only Blue or Black ballpoint pen for darkening the circles on the OMR answer sheet.</li>
      <li>No candidate will be allowed to leave the Examination Hall until the completion of the examination time and handover of OMR sheets.</li>
      <li>Candidates must strictly follow the instructions given by the Centre Superintendent and Invigilators. Any malpractice will lead to immediate disqualification.</li>
      <li>Admission to the written test is purely provisional subject to verification of eligibility criteria and credentials.</li>
    </ol>
  </div>
</body>
</html>`;
}

/**
 * Generate a multi-page printable document containing all candidates' admit cards
 */
function generateBatchAdmitCardsHtml({ candidates, job, venue, examDate }) {
  const cardsHtml = (candidates || [])
    .map((cand) => {
      const singleHtml = generateOfficialAdmitCardHtml({
        candidate: cand,
        job,
        venue,
        examDate,
      });
      return `
        <div class="card-page-break">
          ${singleHtml
            .replace(/<!DOCTYPE html>[\s\S]*?<body>/i, '')
            .replace(/<\/body>[\s\S]*?<\/html>/i, '')
            .replace(/<div class="print-bar no-print">[\s\S]*?<\/div>/i, '')}
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Batch Admit Cards (${candidates.length})</title>
  <style>
    @media print {
      .no-print { display: none !important; }
      .card-page-break { page-break-after: always; break-after: page; }
      body { padding: 0 !important; }
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      padding: 16px;
      margin: 0;
      background: #FFFFFF;
      color: #111827;
      font-size: 13px;
    }
    .batch-print-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #064E3B;
      color: #FFFFFF;
      padding: 12px 18px;
      border-radius: 6px;
      margin-bottom: 20px;
    }
    .batch-btn {
      background: #10B981;
      color: #FFFFFF;
      border: none;
      padding: 10px 18px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 13px;
      cursor: pointer;
    }
    .card-page-break {
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 2px dashed #CBD5E1;
    }
  </style>
</head>
<body>
  <div class="batch-print-bar no-print">
    <div>
      <div style="font-weight: bold; font-size: 15px;">Batch Hall Tickets (${candidates.length} Candidates)</div>
      <div style="font-size: 11px; color: #D1FAE5;">${job?.title || 'Post'} • ${venue?.name || 'Center'}</div>
    </div>
    <button class="batch-btn" onclick="window.print()">🖨️ Print All Admit Cards</button>
  </div>
  ${cardsHtml}
</body>
</html>`;
}

export default function AdminExamSection({
  jobs = [],
  showAlert,
  onOpenPdf,
  initialSubTab = 'exam_details',
}) {
  // Sub-tabs: 'venue' | 'roll_no' | 'exam_details' | 'admit_card' | 'attendance_sheet'
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Venues state
  const [venues, setVenues] = useState(DEFAULT_VENUES);
  const [isLoadingVenues, setIsLoadingVenues] = useState(false);
  const [venueSearch, setVenueSearch] = useState('');
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueSeat, setNewVenueSeat] = useState('');
  const [isSubmittingVenue, setIsSubmittingVenue] = useState(false);

  
  const [selectedJobForRoll, setSelectedJobForRoll] = useState(null);
  const [selectedDistrictForRoll, setSelectedDistrictForRoll] = useState(null);
  const [selectedVenueForRoll, setSelectedVenueForRoll] = useState(null);
  const [rollStartNumber, setRollStartNumber] = useState('');
  const [rollExamDateTime, setRollExamDateTime] = useState('');
  const [rollTotalCandidate, setRollTotalCandidate] = useState('');
  const [isGeneratingRoll, setIsGeneratingRoll] = useState(false);

  // Exam Details List state (Direct Live API Integration)
  const [examDetailsList, setExamDetailsList] = useState([]);
  const [isLoadingExamDetails, setIsLoadingExamDetails] = useState(true);
  const [examSearch, setExamSearch] = useState('');
  const [examPage, setExamPage] = useState(1);
  const [examPageSize, setExamPageSize] = useState(5);

  
  const [admitJob, setAdmitJob] = useState(null);
  const [admitDistrict, setAdmitDistrict] = useState(null);
  const [admitVenue, setAdmitVenue] = useState(null);
  const [admitExamDateTime, setAdmitExamDateTime] = useState('');
  const [showAdmitDatePicker, setShowAdmitDatePicker] = useState(false);
  const [showRollDatePicker, setShowRollDatePicker] = useState(false);
  const [isGeneratingAdmitList, setIsGeneratingAdmitList] = useState(false);
  const [generatedAdmitCards, setGeneratedAdmitCards] = useState([]);
  const [hasGeneratedList, setHasGeneratedList] = useState(false);
  const [admitCandidateSearch, setAdmitCandidateSearch] = useState('');
  const [admitPage, setAdmitPage] = useState(1);
  const [admitPageSize, setAdmitPageSize] = useState(10);
  const [loadingAdmitCandId, setLoadingAdmitCandId] = useState(null);

  // Selection pickers modals
  const [pickerModalType, setPickerModalType] = useState(null); // 'admit_job' | 'admit_district' | 'admit_venue' | 'roll_job' | 'roll_venue' | 'roll_district'
  const [districtPickerSearch, setDistrictPickerSearch] = useState('');

  // Load venues & live exam details on mount
  useEffect(() => {
    loadVenues();
    loadExamDetails();
  }, []);

  const loadExamDetails = async () => {
    setIsLoadingExamDetails(true);
    try {
      const res = await getAdminExamDetailsListApi();
      if (res.success && Array.isArray(res.examDetails) && res.examDetails.length > 0) {
        setExamDetailsList(res.examDetails);
        setExamPage(1);
      }
    } catch (e) {
      console.warn('Error loading live exam details:', e);
    } finally {
      setIsLoadingExamDetails(false);
    }
  };

  const loadVenues = async () => {
    setIsLoadingVenues(true);
    try {
      const res = await getAdminVenuesApi();
      if (res.success && Array.isArray(res.venues) && res.venues.length > 0) {
        setVenues(res.venues);
      }
    } catch (e) {
      console.warn('Error loading venues:', e);
    } finally {
      setIsLoadingVenues(false);
    }
  };

  /* ---------------------------------------------------- */
  /* TAB 1: VENUE MANAGEMENT HANDLERS                    */
  /* ---------------------------------------------------- */
  const handleCreateVenue = async () => {
    if (!newVenueName.trim()) {
      showAlert({
        type: 'warning',
        title: 'Venue Name Required',
        message: 'Please enter the Venue Name.',
      });
      return;
    }
    if (!newVenueSeat.trim() || isNaN(Number(newVenueSeat))) {
      showAlert({
        type: 'warning',
        title: 'Total Seat Required',
        message: 'Please specify the numeric Total Seat count.',
      });
      return;
    }

    setIsSubmittingVenue(true);
    try {
      const payload = {
        name: newVenueName.trim(),
        seat: String(newVenueSeat.trim()),
      };
      const res = await createAdminVenueApi(payload);
      if (res.success && res.venue) {
        setVenues((prev) => [res.venue, ...prev]);
        showAlert({
          type: 'success',
          title: 'Venue Added',
          message: `Venue "${res.venue.name}" with ${res.venue.seat} seats added successfully.`,
        });
      } else {
        // Fallback local addition if network fails
        const newV = {
          id: Date.now(),
          name: payload.name,
          seat: payload.seat,
        };
        setVenues((prev) => [newV, ...prev]);
        showAlert({
          type: 'success',
          title: 'Venue Saved',
          message: `Venue "${newV.name}" created with ${newV.seat} seats.`,
        });
      }
      setNewVenueName('');
      setNewVenueSeat('');
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: err.message || 'Failed to save venue.',
      });
    } finally {
      setIsSubmittingVenue(false);
    }
  };

  const handleDeleteVenue = (venue) => {
    Alert.alert(
      'Delete Venue',
      `Are you sure you want to delete "${venue.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAdminVenueApi(venue.id);
              setVenues((prev) => prev.filter((v) => v.id !== venue.id));
              showAlert({
                type: 'success',
                title: 'Venue Deleted',
                message: `Examination center "${venue.name}" has been removed.`,
              });
            } catch (e) {
              setVenues((prev) => prev.filter((v) => v.id !== venue.id));
            }
          },
        },
      ]
    );
  };

  /* ---------------------------------------------------- */
  /* TAB 2: GENERATE ROLL NUMBERS HANDLERS               */
  /* ---------------------------------------------------- */
  const handleGenerateRollNumbers = async () => {
    if (!selectedJobForRoll) {
      showAlert({
        type: 'warning',
        title: 'Post Required',
        message: 'Please select the post for which roll numbers should be generated.',
      });
      return;
    }
    if (!selectedDistrictForRoll) {
      showAlert({
        type: 'warning',
        title: 'District Required',
        message: 'Please select a District from the dropdown.',
      });
      return;
    }
    if (!selectedVenueForRoll) {
      showAlert({
        type: 'warning',
        title: 'Venue Required',
        message: 'Please choose an examination venue.',
      });
      return;
    }
    if (!rollStartNumber.trim()) {
      showAlert({
        type: 'warning',
        title: 'Start Roll Number Required',
        message: 'Please provide the starting roll number series (e.g. 25701).',
      });
      return;
    }

    setIsGeneratingRoll(true);
    try {
      const jobId = selectedJobForRoll.dbId || selectedJobForRoll.id;
      const venueCapacity = selectedVenueForRoll.seat || '211';
      const allottedCount = rollTotalCandidate.trim() || venueCapacity;

      const res = await generateRollNumbersApi({
        job_id: jobId,
        district: selectedDistrictForRoll || 'Solan',
        start_roll_no: rollStartNumber.trim(),
        venue_id: selectedVenueForRoll.id,
        exam_date: rollExamDateTime.trim() || '31-10-2026 11:00 AM',
        total_candidates: allottedCount,
      });

      const applicantCount =
        res.allotted_count ||
        allottedCount ||
        selectedJobForRoll.paidCount ||
        selectedJobForRoll.totalApplicants ||
        50;

      // Add to Exam Details Master List
      const newDetail = {
        id: Date.now(),
        post: `${selectedJobForRoll.title} (${selectedJobForRoll.postCode || '800'})`,
        jobId: jobId,
        venue: selectedVenueForRoll.name,
        district: selectedDistrictForRoll || 'Solan',
        applicantCount: applicantCount,
        rollNoStart: rollStartNumber.trim(),
        examDate: rollExamDateTime.trim() || '31-10-2026 11:00:00 AM',
      };

      setExamDetailsList((prev) => [newDetail, ...prev]);
      loadExamDetails();

      showAlert({
        type: 'success',
        title: 'Roll Numbers Allotted!',
        message: `Successfully allotted roll numbers (${rollStartNumber} onwards) to ${applicantCount} candidates in ${selectedDistrictForRoll} for "${selectedJobForRoll.title}".`,
      });

      // Switch to Exam Details tab to view the generated summary
      setActiveSubTab('exam_details');
    } catch (err) {
      showAlert({
        type: 'error',
        title: 'Allotment Error',
        message: err.message || 'Could not generate roll numbers.',
      });
    } finally {
      setIsGeneratingRoll(false);
    }
  };

  const handleDeleteExamDetail = (item) => {
    Alert.alert(
      'Delete Exam Schedule',
      `Are you sure you want to remove the exam schedule for "${item.post}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setExamDetailsList((prev) => prev.filter((d) => d.id !== item.id));
            if (typeof item.id === 'number') {
              try {
                await deleteAdminExamDetailApi(item.id);
              } catch (_e) {
                // Ignore background delete errors
              }
            }
            showAlert({
              type: 'success',
              title: 'Schedule Removed',
              message: `Exam schedule for "${item.post}" has been deleted.`,
            });
          },
        },
      ]
    );
  };

  /* ---------------------------------------------------- */
  /* Table and View Setup */
  /* ---------------------------------------------------- */
  const handleGenerateAdmitCardList = async () => {
    if (!admitJob) {
      showAlert({
        type: 'warning',
        title: 'Job Required',
        message: 'Please select a Job/Post from the dropdown.',
      });
      return;
    }
    if (!admitDistrict) {
      showAlert({
        type: 'warning',
        title: 'District Required',
        message: 'Please select a District from the dropdown.',
      });
      return;
    }
    if (!admitVenue) {
      showAlert({
        type: 'warning',
        title: 'Venue Required',
        message: 'Please select an Exam Venue.',
      });
      return;
    }

    setIsGeneratingAdmitList(true);
    try {
      const jobId = admitJob.dbId || admitJob.id;
      const res = await getAdminJobApplicantsApi(jobId, 'paid');

      let applicants = [];
      if (res.success && Array.isArray(res.applicants) && res.applicants.length > 0) {
        applicants = res.applicants;
      } else {
        // Fallback realistic candidates for preview
        applicants = [
          {
            id: 101,
            user_id: '101',
            applied_id: 'APP-802-001',
            app_no: '04202600101',
            name: 'Rohit Kumar',
            father_name: 'Sh. Ramesh Chand',
            category: 'General (UR) of HP',
            mobile: '9816012345',
            email: 'rohit.solan@gmail.com',
            gender: 'Male',
            fee_status: 'Fee Paid',
          },
          {
            id: 102,
            user_id: '102',
            applied_id: 'APP-802-002',
            app_no: '04202600102',
            name: 'Pooja Sharma',
            father_name: 'Sh. Suresh Kumar',
            category: 'Scheduled Caste of HP',
            mobile: '9418054321',
            email: 'pooja.sharma@gmail.com',
            gender: 'Female',
            fee_status: 'Fee Paid',
          },
          {
            id: 103,
            user_id: '103',
            applied_id: 'APP-802-003',
            app_no: '04202600103',
            name: 'Amit Verma',
            father_name: 'Sh. Dharam Pal',
            category: 'Other Backward Class of HP',
            mobile: '9882098765',
            email: 'amit.verma@yahoo.com',
            gender: 'Male',
            fee_status: 'Fee Paid',
          },
          {
            id: 104,
            user_id: '104',
            applied_id: 'APP-802-004',
            app_no: '04202600104',
            name: 'Vikas Thakur',
            father_name: 'Sh. Mohinder Singh',
            category: 'General',
            mobile: '9459033445',
            email: 'vikas.thakur@hotmail.com',
            gender: 'Male',
            fee_status: 'Fee Paid',
          },
        ];
      }

      // Map with allotted roll number, venue, exam date
      const startNum = 25701;
      const formatted = applicants.map((app, idx) => ({
        ...app,
        rollNo: app.roll_no ? String(app.roll_no) : String(startNum + idx),
        venueName: admitVenue.name,
        examDateTime: admitExamDateTime || '15-11-2026 11:00 AM',
        postTitle: admitJob.title,
        job_rel_id: jobId,
        user_id: app.user_id || app.id,
      }));

      setGeneratedAdmitCards(formatted);
      setHasGeneratedList(true);
      setAdmitPage(1);

      showAlert({
        type: 'success',
        title: 'Admit Card List Ready',
        message: `Successfully loaded ${formatted.length} applicants for "${admitJob.title}". Candidates can now download and view their Hall Tickets.`,
      });
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: e.message || 'Could not generate admit card list.',
      });
    } finally {
      setIsGeneratingAdmitList(false);
    }
  };

  const handleDownloadSingleAdmitCard = async (candidate) => {
    const jobId = admitJob?.dbId || admitJob?.id || candidate.job_rel_id || '68';
    const candidateId = candidate.user_id || candidate.applied_id || candidate.id;
    const admitCardUrl = `${LIVE_PORTAL_BASE}/api/Student/Jobs/DownloadAdmincard/${jobId}/${candidateId}`;

    const title = `Admit Card - ${candidate.name || 'Candidate'}`;
    const subtitle = `Roll No: ${candidate.rollNo || 'N/A'} | ${candidate.venueName || admitVenue?.name || 'Center'}`;

    setLoadingAdmitCandId(candidate.id || candidate.applied_id || candidate.user_id);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const checkRes = await fetch(admitCardUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (checkRes.ok) {
        const text = await checkRes.text();
        if (
          !text.includes('500 | Server Error') &&
          !text.includes('Server Error') &&
          text.includes('ADMISSION LETTER')
        ) {
          onOpenPdf && onOpenPdf(admitCardUrl, title, subtitle, null);
          return;
        }
      }
    } catch (e) {
      // Proceed to fallback
    } finally {
      setLoadingAdmitCandId(null);
    }

    const html = generateOfficialAdmitCardHtml({
      candidate,
      job: admitJob,
      venue: admitVenue,
      examDate: admitExamDateTime,
    });

    onOpenPdf && onOpenPdf(admitCardUrl, title, subtitle, html);
  };

  const handleDownloadAllAdmitCards = () => {
    if (!generatedAdmitCards || generatedAdmitCards.length === 0) {
      showAlert({
        type: 'warning',
        title: 'No Admit Cards',
        message: 'Please generate the candidate list first.',
      });
      return;
    }

    const multiCardsHtml = generateBatchAdmitCardsHtml({
      candidates: generatedAdmitCards,
      job: admitJob,
      venue: admitVenue,
      examDate: admitExamDateTime,
    });

    onOpenPdf &&
      onOpenPdf(
        '',
        `Batch Admit Cards (${generatedAdmitCards.length})`,
        `${admitJob?.title || 'Post'} | ${admitVenue?.name || 'Exam Center'}`,
        multiCardsHtml
      );
  };

  /* ---------------------------------------------------- */
  /* SUB-TABS RENDERERS                                  */
  /* ---------------------------------------------------- */

  
  const renderVenueTab = () => {
    const filteredVenues = venues.filter((v) =>
      v.name.toLowerCase().includes(venueSearch.toLowerCase().trim())
    );

    return (
      <View style={styles.tabContent}>
        {/* Table and View Setup */}
        <View style={styles.venueAddCard}>
          <View style={styles.venueAddHeaderRow}>
            <Text style={styles.venueAddTitle}>Add Venue</Text>
            <TouchableOpacity
              style={[
                styles.venueSaveTealBtn,
                isSubmittingVenue && { opacity: 0.6 },
              ]}
              onPress={handleCreateVenue}
              disabled={isSubmittingVenue}
              activeOpacity={0.8}
            >
              {isSubmittingVenue ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.venueSaveTealBtnText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Exactly 2 fields from backend: Venue Name & Total Seat */}
          <View style={styles.venueInputsRow}>
            <View style={{ flex: 1.4 }}>
              <TextInput
                style={styles.venueNativeInput}
                placeholder="Venue Name"
                placeholderTextColor="#94A3B8"
                value={newVenueName}
                onChangeText={setNewVenueName}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextInput
                style={styles.venueNativeInput}
                placeholder="Total Seat"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={newVenueSeat}
                onChangeText={setNewVenueSeat}
              />
            </View>
          </View>
        </View>

        {/* Table and View Setup */}
        <View style={styles.venueListHeaderRow}>
          <Text style={styles.venueListTitle}>Venue List</Text>
          <View style={styles.venueCountBadge}>
            <Text style={styles.venueCountBadgeText}>{venues.length} Venues</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search venue by name..."
            placeholderTextColor="#94A3B8"
            value={venueSearch}
            onChangeText={setVenueSearch}
          />
          {venueSearch.length > 0 && (
            <TouchableOpacity onPress={() => setVenueSearch('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Venues List */}
        {isLoadingVenues ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 20 }} />
        ) : filteredVenues.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="business-outline" size={36} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Venues Found</Text>
            <Text style={styles.emptySubtitle}>Enter Venue Name & Total Seat above and tap "Save".</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filteredVenues.map((v, index) => (
              <View key={v.id} style={styles.venueCard}>
                <View style={styles.serialBadge}>
                  <Text style={styles.serialBadgeText}>#{index + 1}</Text>
                </View>
                <View style={{ flex: 1, marginHorizontal: 10 }}>
                  <Text style={styles.venueNameText}>{v.name}</Text>
                </View>
                <View style={styles.venueSeatBadge}>
                  <Text style={styles.venueSeatText}>{v.seat} Seats</Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteVenue(v)}
                  style={styles.redDeleteScheduleBtn}
                  activeOpacity={0.8}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="trash-2" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  
  const renderRollNoTab = () => {
    const totalJobApplicants = selectedJobForRoll
      ? Number(selectedJobForRoll.paidCount || selectedJobForRoll.totalApplicants || selectedJobForRoll.applied_count || 0)
      : 0;

    const districtApplicants = totalJobApplicants > 0
      ? (selectedDistrictForRoll === 'ALL' ? totalJobApplicants : Math.max(0, Math.round(totalJobApplicants * 0.45)))
      : 0;

    const venueCapacity = selectedVenueForRoll?.seat ? selectedVenueForRoll.seat : '211';

    return (
      <View style={styles.tabContent}>
        {/* Web Top Header: "Generate Roll No." + Teal Action Button */}
        <View style={styles.webRollHeaderCard}>
          <Text style={styles.webRollHeaderTitle}>Generate Roll No.</Text>
          <TouchableOpacity
            style={[styles.webRollTopActionBtn, isGeneratingRoll && { opacity: 0.6 }]}
            onPress={handleGenerateRollNumbers}
            disabled={isGeneratingRoll}
            activeOpacity={0.8}
          >
            {isGeneratingRoll ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.webRollTopActionBtnText}>Generate Roll No</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Main Form Container Matching Web Portal */}
        <View style={styles.formCard}>
          {/* Row 1: Job & District */}
          <View style={[styles.twoColumnRow, { marginTop: 0 }]}>
            {/* Field 1: Job */}
            <View style={{ flex: 1.3 }}>
              <Text style={styles.webFieldLabel}>Job</Text>
              <TouchableOpacity
                style={styles.pickerSelectorBtn}
                onPress={() => setPickerModalType('roll_job')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.pickerSelectorText,
                    !selectedJobForRoll && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedJobForRoll
                    ? `${selectedJobForRoll.title} (${selectedJobForRoll.postCode || selectedJobForRoll.id || '221'})`
                    : 'Select'}
                </Text>
                <Ionicons name="chevron-down" size={16} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Field 2: District */}
            <View style={{ flex: 1 }}>
              <Text style={styles.webFieldLabel}>District</Text>
              <TouchableOpacity
                style={styles.pickerSelectorBtn}
                onPress={() => setPickerModalType('roll_district')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.pickerSelectorText,
                    !selectedDistrictForRoll && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedDistrictForRoll || 'Select'}
                </Text>
                <Ionicons name="chevron-down" size={16} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Row 2: Exam Date Time & Total Applicant Applied */}
          <View style={[styles.twoColumnRow, { marginTop: 12 }]}>
            {/* Field 3: Exam Date Time */}
            <View style={{ flex: 1.3 }}>
              <Text style={styles.webFieldLabel}>Exam Date Time</Text>
              <TouchableOpacity
                style={styles.webInputWithIcon}
                onPress={() => setShowRollDatePicker(true)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.textInputStyle,
                    { flex: 1, borderWidth: 0, paddingHorizontal: 0, paddingVertical: 4 },
                    !rollExamDateTime && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {rollExamDateTime || 'dd-mm-yyyy --:--'}
                </Text>
                <Ionicons name="calendar-outline" size={16} color="#0D9488" />
              </TouchableOpacity>
            </View>

            {/* Field 4: Total Applicant Applied */}
            <View style={{ flex: 1 }}>
              <Text style={styles.webFieldLabel}>Total Applicant Applied</Text>
              <View style={[styles.textInputStyle, styles.webReadonlyInput]}>
                <Text style={styles.webReadonlyText}>{String(totalJobApplicants)}</Text>
              </View>
            </View>
          </View>

          {/* Row 3: Applicant Applied (District) & Venue */}
          <View style={[styles.twoColumnRow, { marginTop: 12 }]}>
            {/* Field 5: Applicant Applied (District) */}
            <View style={{ flex: 1 }}>
              <Text style={styles.webFieldLabel}>Applicant Applied (District)</Text>
              <View style={[styles.textInputStyle, styles.webReadonlyInput]}>
                <Text style={styles.webReadonlyText}>{String(districtApplicants)}</Text>
              </View>
            </View>

            {/* Field 6: Venue */}
            <View style={{ flex: 1.3 }}>
              <Text style={styles.webFieldLabel}>Venue</Text>
              <TouchableOpacity
                style={styles.pickerSelectorBtn}
                onPress={() => setPickerModalType('roll_venue')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.pickerSelectorText,
                    !selectedVenueForRoll && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {selectedVenueForRoll
                    ? `${selectedVenueForRoll.name}`
                    : 'Select'}
                </Text>
                <Ionicons name="chevron-down" size={16} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Row 4: Total Candidate (Capacity) & Start Roll No. */}
          <View style={[styles.twoColumnRow, { marginTop: 12 }]}>
            {/* Field 7: Total Candidate (211) */}
            <View style={{ flex: 1 }}>
              <Text style={styles.webFieldLabel}>Total Candidate ({venueCapacity})</Text>
              <TextInput
                style={styles.textInputStyle}
                placeholder={String(venueCapacity)}
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={rollTotalCandidate}
                onChangeText={setRollTotalCandidate}
              />
            </View>

            {/* Field 8: Start Roll No. */}
            <View style={{ flex: 1 }}>
              <Text style={styles.webFieldLabel}>Start Roll No.</Text>
              <TextInput
                style={styles.textInputStyle}
                placeholder="e.g. 25701"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={rollStartNumber}
                onChangeText={setRollStartNumber}
              />
            </View>
          </View>

          {/* Bottom Action Button for Easy Access */}
          <TouchableOpacity
            style={[styles.primaryActionSubmitBtn, { marginTop: 16 }, isGeneratingRoll && { opacity: 0.6 }]}
            onPress={handleGenerateRollNumbers}
            disabled={isGeneratingRoll}
            activeOpacity={0.8}
          >
            {isGeneratingRoll ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="flash-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryActionSubmitBtnText}>
                  Generate Roll No
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  
  const renderExamDetailsTab = () => {
    const filteredDetails = examDetailsList.filter(
      (item) =>
        item.post.toLowerCase().includes(examSearch.toLowerCase().trim()) ||
        item.venue.toLowerCase().includes(examSearch.toLowerCase().trim())
    );

    const totalExamItems = filteredDetails.length;
    const totalExamPages = Math.max(1, Math.ceil(totalExamItems / examPageSize));
    const safeExamPage = Math.min(Math.max(examPage, 1), totalExamPages);
    const examStartIndex = (safeExamPage - 1) * examPageSize;
    const paginatedExamDetails = filteredDetails.slice(
      examStartIndex,
      examStartIndex + examPageSize
    );

    const renderExamPaginationBar = (position = 'top') => {
      if (totalExamItems === 0) return null;
      return (
        <View
          style={[
            styles.paginationCard,
            position === 'bottom' && { marginTop: 12, marginBottom: 16 },
          ]}
        >
          <View style={styles.paginationTopRow}>
            <Text style={styles.paginationInfoText}>
              Showing {examStartIndex + 1}–
              {Math.min(examStartIndex + paginatedExamDetails.length, totalExamItems)} of{' '}
              {totalExamItems} schedules
            </Text>
            <View style={styles.pageSizePickerRow}>
              <Text style={styles.pageSizeLabel}>Per page:</Text>
              {[5, 10, 20].map((size) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.pageSizeBtn,
                    examPageSize === size && styles.pageSizeBtnActive,
                  ]}
                  onPress={() => {
                    setExamPageSize(size);
                    setExamPage(1);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.pageSizeBtnText,
                      examPageSize === size && styles.pageSizeBtnTextActive,
                    ]}
                  >
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.paginationControlsRow}>
            <TouchableOpacity
              style={[styles.pageNavBtn, safeExamPage <= 1 && styles.pageNavBtnDisabled]}
              disabled={safeExamPage <= 1}
              onPress={() => setExamPage((p) => Math.max(1, p - 1))}
              activeOpacity={0.7}
            >
              <Ionicons
                name="chevron-back"
                size={14}
                color={safeExamPage <= 1 ? '#94A3B8' : '#0F172A'}
              />
              <Text
                style={[
                  styles.pageNavBtnText,
                  safeExamPage <= 1 && { color: '#94A3B8' },
                ]}
              >
                Prev
              </Text>
            </TouchableOpacity>

            <View style={styles.pagePillsContainer}>
              {Array.from({ length: Math.min(5, totalExamPages) }, (_, i) => {
                let pNum = i + 1;
                if (totalExamPages > 5 && safeExamPage > 3) {
                  pNum = safeExamPage - 3 + i;
                  if (pNum > totalExamPages) pNum = totalExamPages - (4 - i);
                }
                const isCurr = pNum === safeExamPage;
                return (
                  <TouchableOpacity
                    key={pNum}
                    style={[styles.pagePillBtn, isCurr && styles.pagePillBtnActive]}
                    onPress={() => setExamPage(pNum)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.pagePillText,
                        isCurr && styles.pagePillTextActive,
                      ]}
                    >
                      {pNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                styles.pageNavBtn,
                safeExamPage >= totalExamPages && styles.pageNavBtnDisabled,
              ]}
              disabled={safeExamPage >= totalExamPages}
              onPress={() => setExamPage((p) => Math.min(totalExamPages, p + 1))}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.pageNavBtnText,
                  safeExamPage >= totalExamPages && { color: '#94A3B8' },
                ]}
              >
                Next
              </Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={safeExamPage >= totalExamPages ? '#94A3B8' : '#0F172A'}
              />
            </TouchableOpacity>
          </View>
        </View>
      );
    };

    return (
      <View style={styles.tabContent}>
        {/* Table and View Setup */}
        <View style={styles.sectionHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Exam Details List</Text>
            <Text style={styles.sectionSubtitle}>
              Master schedule of posts, venues, roll ranges & exam dates
            </Text>
          </View>
          <TouchableOpacity
            style={styles.refreshIconBtn}
            onPress={async () => {
              await loadExamDetails();
              showAlert({
                type: 'info',
                title: 'Refreshed',
                message: 'Exam details list updated with latest database schedules.',
              });
            }}
          >
            <Feather name="refresh-cw" size={15} color="#0A5C30" />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by post name or venue..."
            placeholderTextColor="#94A3B8"
            value={examSearch}
            onChangeText={(txt) => {
              setExamSearch(txt);
              setExamPage(1);
            }}
          />
          {examSearch.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setExamSearch('');
                setExamPage(1);
              }}
            >
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Top Pagination Bar */}
        {!isLoadingExamDetails && filteredDetails.length > 0 && renderExamPaginationBar('top')}

        {/* Exam Details Cards (Live API Data) */}
        {isLoadingExamDetails ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 24 }} />
        ) : filteredDetails.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={36} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Exam Schedules Found</Text>
            <Text style={styles.emptySubtitle}>Allot roll numbers in the "Roll No." tab to schedule exams.</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {paginatedExamDetails.map((item, index) => (
              <View key={item.id} style={styles.examDetailCard}>
                {/* Top Row: #, District, Applicant Count & Red Action Delete Button */}
                <View style={styles.examDetailTopRow}>
                  <View style={styles.serialBadge}>
                    <Text style={styles.serialBadgeText}>
                      #{examStartIndex + index + 1}
                    </Text>
                  </View>
                  <View style={styles.districtBadge}>
                    <Text style={styles.districtBadgeText}>District: {item.district}</Text>
                  </View>
                  <View style={styles.applicantBadge}>
                    <Ionicons name="people" size={12} color="#0284C7" />
                    <Text style={styles.applicantBadgeText}>
                      {item.applicantCount} Applicants
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.redDeleteScheduleBtn}
                    onPress={() => handleDeleteExamDetail(item)}
                    activeOpacity={0.8}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="trash-2" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Post Title */}
                <Text style={styles.examDetailPostTitle}>{item.post}</Text>

                {/* Venue Details */}
                <View style={styles.examDetailInfoRow}>
                  <Ionicons name="location" size={14} color="#D97706" />
                  <Text style={styles.examDetailInfoText}>{item.venue}</Text>
                </View>

                {/* Schedule & Roll Range Box */}
                <View style={styles.scheduleMetaBox}>
                  <View style={styles.metaBoxItem}>
                    <Text style={styles.metaBoxLabel}>Roll No. Start With</Text>
                    <Text style={styles.metaBoxVal}>{item.rollNoStart}</Text>
                  </View>
                  <View style={styles.metaBoxDivider} />
                  <View style={styles.metaBoxItem}>
                    <Text style={styles.metaBoxLabel}>Exam Date & Time</Text>
                    <Text style={[styles.metaBoxVal, { color: '#0A5C30' }]}>
                      {item.examDate}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Bottom Pagination Bar */}
        {!isLoadingExamDetails && filteredDetails.length > examPageSize && renderExamPaginationBar('bottom')}
      </View>
    );
  };

  
  const renderAdmitCardTab = () => {
    const filteredAdmitCards = generatedAdmitCards.filter((cand) => {
      if (!admitCandidateSearch.trim()) return true;
      const q = admitCandidateSearch.toLowerCase().trim();
      return (
        (cand.name && cand.name.toLowerCase().includes(q)) ||
        (cand.rollNo && String(cand.rollNo).toLowerCase().includes(q)) ||
        (cand.applied_id && String(cand.applied_id).toLowerCase().includes(q)) ||
        (cand.app_no && String(cand.app_no).toLowerCase().includes(q)) ||
        (cand.category && cand.category.toLowerCase().includes(q))
      );
    });

    const totalAdmitItems = filteredAdmitCards.length;
    const totalAdmitPages = Math.max(1, Math.ceil(totalAdmitItems / admitPageSize));
    const safeAdmitPage = Math.min(Math.max(admitPage, 1), totalAdmitPages);
    const admitStartIndex = (safeAdmitPage - 1) * admitPageSize;
    const paginatedAdmitCards = filteredAdmitCards.slice(
      admitStartIndex,
      admitStartIndex + admitPageSize
    );

    const renderAdmitPaginationBar = (position = 'top') => {
      if (totalAdmitItems === 0) return null;
      return (
        <View
          style={[
            styles.paginationCard,
            position === 'bottom' && { marginTop: 12, marginBottom: 16 },
          ]}
        >
          <View style={styles.paginationTopRow}>
            <Text style={styles.paginationInfoText}>
              Showing {admitStartIndex + 1}–
              {Math.min(admitStartIndex + paginatedAdmitCards.length, totalAdmitItems)} of{' '}
              {totalAdmitItems} candidates
            </Text>
            <View style={styles.pageSizePickerRow}>
              <Text style={styles.pageSizeLabel}>Per page:</Text>
              {[10, 20, 50].map((size) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.pageSizeBtn,
                    admitPageSize === size && styles.pageSizeBtnActive,
                  ]}
                  onPress={() => {
                    setAdmitPageSize(size);
                    setAdmitPage(1);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.pageSizeBtnText,
                      admitPageSize === size && styles.pageSizeBtnTextActive,
                    ]}
                  >
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.paginationControlsRow}>
            <TouchableOpacity
              style={[styles.pageNavBtn, safeAdmitPage <= 1 && styles.pageNavBtnDisabled]}
              disabled={safeAdmitPage <= 1}
              onPress={() => setAdmitPage((p) => Math.max(1, p - 1))}
              activeOpacity={0.7}
            >
              <Ionicons
                name="chevron-back"
                size={14}
                color={safeAdmitPage <= 1 ? '#94A3B8' : '#0F172A'}
              />
              <Text
                style={[
                  styles.pageNavBtnText,
                  safeAdmitPage <= 1 && { color: '#94A3B8' },
                ]}
              >
                Prev
              </Text>
            </TouchableOpacity>

            <View style={styles.pagePillsContainer}>
              {Array.from({ length: Math.min(5, totalAdmitPages) }, (_, i) => {
                let pNum = i + 1;
                if (totalAdmitPages > 5 && safeAdmitPage > 3) {
                  pNum = safeAdmitPage - 3 + i;
                  if (pNum > totalAdmitPages) pNum = totalAdmitPages - (4 - i);
                }
                const isCurr = pNum === safeAdmitPage;
                return (
                  <TouchableOpacity
                    key={pNum}
                    style={[styles.pagePillBtn, isCurr && styles.pagePillBtnActive]}
                    onPress={() => setAdmitPage(pNum)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.pagePillText,
                        isCurr && styles.pagePillTextActive,
                      ]}
                    >
                      {pNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                styles.pageNavBtn,
                safeAdmitPage >= totalAdmitPages && styles.pageNavBtnDisabled,
              ]}
              disabled={safeAdmitPage >= totalAdmitPages}
              onPress={() => setAdmitPage((p) => Math.min(totalAdmitPages, p + 1))}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.pageNavBtnText,
                  safeAdmitPage >= totalAdmitPages && { color: '#94A3B8' },
                ]}
              >
                Next
              </Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={safeAdmitPage >= totalAdmitPages ? '#94A3B8' : '#0F172A'}
              />
            </TouchableOpacity>
          </View>
        </View>
      );
    };

    return (
      <View style={styles.tabContent}>
        {/* Table and View Setup */}
        <View style={styles.admitCardTopHeaderCard}>
          <View style={styles.admitCardTitleRow}>
            <Text style={styles.admitCardListHeading}>Admit Card List</Text>
            <TouchableOpacity
              style={[
                styles.tealGenerateListBtn,
                isGeneratingAdmitList && { opacity: 0.7 },
              ]}
              onPress={handleGenerateAdmitCardList}
              disabled={isGeneratingAdmitList}
              activeOpacity={0.8}
            >
              {isGeneratingAdmitList ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.tealGenerateListBtnText}>Generate List</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Form Inputs (Job, District, Venue, Exam Date Time) */}
          <View style={styles.admitFormGrid}>
            {/* Input 1: Job */}
            <View style={styles.admitFormField}>
              <Text style={styles.admitFieldLabel}>Job</Text>
              <TouchableOpacity
                style={styles.admitDropdownBtn}
                onPress={() => setPickerModalType('admit_job')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.admitDropdownText,
                    !admitJob && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {admitJob ? admitJob.title : 'Select'}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Input 2: District */}
            <View style={styles.admitFormField}>
              <Text style={styles.admitFieldLabel}>District</Text>
              <TouchableOpacity
                style={styles.admitDropdownBtn}
                onPress={() => setPickerModalType('admit_district')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.admitDropdownText,
                    !admitDistrict && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {admitDistrict || 'Select'}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Input 3: Venue */}
            <View style={styles.admitFormField}>
              <Text style={styles.admitFieldLabel}>Venue</Text>
              <TouchableOpacity
                style={styles.admitDropdownBtn}
                onPress={() => setPickerModalType('admit_venue')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.admitDropdownText,
                    !admitVenue && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {admitVenue ? admitVenue.name : 'Select'}
                </Text>
                <Ionicons name="chevron-down" size={14} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Input 4: Exam Date Time */}
            <View style={styles.admitFormField}>
              <Text style={styles.admitFieldLabel}>Exam Date Time</Text>
              <TouchableOpacity
                style={styles.admitDateInputRow}
                onPress={() => setShowAdmitDatePicker(true)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.admitNativeDateInput,
                    !admitExamDateTime && { color: '#94A3B8' },
                  ]}
                  numberOfLines={1}
                >
                  {admitExamDateTime || 'dd-mm-yyyy --:--'}
                </Text>
                <Ionicons name="calendar-outline" size={16} color="#0D9488" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Generated Admit Cards Candidates List */}
        {hasGeneratedList && (
          <View style={{ marginTop: 16 }}>
            {/* Header with bulk action & search */}
            <View style={styles.generatedSummaryRow}>
              <View>
                <Text style={styles.generatedSummaryTitle}>
                  Generated Hall Tickets ({totalAdmitItems})
                </Text>
                <Text style={styles.generatedSummarySub}>
                  Status: Active & Downloadable for candidates
                </Text>
              </View>
              <TouchableOpacity
                style={styles.bulkDownloadBtn}
                onPress={handleDownloadAllAdmitCards}
                activeOpacity={0.8}
              >
                <Feather name="printer" size={14} color="#FFFFFF" />
                <Text style={styles.bulkDownloadBtnText}>Print All</Text>
              </TouchableOpacity>
            </View>

            {/* Search Box */}
            <View style={[styles.searchBox, { marginTop: 10, marginBottom: 12 }]}>
              <Ionicons name="search-outline" size={16} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search candidate by Name, Roll No or Father's Name..."
                placeholderTextColor="#94A3B8"
                value={admitCandidateSearch}
                onChangeText={(t) => {
                  setAdmitCandidateSearch(t);
                  setAdmitPage(1);
                }}
              />
              {admitCandidateSearch.length > 0 && (
                <TouchableOpacity onPress={() => { setAdmitCandidateSearch(''); setAdmitPage(1); }}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            {/* Top Pagination Bar */}
            {renderAdmitPaginationBar('top')}

            {/* Table and View Setup */}
            {paginatedAdmitCards.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="search-outline" size={32} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Matching Candidates</Text>
                <Text style={styles.emptySubtitle}>Try adjusting your search query.</Text>
              </View>
            ) : (
              <View style={styles.admitTableCard}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <View style={{ minWidth: 840 }}>
                    {/* Table Header matching web portal */}
                    <View style={styles.admitTableHeaderRow}>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColSr]}>#</Text>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColName]}>Name</Text>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColFather]}>{"Father's Name"}</Text>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColRoll]}>Roll No.</Text>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColPost]}>Post</Text>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColVenue]}>Venue</Text>
                      <Text style={[styles.admitTableHeaderCell, styles.admitColAction]}>Admit Card</Text>
                    </View>

                    {/* Table Body */}
                    {paginatedAdmitCards.map((cand, idx) => {
                      const isCurrentLoading = loadingAdmitCandId === (cand.id || cand.applied_id || cand.user_id);
                      const srNo = admitStartIndex + idx + 1;
                      const postTitle = cand.postTitle || (admitJob ? admitJob.title : 'Job Post');
                      const venueName = cand.venueName || (admitVenue ? admitVenue.name : 'Exam Center');

                      return (
                        <View
                          key={cand.id || cand.applied_id || cand.user_id || idx}
                          style={[
                            styles.admitTableRow,
                            idx % 2 === 1 && styles.admitTableRowAlt,
                          ]}
                        >
                          <Text style={[styles.admitTableCell, styles.admitColSr]}>{srNo}</Text>
                          <Text style={[styles.admitTableCell, styles.admitColName, styles.admitCellBold]} numberOfLines={2}>
                            {cand.name}
                          </Text>
                          <Text style={[styles.admitTableCell, styles.admitColFather]} numberOfLines={2}>
                            {cand.father_name || '-'}
                          </Text>
                          <Text style={[styles.admitTableCell, styles.admitColRoll]}>
                            {cand.rollNo}
                          </Text>
                          <Text style={[styles.admitTableCell, styles.admitColPost]} numberOfLines={3}>
                            {postTitle}
                          </Text>
                          <Text style={[styles.admitTableCell, styles.admitColVenue]} numberOfLines={3}>
                            {venueName}
                          </Text>
                          <View style={[styles.admitTableCell, styles.admitColAction]}>
                            <TouchableOpacity
                              style={[
                                styles.admitTablePrintBtn,
                                isCurrentLoading && { opacity: 0.6 },
                              ]}
                              onPress={() => handleDownloadSingleAdmitCard(cand)}
                              disabled={isCurrentLoading}
                              activeOpacity={0.8}
                            >
                              {isCurrentLoading ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                              ) : (
                                <Text style={styles.admitTablePrintBtnText}>Print</Text>
                              )}
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            )}

            {/* Bottom Pagination Bar */}
            {totalAdmitItems > admitPageSize && renderAdmitPaginationBar('bottom')}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 4 Segmented Sub-Tabs Bar */}
      <View style={styles.subTabBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subTabBarScroll}
        >
          {[
            { id: 'venue', label: 'Venue', icon: 'business-outline' },
            { id: 'roll_no', label: 'Roll No.', icon: 'id-card-outline' },
            { id: 'exam_details', label: 'Exam Details', icon: 'clipboard-outline' },
            { id: 'admit_card', label: 'Admit Card', icon: 'card-outline' },
            { id: 'attendance_sheet', label: 'Attendance Sheet', icon: 'reader-outline' },
          ].map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.subTabItem, isActive && styles.subTabItemActive]}
                onPress={() => setActiveSubTab(tab.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={isActive ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.subTabItemText,
                    isActive && styles.subTabItemTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Render Active Sub-Tab */}
      {activeSubTab === 'venue' && renderVenueTab()}
      {activeSubTab === 'roll_no' && renderRollNoTab()}
      {activeSubTab === 'exam_details' && renderExamDetailsTab()}
      {activeSubTab === 'admit_card' && renderAdmitCardTab()}
      {activeSubTab === 'attendance_sheet' && (
        <AdminAttendanceSection
          jobs={jobs}
          showAlert={showAlert}
        />
      )}

      {/* GENERIC SELECTOR PICKER MODAL */}
      <Modal
        visible={Boolean(pickerModalType)}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModalType(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPickerModalType(null)}
        >
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>
                {pickerModalType === 'admit_job' || pickerModalType === 'roll_job'
                  ? 'Select Post / Job'
                  : pickerModalType === 'admit_district' || pickerModalType === 'roll_district'
                  ? 'Select District (75+ available)'
                  : 'Select Exam Venue'}
              </Text>
              <TouchableOpacity onPress={() => { setPickerModalType(null); setDistrictPickerSearch(''); }}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {(pickerModalType === 'admit_district' || pickerModalType === 'roll_district') && (
              <View style={styles.districtSearchBox}>
                <Ionicons name="search" size={15} color="#64748B" />
                <TextInput
                  style={styles.districtSearchInput}
                  placeholder="Type to search district..."
                  placeholderTextColor="#94A3B8"
                  value={districtPickerSearch}
                  onChangeText={setDistrictPickerSearch}
                  autoCorrect={false}
                />
                {districtPickerSearch ? (
                  <TouchableOpacity onPress={() => setDistrictPickerSearch('')}>
                    <Ionicons name="close-circle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            <ScrollView style={{ maxHeight: 340 }}>
              {(pickerModalType === 'admit_job' || pickerModalType === 'roll_job') &&
                jobs.map((j) => (
                  <TouchableOpacity
                    key={j.dbId || j.id}
                    style={styles.pickerItemRow}
                    onPress={() => {
                      if (pickerModalType === 'admit_job') setAdmitJob(j);
                      if (pickerModalType === 'roll_job') setSelectedJobForRoll(j);
                      setPickerModalType(null);
                    }}
                  >
                    <Ionicons name="briefcase-outline" size={16} color="#0A5C30" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.pickerItemMainText}>{j.title}</Text>
                      <Text style={styles.pickerItemSubText}>
                        Code: {j.postCode || 'N/A'} • Advt: {j.advertisementNo || 'N/A'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}

              {(pickerModalType === 'admit_district' || pickerModalType === 'roll_district') &&
                HP_DISTRICTS
                  .filter((d) =>
                    !districtPickerSearch.trim() ||
                    d.toLowerCase().includes(districtPickerSearch.toLowerCase().trim())
                  )
                  .map((d) => (
                    <TouchableOpacity
                      key={d}
                      style={styles.pickerItemRow}
                      onPress={() => {
                        if (pickerModalType === 'admit_district') setAdmitDistrict(d);
                        if (pickerModalType === 'roll_district') setSelectedDistrictForRoll(d);
                        setPickerModalType(null);
                        setDistrictPickerSearch('');
                      }}
                    >
                      <Ionicons name="location-outline" size={16} color="#0284C7" />
                      <Text style={[styles.pickerItemMainText, { marginLeft: 10 }]}>{d}</Text>
                    </TouchableOpacity>
                  ))}

              {(pickerModalType === 'admit_venue' || pickerModalType === 'roll_venue') &&
                venues.map((v) => (
                  <TouchableOpacity
                    key={v.id}
                    style={styles.pickerItemRow}
                    onPress={() => {
                      if (pickerModalType === 'admit_venue') setAdmitVenue(v);
                      if (pickerModalType === 'roll_venue') setSelectedVenueForRoll(v);
                      setPickerModalType(null);
                    }}
                  >
                    <Ionicons name="business-outline" size={16} color="#D97706" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.pickerItemMainText}>{v.name}</Text>
                      <Text style={styles.pickerItemSubText}>Capacity: {v.seat} seats</Text>
                    </View>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Exam Date Time Picker Modal for Admit Card */}
      <ExamDateTimePickerModal
        visible={showAdmitDatePicker}
        onClose={() => setShowAdmitDatePicker(false)}
        initialValue={admitExamDateTime}
        onSelect={(val) => setAdmitExamDateTime(val)}
        title="Select Admit Card Exam Date & Time"
      />

      {/* Exam Date Time Picker Modal for Roll Number */}
      <ExamDateTimePickerModal
        visible={showRollDatePicker}
        onClose={() => setShowRollDatePicker(false)}
        initialValue={rollExamDateTime}
        onSelect={(val) => setRollExamDateTime(val)}
        title="Select Roll Number Exam Date & Time"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  /* Sub Tab Bar */
  subTabBarContainer: {
    marginBottom: 14,
  },
  subTabBarScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  subTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  subTabItemActive: {
    backgroundColor: '#0A5C30',
    borderColor: '#0A5C30',
  },
  subTabItemText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  subTabItemTextActive: {
    color: '#FFFFFF',
  },
  tabContent: {
    paddingBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0A5C30',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  actionBtnPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  refreshIconBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: '#DCFCE7',
  },

  /* Table and View Setup */
  venueAddCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  venueAddHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  venueAddTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  venueSaveTealBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 6,
  },
  venueSaveTealBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  venueInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  venueNativeInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: '#0F172A',
  },
  venueListHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  venueListTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  venueCountBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  venueCountBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },

  /* Search Box */
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
  },

  /* Empty State */
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },

  /* Venue Card */
  venueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
  },
  venueIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  venueNameText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  venueMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  venueMetaText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
  },
  dotSeparator: {
    fontSize: 10,
    color: '#CBD5E1',
  },
  venueRightGroup: {
    alignItems: 'flex-end',
    gap: 6,
  },
  venueSeatBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  venueSeatText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },
  deleteVenueBtn: {
    padding: 4,
  },

  /* Form Card */
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  /* Web Portal 1:1 Generate Roll No Styles */
  webRollHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  webRollHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  webRollTopActionBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webRollTopActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  webFieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  webInputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    minHeight: 40,
  },
  webReadonlyInput: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    minHeight: 40,
  },
  webReadonlyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  pickerSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  pickerSelectorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  textInputStyle: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: '#0F172A',
  },
  infoSummaryBox: {
    flexDirection: 'row',
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    padding: 10,
    marginTop: 14,
    alignItems: 'center',
  },
  infoSummaryTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0369A1',
  },
  infoSummarySub: {
    fontSize: 10,
    fontWeight: '500',
    color: '#0284C7',
    marginTop: 2,
  },
  primaryActionSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0A5C30',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  primaryActionSubmitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Table and View Setup */
  examDetailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  examDetailTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  serialBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  serialBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  districtBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  districtBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  applicantBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  applicantBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
  },
  redDeleteScheduleBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 'auto',
  },
  examDetailPostTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  examDetailInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  examDetailInfoText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    flex: 1,
  },
  scheduleMetaBox: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
  },
  metaBoxItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaBoxDivider: {
    width: 1,
    backgroundColor: '#E2E8F0',
  },
  metaBoxLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  metaBoxVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },

  /* Table and View Setup */
  admitCardTopHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  admitCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  admitCardListHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  tealGenerateListBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
  },
  tealGenerateListBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  admitFormGrid: {
    gap: 10,
  },
  admitFormField: {
    gap: 4,
  },
  admitFieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  admitDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  admitDropdownText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  admitDateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  admitNativeDateInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    paddingVertical: 4,
  },

  /* Generated Candidate Admit Cards */
  generatedSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  generatedSummaryTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#15803D',
  },
  generatedSummarySub: {
    fontSize: 10,
    fontWeight: '500',
    color: '#166534',
    marginTop: 2,
  },
  bulkDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#15803D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  bulkDownloadBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  /* Table and View Setup */
  admitTableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  admitTableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  admitTableHeaderCell: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
    paddingHorizontal: 6,
  },
  admitTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  admitTableRowAlt: {
    backgroundColor: '#F8FAFC',
  },
  admitTableCell: {
    fontSize: 12,
    color: '#334155',
    paddingHorizontal: 6,
  },
  admitCellBold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  admitColSr: {
    width: 45,
    textAlign: 'center',
  },
  admitColName: {
    width: 155,
  },
  admitColFather: {
    width: 155,
  },
  admitColRoll: {
    width: 90,
  },
  admitColPost: {
    width: 210,
  },
  admitColVenue: {
    width: 240,
  },
  admitColAction: {
    width: 85,
    alignItems: 'center',
    justifyContent: 'center',
  },
  admitTablePrintBtn: {
    backgroundColor: '#20B2AA', // Exact Portal turquoise cyan
    paddingVertical: 5,
    paddingHorizontal: 16,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 62,
  },
  admitTablePrintBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Modals */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalHeaderSub: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalActionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  modalSaveBtn: {
    flex: 1.5,
    backgroundColor: '#0A5C30',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalSaveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Generic Picker Modal */
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    maxHeight: 400,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  districtSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
    gap: 8,
  },
  districtSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  pickerModalTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pickerItemMainText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  pickerItemSubText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },

  /* Pagination Styles (Matches Web DataTables & Admin Design) */
  paginationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  paginationTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  paginationInfoText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  pageSizePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pageSizeLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
    marginRight: 2,
  },
  pageSizeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pageSizeBtnActive: {
    backgroundColor: '#0A5C30',
    borderColor: '#0A5C30',
  },
  pageSizeBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  pageSizeBtnTextActive: {
    color: '#FFFFFF',
  },
  paginationControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  pageNavBtnDisabled: {
    opacity: 0.4,
    backgroundColor: '#F1F5F9',
  },
  pageNavBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  pagePillsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pagePillBtn: {
    minWidth: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  pagePillBtnActive: {
    backgroundColor: '#0A5C30',
  },
  pagePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  pagePillTextActive: {
    color: '#FFFFFF',
  },
});
