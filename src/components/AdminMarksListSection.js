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
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { colors } from '../theme/colors';
import { getMarksListApi, uploadMarksApi, LIVE_PORTAL_BASE } from '../services/api';

/**
 * AdminMarksListSection
 *
 */
export default function AdminMarksListSection({
  jobs = [],
  showAlert,
}) {
  const [selectedJob, setSelectedJob] = useState(null); // Defaults to null -> shows "Select"
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [marksList, setMarksList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  
  const [editName, setEditName] = useState('');
  const [editFatherName, setEditFatherName] = useState('');
  const [editRollNo, setEditRollNo] = useState('');
  const [editMarks, setEditMarks] = useState('');
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);

  /* ---------------------------------------------------- */
  /* 1. GENERATE MARKS LIST HANDLER                       */
  /* ---------------------------------------------------- */
  const handleGenerateMarksList = async () => {
    if (!selectedJob) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Job Required',
          message: 'Please select a Job from the dropdown before generating marks list.',
        });
      return;
    }

    setIsLoading(true);
    setHasGenerated(true);

    try {
      const jobId = selectedJob.dbId || selectedJob.id;
      const res = await getMarksListApi(jobId);

      if (res.success && Array.isArray(res.marksList) && res.marksList.length > 0) {
        setMarksList(res.marksList);
      } else {
        // Fallback or check if any global records exist
        const allRes = await getMarksListApi();
        if (allRes.success && Array.isArray(allRes.marksList) && allRes.marksList.length > 0) {
          setMarksList([]);
          showAlert &&
            showAlert({
              type: 'info',
              title: 'No Marks Found',
              message: `No evaluated marks found for "${selectedJob.title}". Total ${allRes.count} marks records exist across other posts.`,
            });
        } else {
          setMarksList([]);
          showAlert &&
            showAlert({
              type: 'info',
              title: 'No Marks Found',
              message: 'No candidate marks found in database for this job post.',
            });
        }
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Fetch Error',
          message: err.message || 'Could not fetch marks list from server.',
        });
    } finally {
      setIsLoading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 2. SELECT CANDIDATE FOR EDITING                      */
  /* ---------------------------------------------------- */
  const handleSelectCandidateToEdit = (candidate) => {
    setEditingCandidate(candidate);
    setEditName(candidate.applicant_name || '');
    setEditFatherName(candidate.father_name || '');
    setEditRollNo(String(candidate.roll_no || ''));
    setEditMarks(String(candidate.marks !== undefined && candidate.marks !== null ? candidate.marks : ''));
    setIsEditModalVisible(true);
  };

  const handleCancelEdit = () => {
    setEditingCandidate(null);
    setEditName('');
    setEditFatherName('');
    setEditRollNo('');
    setEditMarks('');
    setIsEditModalVisible(false);
  };

  /* ---------------------------------------------------- */
  /* 3. UPDATE MARKS HANDLER (Live POST to server)        */
  /* ---------------------------------------------------- */
  const handleUpdateMarks = async (overrideMarks) => {
    const marksToSubmit = overrideMarks !== undefined ? String(overrideMarks).trim() : editMarks.trim();

    if (!editRollNo.trim()) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Select Candidate',
          message: 'Please tap [Edit] on a candidate in the table below to select and update marks.',
        });
      return;
    }

    if (marksToSubmit === '' || isNaN(Number(marksToSubmit))) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Invalid Marks',
          message: 'Please enter valid numerical marks.',
        });
      return;
    }

    setIsUpdating(true);
    try {
      const candidateId = editingCandidate?.applied_id || editingCandidate?.id;
      const jobId = selectedJob?.dbId || selectedJob?.id || editingCandidate?.job_id || editingCandidate?.job_rel_id;

      const payload = {
        id: candidateId,
        applied_id: candidateId,
        job_id: jobId,
        roll_no: editRollNo.trim(),
        marks: marksToSubmit,
      };

      const res = await uploadMarksApi(payload);

      if (res.success || res.status) {
        // Update local marks list in real-time
        setMarksList((prev) =>
          prev.map((item) =>
            (candidateId && (item.applied_id === candidateId || item.id === candidateId)) ||
            String(item.roll_no).trim() === String(editRollNo.trim())
              ? { ...item, marks: marksToSubmit }
              : item
          )
        );

        showAlert &&
          showAlert({
            type: 'success',
            title: 'Marks Updated',
            message: `Marks updated successfully to ${marksToSubmit} for Roll No. ${editRollNo.trim()} (${editName || 'Candidate'}).`,
          });

        handleCancelEdit();
      } else {
        showAlert &&
          showAlert({
            type: 'error',
            title: 'Update Failed',
            message: res.message || res.error || 'Failed to update candidate marks.',
          });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Error',
          message: err.message || 'Could not connect to server to update marks.',
        });
    } finally {
      setIsUpdating(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 4. EXPORT MARKS SHEET AS PDF                         */
  /* ---------------------------------------------------- */
  const handleExportMarksSheet = async () => {
    if (marksList.length === 0) return;
    setIsExporting(true);

    try {
      const jobTitle = selectedJob ? selectedJob.title : 'Candidate Marks Sheet';
      const postCode = selectedJob ? (selectedJob.postCode || selectedJob.id || 'N/A') : 'N/A';
      const dateStr = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Official Marks Sheet - Dr. YSP UHF</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 24px; color: #0F172A; }
    .header { text-align: center; border-bottom: 2px solid #0A5C30; padding-bottom: 12px; margin-bottom: 16px; }
    .title { font-size: 18px; font-weight: bold; color: #0A5C30; margin-bottom: 4px; }
    .subtitle { font-size: 13px; color: #475569; }
    .meta-box { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 10px 14px; border-radius: 6px; margin-bottom: 16px; font-size: 12px; display: flex; justify-content: space-between; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; font-size: 12px; }
    th { background: #F1F5F9; color: #1E293B; font-weight: bold; }
    .col-center { text-align: center; }
    .col-marks { text-align: center; font-weight: bold; color: #0A5C30; background: #ECFDF5; width: 90px; }
    .footer { margin-top: 30px; display: flex; justify-content: space-between; font-size: 12px; color: #64748B; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">Dr. Yashwant Singh Parmar University of Horticulture & Forestry</div>
    <div class="subtitle">Nauni, Solan (Himachal Pradesh) • Recruitment Management System</div>
    <h3 style="margin: 8px 0 0 0; color: #0F172A;">OFFICIAL CANDIDATE MARKS SHEET</h3>
  </div>

  <div class="meta-box">
    <div><b>Post:</b> ${jobTitle} (Code: ${postCode})</div>
    <div><b>Total Evaluated:</b> ${marksList.length} | <b>Generated:</b> ${dateStr}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="col-center" style="width: 45px;">Sr.</th>
        <th style="width: 90px;">Roll No</th>
        <th>Candidate Name</th>
        <th>Father's Name</th>
        <th style="width: 140px;">Category</th>
        <th class="col-marks">Marks</th>
        <th>Venue</th>
      </tr>
    </thead>
    <tbody>
      ${marksList.map((c, i) => `
        <tr>
          <td class="col-center">${i + 1}</td>
          <td><b>${c.roll_no}</b></td>
          <td>${c.applicant_name || 'N/A'}</td>
          <td>${c.father_name || '-'}</td>
          <td>${c.category || 'General'}</td>
          <td class="col-marks">${c.marks}</td>
          <td>${c.venue || c.vname || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    <div>System Generated Evaluation Record</div>
    <div>Authorized Signatory • Dr. YSP UHF</div>
  </div>
</body>
</html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Export Marks List PDF',
          UTI: 'com.adobe.pdf',
        });
      } else {
        showAlert &&
          showAlert({
            type: 'success',
            title: 'PDF Generated',
            message: 'Marks sheet PDF successfully compiled.',
          });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Export Error',
          message: err.message || 'Could not export marks sheet.',
        });
    } finally {
      setIsExporting(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 5. FILTERED CANDIDATES                               */
  /* ---------------------------------------------------- */
  const filteredList = marksList.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const roll = String(c.roll_no || '').toLowerCase();
    const name = String(c.applicant_name || '').toLowerCase();
    const fname = String(c.father_name || '').toLowerCase();
    const cat = String(c.category || '').toLowerCase();
    return roll.includes(q) || name.includes(q) || fname.includes(q) || cat.includes(q);
  });

  return (
    <View style={styles.container}>
      {/* ==================================================== */}
      {/* Table and View Setup */}
      {/* ==================================================== */}
      {!hasGenerated ? (
        <>
          {/* Header Card */}
          <View style={styles.webHeaderCard}>
            <Text style={styles.webHeaderTitle}>Marks List</Text>

            <TouchableOpacity
              style={[styles.cyanBtn, isLoading && { opacity: 0.7 }]}
              onPress={handleGenerateMarksList}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={15}
                    color="#FFFFFF"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.cyanBtnText}>Generate Marks List</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>Job</Text>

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
        </>
      ) : (
        /* ==================================================== */
        /* Table and View Setup */
        /* ==================================================== */
        <>
          {/* Table and View Setup */}
          <View style={styles.updateMarksCard}>
            <View style={styles.updateMarksHeaderRow}>
              <View>
                <Text style={styles.webHeaderTitle}>Marks List</Text>
                <Text style={styles.updateMarksSubtitle}>
                  {selectedJob?.title || 'Selected Post'} • {marksList.length} Candidates
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {editingCandidate ? (
                  <TouchableOpacity
                    style={styles.cancelEditBtn}
                    onPress={handleCancelEdit}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="close" size={14} color="#64748B" />
                    <Text style={styles.cancelEditBtnText}>Cancel</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.cyanBtn,
                    (!editRollNo || isUpdating) && { opacity: 0.8 },
                  ]}
                  onPress={handleUpdateMarks}
                  disabled={isUpdating}
                  activeOpacity={0.8}
                >
                  {isUpdating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Feather name="check-circle" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.cyanBtnText}>Update Marks</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* 4 Input Fields in a Row / Grid */}
            <View style={styles.fourFieldsGrid}>
              <View style={styles.fieldCol}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  style={[styles.webInput, styles.webInputDisabled]}
                  value={editName}
                  placeholder=""
                  placeholderTextColor="#94A3B8"
                  editable={false}
                />
              </View>

              <View style={styles.fieldCol}>
                <Text style={styles.inputLabel}>Father Name</Text>
                <TextInput
                  style={[styles.webInput, styles.webInputDisabled]}
                  value={editFatherName}
                  placeholder=""
                  placeholderTextColor="#94A3B8"
                  editable={false}
                />
              </View>

              <View style={styles.fieldCol}>
                <Text style={styles.inputLabel}>Roll No.</Text>
                <TextInput
                  style={[styles.webInput, styles.webInputDisabled]}
                  value={editRollNo}
                  placeholder=""
                  placeholderTextColor="#94A3B8"
                  editable={false}
                />
              </View>

              <View style={styles.fieldCol}>
                <Text style={[styles.inputLabel, { color: '#008374', fontWeight: '800' }]}>Marks *</Text>
                <TextInput
                  style={[
                    styles.webInput,
                    editingCandidate && styles.webInputActiveEdit,
                  ]}
                  value={editMarks}
                  onChangeText={setEditMarks}
                  placeholder={editingCandidate ? "Enter marks" : ""}
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  editable={!!editingCandidate}
                />
              </View>
            </View>

            {editingCandidate ? (
              <View style={styles.editingInfoBanner}>
                <Ionicons name="information-circle" size={15} color="#0284C7" />
                <Text style={styles.editingInfoText}>
                  Editing marks for Roll No <Text style={{ fontWeight: '800' }}>{editRollNo}</Text> ({editName}). Enter new marks and tap <Text style={{ fontWeight: '800' }}>Update Marks</Text>.
                </Text>
              </View>
            ) : null}
          </View>

          {/* Search, Action Toolbar & Job Switch */}
          <View style={styles.toolbarCard}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={15} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search candidate name, roll no or father..."
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.toolbarBtnsRow}>
              <TouchableOpacity
                style={styles.changeJobBtn}
                onPress={() => {
                  setHasGenerated(false);
                  handleCancelEdit();
                }}
                activeOpacity={0.8}
              >
                <Feather name="refresh-cw" size={12} color="#475569" style={{ marginRight: 4 }} />
                <Text style={styles.changeJobBtnText}>Change Job</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.exportBtn, isExporting && { opacity: 0.7 }]}
                onPress={handleExportMarksSheet}
                disabled={isExporting}
                activeOpacity={0.8}
              >
                {isExporting ? (
                  <ActivityIndicator size="small" color="#0A5C30" />
                ) : (
                  <>
                    <Feather name="download" size={12} color="#0A5C30" style={{ marginRight: 4 }} />
                    <Text style={styles.exportBtnText}>Export PDF</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* ==================================================== */}
          
          {/* ==================================================== */}
          <View style={styles.tableOuterCard}>
            {filteredList.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View style={styles.tableContainer}>
                  {/* Table Header Row */}
                  <View style={styles.tableHeaderRow}>
                    <Text style={[styles.tableHeaderCell, styles.colSr]}>#</Text>
                    <Text style={[styles.tableHeaderCell, styles.colName]}>Name</Text>
                    <Text style={[styles.tableHeaderCell, styles.colFather]}>{"Father's Name"}</Text>
                    <Text style={[styles.tableHeaderCell, styles.colRoll]}>Roll No.</Text>
                    <Text style={[styles.tableHeaderCell, styles.colMarks]}>Marks</Text>
                    <Text style={[styles.tableHeaderCell, styles.colVenue]}>Venue</Text>
                    <Text style={[styles.tableHeaderCell, styles.colAction]}>Action</Text>
                  </View>

                  {/* Table Body Rows */}
                  {filteredList.map((candidate, idx) => {
                    const isBeingEdited = editingCandidate && String(editingCandidate.roll_no) === String(candidate.roll_no);
                    const defaultVenue = candidate.venue || candidate.vname || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)';

                    return (
                      <View
                        key={candidate.applied_id || idx}
                        style={[
                          styles.tableDataRow,
                          idx % 2 === 1 && styles.tableDataRowAlt,
                          isBeingEdited && styles.tableDataRowActive,
                        ]}
                      >
                        <Text style={[styles.tableDataCell, styles.colSr]}>{idx + 1}</Text>
                        <Text style={[styles.tableDataCell, styles.colName, styles.cellBold]} numberOfLines={2}>
                          {candidate.applicant_name || 'N/A'}
                        </Text>
                        <Text style={[styles.tableDataCell, styles.colFather]} numberOfLines={2}>
                          {candidate.father_name || '-'}
                        </Text>
                        <Text style={[styles.tableDataCell, styles.colRoll, styles.cellRollNo]}>
                          {candidate.roll_no}
                        </Text>
                        <Text style={[styles.tableDataCell, styles.colMarks, styles.cellMarks]}>
                          {candidate.marks !== undefined && candidate.marks !== null ? candidate.marks : '-'}
                        </Text>
                        <Text style={[styles.tableDataCell, styles.colVenue]} numberOfLines={3}>
                          {defaultVenue}
                        </Text>
                        <View style={[styles.tableDataCell, styles.colAction]}>
                          <TouchableOpacity
                            style={[
                              styles.editRowBtn,
                              isBeingEdited && styles.editRowBtnActive,
                            ]}
                            onPress={() => handleSelectCandidateToEdit(candidate)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.editRowBtnText}>Edit</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            ) : (
              <View style={styles.emptyCard}>
                <MaterialCommunityIcons name="clipboard-text-outline" size={44} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Candidates Found</Text>
                <Text style={styles.emptySubtitle}>
                  {searchQuery
                    ? `No candidates match "${searchQuery}".`
                    : 'Marks have not been uploaded or evaluated for this job post yet.'}
                </Text>
              </View>
            )}
          </View>
        </>
      )}

      {/* ==================================================== */}
      {/* JOB SELECTION MODAL                                  */}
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
                    setMarksList([]);
                    handleCancelEdit();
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
      {/* QUICK UPDATE MARKS MODAL                            */}
      {/* ==================================================== */}
      <Modal
        visible={isEditModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelEdit}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleCancelEdit}
        >
          <TouchableOpacity
            style={styles.editMarksModalCard}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <View style={styles.editMarksModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.editModalIconWrap}>
                  <Feather name="edit-3" size={16} color="#008374" />
                </View>
                <View>
                  <Text style={styles.editModalTitle}>Update Candidate Marks</Text>
                  <Text style={styles.editModalSubtitle} numberOfLines={1}>
                    {editName || 'Candidate'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={handleCancelEdit} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Candidate Info Grid */}
            <View style={styles.editModalInfoGrid}>
              <View style={styles.editModalInfoItem}>
                <Text style={styles.editModalInfoLabel}>FATHER NAME</Text>
                <Text style={styles.editModalInfoValue} numberOfLines={1}>
                  {editFatherName || '-'}
                </Text>
              </View>
              <View style={styles.editModalInfoItem}>
                <Text style={styles.editModalInfoLabel}>ROLL NUMBER</Text>
                <View style={styles.rollBadge}>
                  <Text style={styles.rollBadgeText}>{editRollNo}</Text>
                </View>
              </View>
            </View>

            {/* Marks Input Section */}
            <View style={styles.editModalInputBox}>
              <Text style={styles.editModalInputLabel}>Enter Written Marks *</Text>
              <View style={styles.marksInputWrapper}>
                <TextInput
                  style={styles.marksModalInput}
                  value={editMarks}
                  onChangeText={setEditMarks}
                  placeholder="e.g. 65.5"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  autoFocus
                />
                <Text style={styles.marksInputSuffix}>Marks</Text>
              </View>
              <Text style={styles.marksInputHelpText}>
                Accepts decimals or whole numbers (e.g. 52 or 67.5).
              </Text>
            </View>

            {/* Actions */}
            <View style={styles.editModalActionRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={handleCancelEdit}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSaveBtn, isUpdating && { opacity: 0.7 }]}
                onPress={() => handleUpdateMarks(editMarks)}
                disabled={isUpdating}
                activeOpacity={0.8}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="check" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.modalSaveBtnText}>Save Marks</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 28,
  },

  /* Table and View Setup */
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
    gap: 10,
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
  cyanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06B6D4', // Cyan matching web portal
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 4,
  },
  cyanBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* 2. Form Card (Job Dropdown) */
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

  /* Table and View Setup */
  updateMarksCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  updateMarksHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 14,
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 10,
  },
  updateMarksSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  cancelEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 4,
  },
  cancelEditBtnText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
    marginLeft: 3,
  },

  /* 4 Grid Inputs */
  fourFieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  fieldCol: {
    width: '50%',
    paddingHorizontal: 5,
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  webInput: {
    height: 38,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 4,
    paddingHorizontal: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  webInputDisabled: {
    backgroundColor: '#F1F5F9',
    color: '#334155',
  },
  webInputActiveEdit: {
    backgroundColor: '#FFFFFF',
    borderColor: '#06B6D4',
    borderWidth: 1.5,
    color: '#0F172A',
    fontWeight: '800',
  },
  editingInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 6,
    padding: 8,
    marginTop: 4,
    gap: 6,
  },
  editingInfoText: {
    fontSize: 11,
    color: '#0369A1',
    flex: 1,
    lineHeight: 16,
  },

  /* Toolbar */
  toolbarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    flexDirection: 'column',
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
  },
  toolbarBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeJobBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 4,
  },
  changeJobBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  exportBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0A5C30',
  },

  /* Table Outer Card */
  tableOuterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  tableContainer: {
    minWidth: 840,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
    paddingHorizontal: 6,
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
  },
  tableDataRowAlt: {
    backgroundColor: '#FAFAFA',
  },
  tableDataRowActive: {
    backgroundColor: '#ECFEFF',
    borderLeftWidth: 3,
    borderLeftColor: '#06B6D4',
  },
  tableDataCell: {
    fontSize: 12,
    color: '#334155',
    paddingHorizontal: 6,
  },
  cellBold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  cellRollNo: {
    fontWeight: '700',
    color: '#1E293B',
  },
  cellMarks: {
    fontWeight: '800',
    color: '#0A5C30',
    fontSize: 13,
  },

  /* Column Widths (Sum = ~840px) */
  colSr: { width: 45, textAlign: 'center' },
  colName: { width: 175 },
  colFather: { width: 155 },
  colRoll: { width: 85 },
  colMarks: { width: 75, textAlign: 'center' },
  colVenue: { width: 220 },
  colAction: { width: 85, alignItems: 'center', justifyContent: 'center' },

  editRowBtn: {
    backgroundColor: '#06B6D4', 
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editRowBtnActive: {
    backgroundColor: '#0891B2',
  },
  editRowBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Empty State */
  emptyCard: {
    padding: 32,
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

  /* Quick Update Marks Modal Styles */
  editMarksModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 380,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  editMarksModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 14,
    marginBottom: 14,
  },
  editModalIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E6FFFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  editModalSubtitle: {
    fontSize: 12,
    color: '#008374',
    fontWeight: '600',
    marginTop: 1,
  },
  editModalInfoGrid: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'space-between',
  },
  editModalInfoItem: {
    flex: 1,
  },
  editModalInfoLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  editModalInfoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  rollBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  rollBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  editModalInputBox: {
    marginBottom: 20,
  },
  editModalInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  marksInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#008374',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
  },
  marksModalInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    paddingVertical: 10,
  },
  marksInputSuffix: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  marksInputHelpText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 6,
  },
  editModalActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  modalSaveBtn: {
    flex: 1.5,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#008374',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
