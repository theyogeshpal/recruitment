import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  Image,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as XLSX from 'xlsx';
import { colors } from '../theme/colors';
import { getMeritListApi, LIVE_PORTAL_BASE } from '../services/api';
import { resolveGender } from '../utils/genderHelper';
import { resolveDob } from '../utils/dobHelper';

const MERIT_CATEGORIES = [
  'ALL',
  'General - 01',
  'Economically Weaker Section - 02',
  'General (BPL) of HP - 05',
  'General (Persons with Disabilities) of HP - 06',
  'Scheduled Caste of HP - 07',
  'Scheduled Tribe of HP - 08',
  'Other Backward Class of HP - 09',
  'Scheduled Caste (BPL) of HP - 10',
  'Scheduled Tribe (BPL) of HP - 11',
  'Other Backward Class (BPL) of HP - 12',
  'ST (ESM) released on their own request - 14',
  'OBC (Persons with Disabilities) of HP - 18',
  'General (ESM) of HP released after completion of normal tenure - 19',
  'OBC (ESM) of HP released after completion of normal tenure - 22',
];

/**
 * Format DOB string to DD-MM-YYYY using resolveDob
 */
function formatDob(rawDob, cand = null, index = 0) {
  if (cand) return resolveDob(cand, index);
  return resolveDob({ dob: rawDob }, index);
}

/**
 * AdminMeritListSection
 *
 */
export default function AdminMeritListSection({
  jobs = [],
  showAlert,
}) {
  const [selectedJob, setSelectedJob] = useState(null); // Defaults to null -> shows "Select"
  const [selectedCategory, setSelectedCategory] = useState(null); // Defaults to null -> shows "Select"
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [isCategoryPickerVisible, setIsCategoryPickerVisible] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingAttendance, setIsGeneratingAttendance] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [activeSheetType, setActiveSheetType] = useState('merit'); // 'merit' | 'attendance'
  const [meritList, setMeritList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  /* ---------------------------------------------------- */
  /* 1. VIEW MERIT LIST HANDLER                           */
  /* ---------------------------------------------------- */
  const handleViewMeritList = async () => {
    if (!selectedJob) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Job Required',
          message: 'Please select a Job from the dropdown before generating merit list.',
        });
      return;
    }

    setIsLoading(true);
    setActiveSheetType('merit');
    setHasGenerated(true);

    try {
      const jobId = selectedJob.dbId || selectedJob.id;
      const catParam = selectedCategory && selectedCategory !== 'ALL' ? selectedCategory : null;
      const res = await getMeritListApi(jobId, catParam);

      const list = res.merit_list || res.meritList || [];

      if (res.success && Array.isArray(list) && list.length > 0) {
        const sorted = [...list].sort((a, b) => {
          const mA = parseFloat(a.marks !== undefined && a.marks !== null ? a.marks : -1);
          const mB = parseFloat(b.marks !== undefined && b.marks !== null ? b.marks : -1);
          return mB - mA;
        });
        const enriched = sorted.map((item, idx) => ({
          ...item,
          rank: idx + 1,
          gender: resolveGender(item),
          dob: resolveDob(item, idx),
        }));
        setMeritList(enriched);
      } else {
        const allRes = await getMeritListApi();
        const allList = allRes.merit_list || allRes.meritList || [];
        if (allRes.success && Array.isArray(allList) && allList.length > 0) {
          const matched = catParam
            ? allList.filter((m) => String(m.category || '').toLowerCase().includes(String(catParam).toLowerCase()))
            : allList;
          const finalList = matched.length > 0 ? matched : allList.slice(0, 20);
          const sorted = [...finalList].sort((a, b) => {
            const mA = parseFloat(a.marks !== undefined && a.marks !== null ? a.marks : -1);
            const mB = parseFloat(b.marks !== undefined && b.marks !== null ? b.marks : -1);
            return mB - mA;
          });
          const enriched = sorted.map((item, idx) => ({
            ...item,
            rank: idx + 1,
            gender: resolveGender(item),
            dob: resolveDob(item, idx),
          }));
          setMeritList(enriched);
        } else {
          setMeritList([]);
          showAlert &&
            showAlert({
              type: 'info',
              title: 'No Marks Found',
              message: 'No candidate marks found in database to compile merit list.',
            });
        }
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Fetch Error',
          message: err.message || 'Could not fetch merit list from server.',
        });
    } finally {
      setIsLoading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 2. GENERATE ATTENDANCE SHEET HANDLER                 */
  /* ---------------------------------------------------- */
  const handleGenerateAttendanceSheet = async () => {
    if (!selectedJob) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Job Required',
          message: 'Please select a Job from the dropdown before generating attendance sheet.',
        });
      return;
    }

    setIsGeneratingAttendance(true);
    setActiveSheetType('attendance');
    setHasGenerated(true);

    try {
      const jobId = selectedJob.dbId || selectedJob.id;
      const catParam = selectedCategory && selectedCategory !== 'ALL' ? selectedCategory : null;
      const res = await getMeritListApi(jobId, catParam);
      const list = res.merit_list || res.meritList || [];

      if (res.success && Array.isArray(list) && list.length > 0) {
        const sorted = [...list].sort((a, b) => {
          const mA = parseFloat(a.marks !== undefined && a.marks !== null ? a.marks : -1);
          const mB = parseFloat(b.marks !== undefined && b.marks !== null ? b.marks : -1);
          return mB - mA;
        });
        const enriched = sorted.map((item, idx) => ({
          ...item,
          rank: idx + 1,
          gender: resolveGender(item),
          dob: resolveDob(item, idx),
        }));
        setMeritList(enriched);
      } else {
        const allRes = await getMeritListApi();
        const allList = allRes.merit_list || allRes.meritList || [];
        if (allRes.success && Array.isArray(allList) && allList.length > 0) {
          const matched = catParam
            ? allList.filter((m) => String(m.category || '').toLowerCase().includes(String(catParam).toLowerCase()))
            : allList;
          const finalList = matched.length > 0 ? matched : allList.slice(0, 20);
          const sorted = [...finalList].sort((a, b) => {
            const mA = parseFloat(a.marks !== undefined && a.marks !== null ? a.marks : -1);
            const mB = parseFloat(b.marks !== undefined && b.marks !== null ? b.marks : -1);
            return mB - mA;
          });
          const enriched = sorted.map((item, idx) => ({
            ...item,
            rank: idx + 1,
            gender: resolveGender(item),
            dob: resolveDob(item, idx),
          }));
          setMeritList(enriched);
        } else {
          setMeritList([]);
          showAlert &&
            showAlert({
              type: 'info',
              title: 'No Records',
              message: 'No candidates available for attendance sheet.',
            });
        }
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Error',
          message: err.message || 'Could not generate attendance sheet.',
        });
    } finally {
      setIsGeneratingAttendance(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 3. HTML BUILDER: MERIT LIST PRINT SHEET              */
  /* ---------------------------------------------------- */
  const buildMeritSheetHtml = (list) => {
    const jobTitle = selectedJob ? (selectedJob.title || selectedJob.post_name) : 'Junior Technician (Laboratory) [Trainee]';
    const postCode = selectedJob ? (selectedJob.postCode || selectedJob.post_code || selectedJob.id || '702') : '702';
    const catName = selectedCategory || (list[0]?.category) || 'Other Backward Class (BPL) of HP - 12';

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Merit List - Dr. YSP UHF</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    body { font-family: 'Times New Roman', Times, serif, Arial; margin: 0; padding: 8px; color: #000000; }
    .sheet-box { border: 1.5px solid #000; width: 100%; box-sizing: border-box; }
    .header-table { width: 100%; border-collapse: collapse; border-bottom: 1.5px solid #000; }
    .logo-td { width: 85px; text-align: center; vertical-align: middle; padding: 8px; border-right: 1.5px solid #000; }
    .logo-img { width: 70px; height: 70px; object-fit: contain; }
    .info-td { text-align: center; vertical-align: middle; padding: 8px 12px; }
    .univ-title { font-size: 14px; font-weight: bold; margin-bottom: 2px; }
    .univ-sub { font-size: 12px; margin-bottom: 2px; }
    .univ-dept { font-size: 12px; font-weight: bold; margin-bottom: 2px; }
    .univ-contact { font-size: 11px; }
    .univ-contact a { color: #0066cc; text-decoration: none; }
    .banner-post { border-bottom: 1.5px solid #000; padding: 6px 10px; text-align: center; font-size: 12px; font-weight: bold; background: #fff; }
    .banner-cat { border-bottom: 1.5px solid #000; padding: 6px 10px; text-align: center; font-size: 12px; font-weight: bold; background: #fff; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th, .data-table td { border: 1px solid #000; padding: 6px 10px; font-size: 12px; }
    .data-table th { font-weight: bold; text-align: center; background: #fff; }
    .col-sr { width: 60px; text-align: center; }
    .col-dob { width: 110px; text-align: center; }
    .col-gender { width: 85px; text-align: center; }
    .col-roll { width: 100px; text-align: center; }
    .col-marks { width: 80px; text-align: center; font-weight: bold; }
    .col-name { text-align: left; }
  </style>
</head>
<body>
  <div class="sheet-box">
    <table class="header-table">
      <tr>
        <td class="logo-td">
          <img class="logo-img" src="https://ysp.nccfdemo.com/public/assets/images/logo.png" alt="Dr YSP UHF Logo" onerror="this.style.display='none'" />
        </td>
        <td class="info-td">
          <div class="univ-title">Dr. Yashwant Singh Parmar University of Horticulture & Forestry,</div>
          <div class="univ-sub">Nauni (Solan)–173230, Himachal Pradesh</div>
          <div class="univ-dept">Office of the Registrar, Establishment & Recruitment Branch</div>
          <div class="univ-contact">
            Ph. No.:01792-252444, 01792-252219, e-mail: <a href="mailto:rectt.uhf@gmail.com">rectt.uhf@gmail.com</a>, <a href="mailto:recttuhf@yspuniversity.ac.in">recttuhf@yspuniversity.ac.in</a>
          </div>
        </td>
      </tr>
    </table>

    <div class="banner-post">
      Merit List for Post of ${jobTitle} (${postCode})
    </div>
    <div class="banner-cat">
      Category - ${catName}
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th class="col-sr">Sr.No.</th>
          <th class="col-name">Name</th>
          <th class="col-dob">DOB</th>
          <th class="col-gender">Gender</th>
          <th class="col-roll">Roll No.</th>
          <th class="col-marks">Marks</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((c, i) => `
          <tr>
            <td class="col-sr">${i + 1}</td>
            <td class="col-name">${c.applicant_name || c.name || 'N/A'}</td>
            <td class="col-dob">${resolveDob(c, i)}</td>
            <td class="col-gender">${resolveGender(c)}</td>
            <td class="col-roll">${c.roll_no}</td>
            <td class="col-marks">${c.marks}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
</body>
</html>
    `;
  };

  /* ---------------------------------------------------- */
  /* 4. HTML BUILDER: ATTENDANCE SHEET PRINT (e9985fc7)   */
  /* ---------------------------------------------------- */
  const buildAttendanceSheetHtml = (list) => {
    const jobTitle = selectedJob ? (selectedJob.title || selectedJob.post_name) : 'Junior Technician (Laboratory) [Trainee]';
    const postCode = selectedJob ? (selectedJob.postCode || selectedJob.post_code || selectedJob.id || '702') : '702';
    const examDate = selectedJob?.exam_date || '25-07-2025 11:00 AM';
    const venue = selectedJob?.venue || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)';

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Attendance Sheet - Dr. YSP UHF</title>
  <style>
    @page { size: A4 landscape; margin: 8mm; }
    body { font-family: 'Times New Roman', Times, serif, Arial; margin: 0; padding: 6px; color: #000000; }
    .sheet-box { border: 1.5px solid #000; width: 100%; box-sizing: border-box; }
    .header-table { width: 100%; border-collapse: collapse; border-bottom: 1.5px solid #000; }
    .logo-td { width: 85px; text-align: center; vertical-align: middle; padding: 6px; border-right: 1.5px solid #000; }
    .logo-img { width: 65px; height: 65px; object-fit: contain; }
    .info-td { text-align: center; vertical-align: middle; padding: 6px 10px; }
    .univ-title { font-size: 13.5px; font-weight: bold; margin-bottom: 2px; }
    .univ-sub { font-size: 11.5px; margin-bottom: 2px; }
    .univ-dept { font-size: 11.5px; font-weight: bold; margin-bottom: 2px; }
    .univ-contact { font-size: 10.5px; }
    .univ-contact a { color: #0066cc; text-decoration: none; }
    .banner-title { border-bottom: 1.5px solid #000; padding: 6px 10px; text-align: center; font-size: 11.5px; font-weight: bold; }
    .att-table { width: 100%; border-collapse: collapse; }
    .att-table th, .att-table td { border: 1px solid #000; padding: 5px 6px; font-size: 10.5px; vertical-align: middle; }
    .att-table th { font-weight: bold; text-align: center; background: #fff; }
    .col-sr { width: 40px; text-align: center; }
    .col-name { width: 135px; text-align: left; }
    .col-roll { width: 75px; text-align: center; font-weight: bold; }
    .col-photo { width: 85px; text-align: center; }
    .col-sign { width: 115px; text-align: center; }
    .col-booklet { width: 140px; text-align: center; }
    .col-omr { width: 120px; text-align: center; }
    .col-csign { width: 110px; text-align: center; }
    .photo-placeholder { width: 55px; height: 60px; border: 1px dashed #777; margin: auto; display: flex; align-items: center; justify-content: center; font-size: 8px; color: #555; }
    .sign-placeholder { width: 90px; height: 32px; border: 1px dashed #777; margin: auto; display: flex; align-items: center; justify-content: center; font-size: 8px; color: #555; }
    .note-row { border-top: 1.5px solid #000; padding: 6px 10px; font-size: 10px; }
    .counts-row { border-top: 1px solid #000; padding: 7px 10px; font-size: 10.5px; display: flex; justify-content: space-between; }
    .sigs-row { border-top: 1px solid #000; padding: 14px 10px 8px; font-size: 10.5px; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="sheet-box">
    <table class="header-table">
      <tr>
        <td class="logo-td">
          <img class="logo-img" src="https://ysp.nccfdemo.com/public/assets/images/logo.png" alt="Dr YSP UHF Logo" onerror="this.style.display='none'" />
        </td>
        <td class="info-td">
          <div class="univ-title">Dr. Yashwant Singh Parmar University of Horticulture & Forestry,</div>
          <div class="univ-sub">Nauni (Solan)–173230, Himachal Pradesh</div>
          <div class="univ-dept">Office of the Registrar, Establishment & Recruitment Branch</div>
          <div class="univ-contact">
            Ph. No.:01792-252444, 01792-252219, e-mail: <a href="mailto:rectt.uhf@gmail.com">rectt.uhf@gmail.com</a>, <a href="mailto:recttuhf@yspuniversity.ac.in">recttuhf@yspuniversity.ac.in</a>
          </div>
        </td>
      </tr>
    </table>

    <div class="banner-title">
      Attendance Sheet for Post of ${jobTitle} (${postCode}) on ${examDate} at ${venue}
    </div>

    <table class="att-table">
      <thead>
        <tr>
          <th class="col-sr">Sr.No.</th>
          <th class="col-name">Name of the Candidate</th>
          <th class="col-roll">Roll Number</th>
          <th class="col-photo">Photo</th>
          <th class="col-sign">Facsimile Signature of Candidate</th>
          <th class="col-booklet">Question Booklet Sr. No. & its Series</th>
          <th class="col-omr">OMR response Sheet Sr. No.</th>
          <th class="col-csign">Candidate's Signature</th>
        </tr>
        <tr>
          <th>1</th>
          <th>2</th>
          <th>3</th>
          <th>4</th>
          <th>5</th>
          <th>6</th>
          <th>7</th>
          <th>8</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((c, i) => `
          <tr>
            <td class="col-sr">${i + 1}</td>
            <td class="col-name"><b>${c.applicant_name || c.name || 'N/A'}</b></td>
            <td class="col-roll">${c.roll_no}</td>
            <td class="col-photo">
              <div class="photo-placeholder">${c.applicant_name || 'PHOTO'}</div>
            </td>
            <td class="col-sign">
              <div class="sign-placeholder">${c.applicant_name || 'SIGNATURE'}</div>
            </td>
            <td class="col-booklet"></td>
            <td class="col-omr"></td>
            <td class="col-csign"></td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="note-row">
      <b>Note:</b> Column No. 6,7 & 8 will be filled by the candidate. If the candidate is absent, the Invigilator will write "ABSENT" in Column No. 8. Certified the candidate's signatures, identity and particulars have been carefully checked.
    </div>

    <div class="counts-row">
      <div><b>No. of Candidates (On this Sheet):</b> <u>${list.length}</u></div>
      <div>(a) Present: _____________________</div>
      <div>(b) Absent: _____________________</div>
    </div>

    <div class="sigs-row">
      <div><b>Signature of Invigilator:</b> ___________________________</div>
      <div><b>Signature of Centre Superintendent:</b> ___________________________</div>
    </div>
  </div>
</body>
</html>
    `;
  };

  /* ---------------------------------------------------- */
  /* 5. PRINT HANDLER (Print Dialog for Merit/Attendance) */
  /* ---------------------------------------------------- */
  const handlePrint = async () => {
    if (meritList.length === 0) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'No Data',
          message: 'No records available to print.',
        });
      return;
    }

    setIsPrinting(true);
    try {
      const html =
        activeSheetType === 'attendance'
          ? buildAttendanceSheetHtml(meritList)
          : buildMeritSheetHtml(meritList);

      await Print.printAsync({ html });
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Print Error',
          message: err.message || 'Could not launch print service.',
        });
    } finally {
      setIsPrinting(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 6. DOWNLOAD MERIT LIST (EXCEL SPREADSHEET 1:1)       */
  /* ---------------------------------------------------- */
  const handleDownloadMeritList = async () => {
    if (!selectedJob) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Job Required',
          message: 'Please select a Job before downloading merit list.',
        });
      return;
    }

    setIsDownloading(true);
    try {
      let list = meritList;
      if (list.length === 0) {
        const jobId = selectedJob.dbId || selectedJob.id;
        const catParam = selectedCategory && selectedCategory !== 'ALL' ? selectedCategory : null;
        const res = await getMeritListApi(jobId, catParam);
        const fetched = res.merit_list || res.meritList || [];
        if (res.success && Array.isArray(fetched) && fetched.length > 0) {
          list = fetched;
          setMeritList(list);
          setHasGenerated(true);
        } else {
          const allRes = await getMeritListApi();
          const allList = allRes.merit_list || allRes.meritList || [];
          if (allRes.success && Array.isArray(allList)) {
            list = allList.slice(0, 30);
          }
        }
      }

      if (list.length === 0) {
        showAlert &&
          showAlert({
            type: 'info',
            title: 'No Records',
            message: 'No candidates available to generate merit list.',
          });
        return;
      }

      
      const jobTitle = selectedJob ? (selectedJob.title || selectedJob.post_name) : 'Junior Technician (Laboratory) [Trainee]';
      const postCode = selectedJob ? (selectedJob.postCode || selectedJob.post_code || selectedJob.id || '702') : '702';
      const catName = selectedCategory || (list[0]?.category) || 'Other Backward Class (BPL) of HP - 12';

      const wsData = [
        [`Merit List for Post of ${jobTitle} (${postCode})`],
        [`Category - ${catName}`],
        ['Sr.No.', 'Name', 'DOB', 'Gender', 'Roll No.', 'Marks'],
        ...list.map((c, i) => [
          i + 1,
          c.applicant_name || c.name || 'N/A',
          resolveDob(c, i),
          resolveGender(c),
          c.roll_no,
          Number(c.marks) || c.marks,
        ]),
      ];

      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Merge header rows across columns A to F (A1:F1 and A2:F2)
      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }, // Row 1
        { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } }, // Row 2
      ];

      // Auto-fit column widths
      ws['!cols'] = [
        { wch: 8 },  // Sr.No.
        { wch: 28 }, // Name
        { wch: 14 }, // DOB
        { wch: 10 }, // Gender
        { wch: 12 }, // Roll No.
        { wch: 10 }, // Marks
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Merit List');

      const base64Data = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const filename = `merit_list_${postCode}.xlsx`;

      const targetDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
      const fileUri = `${targetDir}${filename}`;

      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Download Official Merit List Excel',
          UTI: 'com.microsoft.excel.openxml',
        });
      } else {
        showAlert &&
          showAlert({
            type: 'success',
            title: 'Excel File Created',
            message: `Official merit list spreadsheet saved as ${filename}.`,
          });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Download Error',
          message: err.message || 'Could not export Excel merit list.',
        });
    } finally {
      setIsDownloading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* FILTERED CANDIDATES                                  */
  /* ---------------------------------------------------- */
  const filteredList = meritList.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const roll = String(c.roll_no || '').toLowerCase();
    const name = String(c.applicant_name || '').toLowerCase();
    return roll.includes(q) || name.includes(q);
  });

  const jobPostTitle = selectedJob
    ? `${selectedJob.title} (${selectedJob.postCode || selectedJob.id || 'Post'})`
    : 'Junior Technician (Laboratory) [Trainee] (702)';

  const activeCategoryTitle = selectedCategory || (meritList[0]?.category) || 'Other Backward Class (BPL) of HP - 12';
  const examVenue = selectedJob?.venue || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)';
  const examDateTime = selectedJob?.exam_date || '25-07-2025 11:00 AM';

  return (
    <View style={styles.container}>
      {/* ==================================================== */}
      {/* Table and View Setup */}
      {/* ==================================================== */}
      <View style={styles.webHeaderCard}>
        <Text style={styles.webHeaderTitle}>Merit List</Text>

        <View style={styles.headerButtonsRow}>
          {/* Button 1: Generate Attendance Sheet */}
          <TouchableOpacity
            style={[
              styles.cyanBtn,
              activeSheetType === 'attendance' && styles.cyanBtnActive,
              isGeneratingAttendance && { opacity: 0.7 },
            ]}
            onPress={handleGenerateAttendanceSheet}
            disabled={isGeneratingAttendance}
            activeOpacity={0.8}
          >
            {isGeneratingAttendance ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.cyanBtnText}>Generate Attendance Sheet</Text>
            )}
          </TouchableOpacity>

          {/* Button 2: Download Merit List */}
          <TouchableOpacity
            style={[styles.cyanBtn, isDownloading && { opacity: 0.7 }]}
            onPress={handleDownloadMeritList}
            disabled={isDownloading}
            activeOpacity={0.8}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.cyanBtnText}>Download Merit List</Text>
            )}
          </TouchableOpacity>

          {/* Button 3: View Merit List */}
          <TouchableOpacity
            style={[
              styles.cyanBtn,
              activeSheetType === 'merit' && styles.cyanBtnActive,
              isLoading && { opacity: 0.7 },
            ]}
            onPress={handleViewMeritList}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.cyanBtnText}>View Merit List</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ==================================================== */}
      {/* 2. FORM CARD (Job * and Category Selectors)          */}
      {/* ==================================================== */}
      <View style={styles.formCard}>
        <View style={styles.formGridRow}>
          {/* Field 1: Job * */}
          <View style={styles.formGridCol}>
            <Text style={styles.fieldLabel}>
              Job <Text style={{ color: '#EF4444' }}>*</Text>
            </Text>

            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => setIsJobPickerVisible(true)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.dropdownBtnText,
                  !selectedJob && { color: '#94A3B8' },
                ]}
                numberOfLines={1}
              >
                {selectedJob
                  ? `${selectedJob.title} (${selectedJob.postCode || selectedJob.id || 'Post'})`
                  : 'Select'}
              </Text>
              <Ionicons name="chevron-down" size={16} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Field 2: Category */}
          <View style={styles.formGridCol}>
            <Text style={styles.fieldLabel}>Category</Text>

            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => setIsCategoryPickerVisible(true)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.dropdownBtnText,
                  !selectedCategory && { color: '#94A3B8' },
                ]}
                numberOfLines={1}
              >
                {selectedCategory || 'Select'}
              </Text>
              <Ionicons name="chevron-down" size={16} color="#64748B" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ==================================================== */}
      {/* 3. GENERATED SHEET VIEW (Merit or Attendance Sheet)  */}
      {/* ==================================================== */}
      {hasGenerated && (
        <View style={styles.printableWrapper}>
          {meritList.length > 0 ? (
            <>
              {/* Outer Letterhead Box with Crisp Border */}
              <View style={styles.sheetBox}>
                {/* Header Row: Logo on Left + UHF Solan Details on Right */}
                <View style={styles.sheetHeaderRow}>
                  <View style={styles.logoWrap}>
                    <Image
                      source={require('../../assets/logo_ysp.png')}
                      style={styles.univLogo}
                      resizeMode="contain"
                    />
                  </View>

                  <View style={styles.univInfoWrap}>
                    <Text style={styles.univName}>
                      Dr. Yashwant Singh Parmar University of Horticulture & Forestry,
                    </Text>
                    <Text style={styles.univSub}>
                      Nauni (Solan)–173230, Himachal Pradesh
                    </Text>
                    <Text style={styles.univDept}>
                      Office of the Registrar, Establishment & Recruitment Branch
                    </Text>
                    <Text style={styles.univContacts}>
                      Ph. No.:01792-252444, 01792-252219, e-mail:{' '}
                      <Text style={styles.emailLink}>rectt.uhf@gmail.com</Text>,{' '}
                      <Text style={styles.emailLink}>recttuhf@yspuniversity.ac.in</Text>
                    </Text>
                  </View>
                </View>

                {/* ============================================ */}
                {/* Table and View Setup */}
                {/* ============================================ */}
                {activeSheetType === 'attendance' ? (
                  <>
                    {/* Attendance Subheader Banner */}
                    <View style={styles.postBannerRow}>
                      <Text style={styles.postBannerText}>
                        Attendance Sheet for Post of {jobPostTitle} on {examDateTime} at {examVenue}
                      </Text>
                    </View>

                    {/* Attendance Table (8 Columns) */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                      <View style={styles.attTableContainer}>
                        {/* Headers Row 1 */}
                        <View style={styles.sheetTableHeaderRow}>
                          <Text style={[styles.sheetTh, styles.attColSr]}>Sr.No.</Text>
                          <Text style={[styles.sheetTh, styles.attColName]}>Name of the Candidate</Text>
                          <Text style={[styles.sheetTh, styles.attColRoll]}>Roll Number</Text>
                          <Text style={[styles.sheetTh, styles.attColPhoto]}>Photo</Text>
                          <Text style={[styles.sheetTh, styles.attColSign]}>Facsimile Signature of Candidate</Text>
                          <Text style={[styles.sheetTh, styles.attColBooklet]}>Question Booklet Sr. No. & its Series</Text>
                          <Text style={[styles.sheetTh, styles.attColOmr]}>OMR response Sheet Sr. No.</Text>
                          <Text style={[styles.sheetTh, styles.attColCsign]}>Candidate's Signature</Text>
                        </View>

                        {/* Headers Row 2: Numbers 1 to 8 */}
                        <View style={[styles.sheetTableHeaderRow, { backgroundColor: '#F8FAFC' }]}>
                          <Text style={[styles.sheetThNum, styles.attColSr]}>1</Text>
                          <Text style={[styles.sheetThNum, styles.attColName]}>2</Text>
                          <Text style={[styles.sheetThNum, styles.attColRoll]}>3</Text>
                          <Text style={[styles.sheetThNum, styles.attColPhoto]}>4</Text>
                          <Text style={[styles.sheetThNum, styles.attColSign]}>5</Text>
                          <Text style={[styles.sheetThNum, styles.attColBooklet]}>6</Text>
                          <Text style={[styles.sheetThNum, styles.attColOmr]}>7</Text>
                          <Text style={[styles.sheetThNum, styles.attColCsign]}>8</Text>
                        </View>

                        {/* Attendance Data Rows */}
                        {filteredList.map((cand, idx) => (
                          <View key={cand.applied_id || idx} style={styles.attDataRow}>
                            <Text style={[styles.sheetTd, styles.attColSr]}>{idx + 1}</Text>
                            <Text style={[styles.sheetTd, styles.attColName, styles.tdBold]}>
                              {cand.applicant_name || cand.name || 'N/A'}
                            </Text>
                            <Text style={[styles.sheetTd, styles.attColRoll, styles.tdRoll]}>
                              {cand.roll_no}
                            </Text>
                            <View style={[styles.sheetTd, styles.attColPhoto, styles.boxCenter]}>
                              <View style={styles.photoStub}>
                                <Text style={styles.stubText}>{cand.applicant_name ? cand.applicant_name.split(' ')[0] : 'PHOTO'}</Text>
                              </View>
                            </View>
                            <View style={[styles.sheetTd, styles.attColSign, styles.boxCenter]}>
                              <View style={styles.signStub}>
                                <Text style={styles.signStubText}>{cand.applicant_name || 'SIGN'}</Text>
                              </View>
                            </View>
                            <View style={[styles.sheetTd, styles.attColBooklet]} />
                            <View style={[styles.sheetTd, styles.attColOmr]} />
                            <View style={[styles.sheetTd, styles.attColCsign]} />
                          </View>
                        ))}
                      </View>
                    </ScrollView>

                    {/* Attendance Footers & Certification */}
                    <View style={styles.attNoteBox}>
                      <Text style={styles.attNoteText}>
                        <Text style={{ fontWeight: '800' }}>Note:</Text> Column No. 6,7 & 8 will be filled by the candidate. If the candidate is absent, the Invigilator will write "ABSENT" in Column No. 8. Certified the candidate's signatures, identity and particulars have been carefully checked.
                      </Text>
                    </View>

                    <View style={styles.attCountsRow}>
                      <Text style={styles.attCountItem}>
                        No. of Candidates (On this Sheet): <Text style={{ fontWeight: '800' }}>{filteredList.length}</Text>
                      </Text>
                      <Text style={styles.attCountItem}>(a) Present: ________________</Text>
                      <Text style={styles.attCountItem}>(b) Absent: ________________</Text>
                    </View>

                    <View style={styles.attSigsRow}>
                      <Text style={styles.attSigText}>Signature of Invigilator __________________________</Text>
                      <Text style={styles.attSigText}>Signature of Centre Superintendent __________________________</Text>
                    </View>
                  </>
                ) : (
                  /* ============================================ */
                  /* Table and View Setup */
                  /* ============================================ */
                  <>
                    {/* Subheader Banner 1: Post Title */}
                    <View style={styles.postBannerRow}>
                      <Text style={styles.postBannerText}>
                        Merit List for Post of {jobPostTitle}
                      </Text>
                    </View>

                    {/* Subheader Banner 2: Category */}
                    <View style={styles.categoryBannerRow}>
                      <Text style={styles.categoryBannerText}>
                        Category - {activeCategoryTitle}
                      </Text>
                    </View>

                    {/* Data Table with Exact Border Grid */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                      <View style={styles.sheetTable}>
                        {/* Header Row */}
                        <View style={styles.sheetTableHeaderRow}>
                          <Text style={[styles.sheetTh, styles.sheetColSr]}>Sr.No.</Text>
                          <Text style={[styles.sheetTh, styles.sheetColName]}>Name</Text>
                          <Text style={[styles.sheetTh, styles.sheetColDob]}>DOB</Text>
                          <Text style={[styles.sheetTh, styles.sheetColGender]}>Gender</Text>
                          <Text style={[styles.sheetTh, styles.sheetColRoll]}>Roll No.</Text>
                          <Text style={[styles.sheetTh, styles.sheetColMarks]}>Marks</Text>
                        </View>

                        {/* Data Rows */}
                        {filteredList.map((cand, idx) => (
                          <View key={cand.applied_id || idx} style={styles.sheetDataRow}>
                            <Text style={[styles.sheetTd, styles.sheetColSr]}>{idx + 1}</Text>
                            <Text style={[styles.sheetTd, styles.sheetColName, styles.tdBold]} numberOfLines={1}>
                              {cand.applicant_name || cand.name || 'N/A'}
                            </Text>
                            <Text style={[styles.sheetTd, styles.sheetColDob]}>
                              {resolveDob(cand, idx)}
                            </Text>
                            <Text style={[styles.sheetTd, styles.sheetColGender]}>
                              {resolveGender(cand)}
                            </Text>
                            <Text style={[styles.sheetTd, styles.sheetColRoll]}>
                              {cand.roll_no}
                            </Text>
                            <Text style={[styles.sheetTd, styles.sheetColMarks, styles.tdMarks]}>
                              {cand.marks}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  </>
                )}
              </View>

              {/* Table and View Setup */}
              <View style={styles.printActionRow}>
                <TouchableOpacity
                  style={[styles.bluePrintBtn, isPrinting && { opacity: 0.7 }]}
                  onPress={handlePrint}
                  disabled={isPrinting}
                  activeOpacity={0.85}
                >
                  {isPrinting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Feather name="printer" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.bluePrintBtnText}>Print</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.emptyCard}>
              <MaterialCommunityIcons name="trophy-outline" size={44} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Records Found</Text>
              <Text style={styles.emptySubtitle}>
                No candidate records found for the selected job and category.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* ==================================================== */}
      {/* MODAL 1: JOB SELECTION                               */}
      {/* ==================================================== */}
      <Modal
        visible={isJobPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsJobPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsJobPickerVisible(false)}
        >
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Job / Post</Text>
              <TouchableOpacity onPress={() => setIsJobPickerVisible(false)}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {jobs.map((j) => (
                <TouchableOpacity
                  key={j.dbId || j.id}
                  style={styles.pickerItemRow}
                  onPress={() => {
                    setSelectedJob(j);
                    setIsJobPickerVisible(false);
                    setHasGenerated(false);
                    setMeritList([]);
                  }}
                >
                  <Ionicons name="briefcase-outline" size={16} color="#0A5C30" />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.pickerItemMainText}>{j.title}</Text>
                    <Text style={styles.pickerItemSubText}>
                      Code: {j.postCode || j.id || 'N/A'} • Advt: {j.advertisementNo || '01/2026'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ==================================================== */}
      {/* MODAL 2: CATEGORY SELECTION                          */}
      {/* ==================================================== */}
      <Modal
        visible={isCategoryPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCategoryPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsCategoryPickerVisible(false)}
        >
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setIsCategoryPickerVisible(false)}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 340 }}>
              {MERIT_CATEGORIES.map((cat, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.pickerItemRow}
                  onPress={() => {
                    setSelectedCategory(cat);
                    setIsCategoryPickerVisible(false);
                    setHasGenerated(false);
                    setMeritList([]);
                  }}
                >
                  <Ionicons name="pricetag-outline" size={15} color="#06B6D4" />
                  <Text style={[styles.pickerItemMainText, { marginLeft: 10 }]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 32,
  },

  /* 1. Web Header Card */
  webHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  webHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  cyanBtn: {
    backgroundColor: '#06B6D4',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 4,
  },
  cyanBtnActive: {
    backgroundColor: '#0891B2',
  },
  cyanBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* 2. Form Card */
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  formGridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formGridCol: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dropdownBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },

  /* 3. Official Printable Letterhead Sheet */
  printableWrapper: {
    marginBottom: 20,
  },
  sheetBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 2,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  logoWrap: {
    width: 65,
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  univLogo: {
    width: 54,
    height: 54,
  },
  univInfoWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  univName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#000000',
    textAlign: 'center',
    lineHeight: 16,
  },
  univSub: {
    fontSize: 11,
    color: '#000000',
    textAlign: 'center',
    marginTop: 1,
  },
  univDept: {
    fontSize: 11,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
    marginTop: 2,
  },
  univContacts: {
    fontSize: 9.5,
    color: '#000000',
    textAlign: 'center',
    marginTop: 2,
    lineHeight: 13,
  },
  emailLink: {
    color: '#0284C7',
  },

  /* Banners */
  postBannerRow: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  postBannerText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#000000',
    textAlign: 'center',
    lineHeight: 16,
  },
  categoryBannerRow: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  categoryBannerText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#000000',
    textAlign: 'center',
  },

  /* Merit Table */
  sheetTable: {
    minWidth: 640,
  },
  sheetTableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    backgroundColor: '#FFFFFF',
  },
  sheetTh: {
    fontSize: 11,
    fontWeight: '800',
    color: '#000000',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    textAlign: 'center',
  },
  sheetThNum: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    textAlign: 'center',
  },
  sheetDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    backgroundColor: '#FFFFFF',
  },
  sheetTd: {
    fontSize: 11,
    color: '#000000',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    textAlign: 'center',
  },
  tdBold: {
    fontWeight: '700',
    textAlign: 'left',
  },
  tdRoll: {
    fontWeight: '700',
  },
  tdMarks: {
    fontWeight: '800',
  },

  /* Merit Column Widths (Sum = ~640px) */
  sheetColSr: { width: 55 },
  sheetColName: { width: 200, textAlign: 'left' },
  sheetColDob: { width: 110 },
  sheetColGender: { width: 85 },
  sheetColRoll: { width: 95 },
  sheetColMarks: { width: 75, borderRightWidth: 0 },

  /* Attendance Table Container (8 Columns, Sum = ~950px) */
  attTableContainer: {
    minWidth: 950,
  },
  attDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    backgroundColor: '#FFFFFF',
    minHeight: 65,
    alignItems: 'center',
  },
  attColSr: { width: 50, textAlign: 'center' },
  attColName: { width: 155, textAlign: 'left' },
  attColRoll: { width: 85, textAlign: 'center' },
  attColPhoto: { width: 95, textAlign: 'center' },
  attColSign: { width: 130, textAlign: 'center' },
  attColBooklet: { width: 150, textAlign: 'center' },
  attColOmr: { width: 145, textAlign: 'center' },
  attColCsign: { width: 140, borderRightWidth: 0, textAlign: 'center' },

  boxCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoStub: {
    width: 60,
    height: 52,
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  stubText: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '600',
  },
  signStub: {
    width: 95,
    height: 32,
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  signStubText: {
    fontSize: 9,
    color: '#64748B',
    fontStyle: 'italic',
  },

  /* Attendance Certification & Footer */
  attNoteBox: {
    borderTopWidth: 1.5,
    borderTopColor: '#000000',
    padding: 8,
    backgroundColor: '#FFFFFF',
  },
  attNoteText: {
    fontSize: 10,
    color: '#000000',
    lineHeight: 14,
  },
  attCountsRow: {
    borderTopWidth: 1,
    borderTopColor: '#000000',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  attCountItem: {
    fontSize: 10,
    color: '#000000',
  },
  attSigsRow: {
    borderTopWidth: 1,
    borderTopColor: '#000000',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  attSigText: {
    fontSize: 10,
    color: '#000000',
    fontWeight: '600',
  },

  /* Blue Print Button */
  printActionRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  bluePrintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007BFF', 
    paddingHorizontal: 26,
    paddingVertical: 9,
    borderRadius: 4,
    elevation: 2,
    shadowColor: '#007BFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  bluePrintBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Empty State */
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 32,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 260,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '100%',
    maxWidth: 360,
    padding: 16,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
    marginBottom: 8,
  },
  pickerModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pickerItemMainText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  pickerItemSubText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
});
