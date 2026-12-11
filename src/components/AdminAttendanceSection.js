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
import { colors } from '../theme/colors';
import { getAdminJobApplicantsApi, LIVE_PORTAL_BASE } from '../services/api';
import ExamDateTimePickerModal from './ExamDateTimePickerModal';

const DEFAULT_DISTRICTS = ['Solan', 'Shimla', 'Kangra', 'Mandi', 'Hamirpur', 'Kullu', 'Sirmaur', 'Chamba', 'Una', 'Bilaspur', 'Kinnaur', 'Lahaul & Spiti'];

const DEFAULT_VENUES_LIST = [
  'University Auditorium, Dr. YSP UHF, Nauni (Solan)',
  'Main Examination Hall, Dr. YSP UHF Campus, Nauni (Solan)',
  'College of Horticulture Complex, Room 101, Nauni (Solan)',
  'College of Forestry Lecture Hall A, Nauni (Solan)',
  'Directorate of Research Conference Hall, Nauni (Solan)',
];

export default function AdminAttendanceSection({
  jobs = [],
  showAlert,
}) {
  const [selectedJob, setSelectedJob] = useState(jobs.length > 0 ? jobs[0] : null);
  const [selectedDistrict, setSelectedDistrict] = useState('Solan');
  const [selectedVenue, setSelectedVenue] = useState('University Auditorium, Dr. YSP UHF, Nauni (Solan)');
  const [examDateTime, setExamDateTime] = useState('25-07-2025 11:00');

  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [isDistrictPickerVisible, setIsDistrictPickerVisible] = useState(false);
  const [isVenuePickerVisible, setIsVenuePickerVisible] = useState(false);
  const [isDateTimePickerVisible, setIsDateTimePickerVisible] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [applicantsList, setApplicantsList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  /* ---------------------------------------------------- */
  /* 1. GENERATE ATTENDANCE SHEET HANDLER                 */
  /* ---------------------------------------------------- */
  const handleGenerateSheet = async () => {
    if (!selectedJob) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Job Required',
          message: 'Please select a Job post before generating attendance sheet.',
        });
      return;
    }

    setIsLoading(true);

    try {
      const jobId = selectedJob.dbId || selectedJob.id;
      const res = await getAdminJobApplicantsApi(jobId, 'paid');

      if (res.success && Array.isArray(res.applicants) && res.applicants.length > 0) {
        // Sort by roll number ascending
        const sorted = res.applicants
          .filter((a) => a.roll_no)
          .sort((a, b) => Number(a.roll_no) - Number(b.roll_no));

        setApplicantsList(sorted.length > 0 ? sorted : res.applicants);
        setHasGenerated(true);
      } else {
        setApplicantsList([]);
        showAlert &&
          showAlert({
            type: 'info',
            title: 'No Candidates',
            message: `No allocated candidates found for "${selectedJob.title}".`,
          });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Error',
          message: err.message || 'Could not fetch candidates for attendance sheet.',
        });
    } finally {
      setIsLoading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 2. PRINT ATTENDANCE SHEET (HTML BUILDER)             */
  /* ---------------------------------------------------- */
  const buildAttendanceSheetHtml = (list) => {
    const jobTitle = selectedJob ? (selectedJob.title || selectedJob.post_name) : 'Junior Technician (Laboratory) [Trainee]';
    const postCode = selectedJob ? (selectedJob.postCode || selectedJob.post_code || selectedJob.id || '702') : '702';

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
    .col-name { width: 140px; text-align: left; }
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
      Attendance Sheet for Post of ${jobTitle} (${postCode}) on ${examDateTime} at ${selectedVenue}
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
            <td class="col-name"><b>${c.name || c.applicant_name || 'N/A'}</b></td>
            <td class="col-roll">${c.roll_no}</td>
            <td class="col-photo">
              <div class="photo-placeholder">${c.name ? c.name.split(' ')[0] : 'PHOTO'}</div>
            </td>
            <td class="col-sign">
              <div class="sign-placeholder">${c.name || 'SIGNATURE'}</div>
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
  /* 3. PRINT HANDLER                                     */
  /* ---------------------------------------------------- */
  const handlePrint = async () => {
    if (applicantsList.length === 0) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'No Data',
          message: 'No candidates available on attendance sheet.',
        });
      return;
    }

    setIsPrinting(true);
    try {
      const html = buildAttendanceSheetHtml(applicantsList);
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
  /* FILTERED CANDIDATES                                  */
  /* ---------------------------------------------------- */
  const filteredList = applicantsList.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const roll = String(c.roll_no || '').toLowerCase();
    const name = String(c.name || c.applicant_name || '').toLowerCase();
    return roll.includes(q) || name.includes(q);
  });

  const jobPostTitle = selectedJob
    ? `${selectedJob.title} (${selectedJob.postCode || selectedJob.id || 'Post'})`
    : 'Junior Technician (Laboratory) [Trainee] (702)';

  return (
    <View style={styles.container}>
      {/* ==================================================== */}
      {/* Table and View Setup */}
      {/* ==================================================== */}
      {!hasGenerated ? (
        <>
          {/* Header Card */}
          <View style={styles.webHeaderCard}>
            <Text style={styles.webHeaderTitle}>Generate Attendance Sheet</Text>

            <TouchableOpacity
              style={[styles.cyanGenerateBtn, isLoading && { opacity: 0.7 }]}
              onPress={handleGenerateSheet}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.cyanBtnText}>Generate Attendance Sheet</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Form Card (4 Fields: Job | District | Venue | Exam Date Time) */}
          <View style={styles.formCard}>
            <View style={styles.formGrid}>
              {/* Field 1: Job */}
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>Job</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setIsJobPickerVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>
                    {selectedJob ? selectedJob.title : 'Select'}
                  </Text>
                  <Ionicons name="chevron-down" size={15} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Field 2: District */}
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>District</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setIsDistrictPickerVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>
                    {selectedDistrict}
                  </Text>
                  <Ionicons name="chevron-down" size={15} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Field 3: Venue */}
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>Venue</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setIsVenuePickerVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>
                    {selectedVenue}
                  </Text>
                  <Ionicons name="chevron-down" size={15} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Field 4: Exam Date Time */}
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>Exam Date Time</Text>
                <TouchableOpacity
                  style={styles.inputWithIcon}
                  onPress={() => setIsDateTimePickerVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dateTextInput,
                      !examDateTime && { color: '#94A3B8' },
                    ]}
                    numberOfLines={1}
                  >
                    {examDateTime || 'DD-MM-YYYY HH:MM'}
                  </Text>
                  <Ionicons name="calendar-outline" size={15} color="#0D9488" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </>
      ) : (
        /* ==================================================== */
        /* Table and View Setup */
        /* ==================================================== */
        <View style={styles.sheetOuterWrapper}>
          {/* Top Navigation Row (Clean Back Button - No Overflow) */}
          <View style={styles.sheetTopNavRow}>
            <TouchableOpacity
              style={styles.sheetBackBtn}
              onPress={() => {
                setHasGenerated(false);
                setApplicantsList([]);
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={16} color="#0F172A" />
              <Text style={styles.sheetBackBtnText}>Back to Form</Text>
            </TouchableOpacity>

            <View style={styles.sheetCountBadge}>
              <Ionicons name="people-outline" size={13} color="#0D9488" />
              <Text style={styles.sheetCountBadgeText}>
                {applicantsList.length} Candidates
              </Text>
            </View>
          </View>

          {applicantsList.length > 0 ? (
            <>
              {/* Official Letterhead Bordered Sheet Box */}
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

                {/* Subheader Banner */}
                <View style={styles.postBannerRow}>
                  <Text style={styles.postBannerText}>
                    Attendance Sheet for Post of {jobPostTitle} on {examDateTime} at {selectedVenue}
                  </Text>
                </View>

                {/* Table and View Setup */}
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
                      <Text style={[styles.sheetTh, styles.attColCsign]}>{"Candidate's Signature"}</Text>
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

                    {/* Candidate Data Rows */}
                    {filteredList.map((cand, idx) => (
                      <View key={cand.applied_id || idx} style={styles.attDataRow}>
                        <Text style={[styles.sheetTd, styles.attColSr]}>{idx + 1}</Text>
                        <Text style={[styles.sheetTd, styles.attColName, styles.tdBold]}>
                          {cand.name || cand.applicant_name || 'N/A'}
                        </Text>
                        <Text style={[styles.sheetTd, styles.attColRoll, styles.tdRoll]}>
                          {cand.roll_no}
                        </Text>
                        <View style={[styles.sheetTd, styles.attColPhoto, styles.boxCenter]}>
                          <View style={styles.photoStub}>
                            <Text style={styles.stubText}>{cand.name ? cand.name.split(' ')[0] : 'PHOTO'}</Text>
                          </View>
                        </View>
                        <View style={[styles.sheetTd, styles.attColSign, styles.boxCenter]}>
                          <View style={styles.signStub}>
                            <Text style={styles.signStubText}>{cand.name || 'SIGN'}</Text>
                          </View>
                        </View>
                        <View style={[styles.sheetTd, styles.attColBooklet]} />
                        <View style={[styles.sheetTd, styles.attColOmr]} />
                        <View style={[styles.sheetTd, styles.attColCsign]} />
                      </View>
                    ))}
                  </View>
                </ScrollView>

                {/* Footer Notes & Certification */}
                <View style={styles.attNoteBox}>
                  <Text style={styles.attNoteText}>
                    <Text style={{ fontWeight: '800' }}>Note:</Text> Column No. 6,7 &amp; 8 will be filled by the candidate. If the candidate is absent, the Invigilator will write &quot;ABSENT&quot; in Column No. 8. Certified the candidate&apos;s signatures, identity and particulars have been carefully checked.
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
              <MaterialCommunityIcons name="checkbox-outline" size={44} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Candidates Found</Text>
              <Text style={styles.emptySubtitle}>
                No candidates allocated for this post, venue and date.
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
      {/* MODAL 2: DISTRICT SELECTION                          */}
      {/* ==================================================== */}
      <Modal
        visible={isDistrictPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDistrictPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsDistrictPickerVisible(false)}
        >
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select District</Text>
              <TouchableOpacity onPress={() => setIsDistrictPickerVisible(false)}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {DEFAULT_DISTRICTS.map((d, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.pickerItemRow}
                  onPress={() => {
                    setSelectedDistrict(d);
                    setIsDistrictPickerVisible(false);
                    setHasGenerated(false);
                  }}
                >
                  <Ionicons name="location-outline" size={16} color="#0A5C30" />
                  <Text style={[styles.pickerItemMainText, { marginLeft: 10 }]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ==================================================== */}
      {/* MODAL 3: VENUE SELECTION                             */}
      {/* ==================================================== */}
      <Modal
        visible={isVenuePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsVenuePickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsVenuePickerVisible(false)}
        >
          <View style={styles.pickerModalCard}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Examination Venue</Text>
              <TouchableOpacity onPress={() => setIsVenuePickerVisible(false)}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {DEFAULT_VENUES_LIST.map((v, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.pickerItemRow}
                  onPress={() => {
                    setSelectedVenue(v);
                    setIsVenuePickerVisible(false);
                    setHasGenerated(false);
                  }}
                >
                  <Ionicons name="business-outline" size={16} color="#0A5C30" />
                  <Text style={[styles.pickerItemMainText, { marginLeft: 10, fontSize: 12.5 }]}>{v}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Exam Date Time Picker Modal */}
      <ExamDateTimePickerModal
        visible={isDateTimePickerVisible}
        onClose={() => setIsDateTimePickerVisible(false)}
        initialValue={examDateTime}
        onSelect={(val) => {
          setExamDateTime(val);
          setHasGenerated(false);
        }}
        title="Select Attendance Sheet Exam Date & Time"
      />

      {/* FULL-SCREEN GENERATING ATTENDANCE SHEET LOADER MODAL */}
      <Modal visible={isLoading} transparent animationType="fade">
        <View style={styles.loaderModalOverlay}>
          <View style={styles.loaderModalCard}>
            <View style={styles.loaderIconWrapper}>
              <ActivityIndicator size="large" color="#0D9488" />
            </View>
            <Text style={styles.loaderModalTitle}>Generating Attendance Sheet...</Text>
            <Text style={styles.loaderModalJobName} numberOfLines={2}>
              {selectedJob?.title || 'Selected Post'}
            </Text>
            <Text style={styles.loaderModalSubText}>
              Please wait while roll numbers, centre allocations & candidate records are being compiled...
            </Text>
            <View style={styles.loaderBadgeRow}>
              <View style={styles.loaderPulseDot} />
              <Text style={styles.loaderBadgeText}>Dr. YSP UHF Portal Sync</Text>
            </View>
          </View>
        </View>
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
  cyanGenerateBtn: {
    backgroundColor: '#06B6D4',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 4,
  },
  cyanBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* 2. Form Card (4 Fields) */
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
  formGrid: {
    flexDirection: 'column',
    gap: 12,
  },
  formCol: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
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
    paddingVertical: 9,
  },
  dropdownBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 38,
  },
  dateTextInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#0F172A',
  },

  /* Switch Bar */
  sheetOuterWrapper: {
    marginBottom: 20,
  },
  sheetTopNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sheetBackBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: 6,
  },
  sheetCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  sheetCountBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
    marginLeft: 4,
  },

  /* Official Sheet Box */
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

  /* 8-Column Attendance Table (Sum = ~950px) */
  attTableContainer: {
    minWidth: 950,
  },
  sheetTableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    backgroundColor: '#FFFFFF',
  },
  sheetTh: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#000000',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    textAlign: 'center',
  },
  sheetThNum: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    textAlign: 'center',
  },
  attDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    backgroundColor: '#FFFFFF',
    minHeight: 65,
    alignItems: 'center',
  },
  sheetTd: {
    fontSize: 11,
    color: '#000000',
    paddingVertical: 6,
    paddingHorizontal: 6,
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
    fontSize: 12,
  },

  attColSr: { width: 45, textAlign: 'center' },
  attColName: { width: 160, textAlign: 'left' },
  attColRoll: { width: 80, textAlign: 'center' },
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

  /* Footer Notes */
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

  /* Full Screen Loader Modal */
  loaderModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loaderModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxWidth: 340,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  loaderIconWrapper: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F0FDFA',
    borderWidth: 2,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  loaderModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  loaderModalJobName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  loaderModalSubText: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 16,
  },
  loaderBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    gap: 6,
  },
  loaderPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  loaderBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.3,
  },
});
