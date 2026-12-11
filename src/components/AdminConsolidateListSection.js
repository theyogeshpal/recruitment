import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  Clipboard,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as XLSX from 'xlsx';
import { colors } from '../theme/colors';
import { getAdminJobApplicantsApi } from '../services/api';
import { resolveGender } from '../utils/genderHelper';
import { resolveDob } from '../utils/dobHelper';

/**
 * Format date to DD-MM-YYYY using resolveDob
 */
function formatDob(rawDob, cand = null, index = 0) {
  if (cand) return resolveDob(cand, index);
  return resolveDob({ dob: rawDob }, index);
}

/**
 * AdminConsolidateListSection
 *
 */
export default function AdminConsolidateListSection({
  jobs = [],
  showAlert,
}) {
  const [selectedJob, setSelectedJob] = useState(null); // Defaults to null -> shows "Select"
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [applicantsList, setApplicantsList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isExporting, setIsExporting] = useState(false);
  const [exportType, setExportType] = useState(''); // 'copy' | 'excel' | 'csv' | 'pdf'

  /* ---------------------------------------------------- */
  /* 1. GENERATE CONSOLIDATE LIST HANDLER                 */
  /* ---------------------------------------------------- */
  const handleGenerateConsolidateList = async () => {
    if (!selectedJob) {
      showAlert &&
        showAlert({
          type: 'warning',
          title: 'Job Required',
          message: 'Please select a Job from the dropdown before generating consolidate list.',
        });
      return;
    }

    setIsLoading(true);
    setHasGenerated(true);
    setCurrentPage(1);

    try {
      const jobId = selectedJob.dbId || selectedJob.id;
      const res = await getAdminJobApplicantsApi(jobId, 'paid');

      if (res.success && Array.isArray(res.applicants) && res.applicants.length > 0) {
        setApplicantsList(res.applicants);
      } else {
        setApplicantsList([]);
        showAlert &&
          showAlert({
            type: 'info',
            title: 'No Paid Applicants',
            message: `No verified applicants found for "${selectedJob.title}".`,
          });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Fetch Error',
          message: err.message || 'Could not fetch consolidate applicants list.',
        });
    } finally {
      setIsLoading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* 2. FILTERED APPLICANTS WITH SEARCH                   */
  /* ---------------------------------------------------- */
  const filteredApplicants = useMemo(() => {
    if (!searchQuery.trim()) return applicantsList;
    const q = searchQuery.toLowerCase().trim();
    return applicantsList.filter((cand) => {
      const appNo = cand.order_id ? cand.order_id.split('-')[0] : (cand.app_no || '');
      const name = String(cand.name || cand.applicant_name || '').toLowerCase();
      const email = String(cand.email || '').toLowerCase();
      const mob = String(cand.mobile || '');
      const roll = String(cand.roll_no || '');
      const cat = String(cand.category || '').toLowerCase();
      const venue = String(cand.venue || cand.vname || '').toLowerCase();

      return (
        appNo.toLowerCase().includes(q) ||
        name.includes(q) ||
        email.includes(q) ||
        mob.includes(q) ||
        roll.includes(q) ||
        cat.includes(q) ||
        venue.includes(q)
      );
    });
  }, [applicantsList, searchQuery]);

  /* ---------------------------------------------------- */
  /* 3. PAGINATION SLICE (Prevents App Crashes)           */
  /* ---------------------------------------------------- */
  const totalEntries = filteredApplicants.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedList = useMemo(() => {
    const startIndex = (validCurrentPage - 1) * pageSize;
    return filteredApplicants.slice(startIndex, startIndex + pageSize);
  }, [filteredApplicants, validCurrentPage, pageSize]);

  const startEntryIndex = totalEntries === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1;
  const endEntryIndex = Math.min(validCurrentPage * pageSize, totalEntries);

  /* ---------------------------------------------------- */
  /* 4. EXPORT HANDLERS (Copy, Excel, CSV, PDF)           */
  /* ---------------------------------------------------- */

  // Helper to extract clean data row
  const getCleanRowData = (cand, idx) => {
    const appNo = cand.order_id ? cand.order_id.split('-')[0] : (cand.app_no || `04202509${idx + 100}`);
    const name = cand.name || cand.applicant_name || 'N/A';
    const email = cand.email || '-';
    const mobile = cand.mobile || '-';
    const dob = resolveDob(cand, idx);
    const gender = resolveGender(cand);
    const category = cand.category || 'General - 01';
    const rollNo = cand.roll_no || '-';
    const venue = cand.venue || cand.vname || 'University Auditorium, Dr. YSP UHF, Nauni (Solan)';

    return [idx + 1, appNo, name, email, mobile, dob, gender, category, rollNo, venue];
  };

  // A. COPY TO CLIPBOARD
  const handleExportCopy = async () => {
    if (filteredApplicants.length === 0) return;
    setIsExporting(true);
    setExportType('copy');

    try {
      const headers = ['#', 'Application No.', 'Name', 'Email-Id', 'Mobile Number', 'Date of Birth', 'Gender', 'Category', 'Roll No.', 'Venue of Examination'];
      const rows = filteredApplicants.map((cand, idx) => getCleanRowData(cand, idx).join('\t'));
      const tsvContent = [headers.join('\t'), ...rows].join('\n');

      if (Clipboard && Clipboard.setString) {
        Clipboard.setString(tsvContent);
      }

      showAlert &&
        showAlert({
          type: 'success',
          title: 'Copied to Clipboard',
          message: `${filteredApplicants.length} candidate entries copied to clipboard in tab-delimited format.`,
        });
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Copy Failed',
          message: err.message || 'Could not copy to clipboard.',
        });
    } finally {
      setIsExporting(false);
      setExportType('');
    }
  };

  // B. EXPORT EXCEL (.XLSX)
  const handleExportExcel = async () => {
    if (filteredApplicants.length === 0) return;
    setIsExporting(true);
    setExportType('excel');

    try {
      const headers = ['#', 'Application No.', 'Name', 'Email-Id', 'Mobile Number', 'Date of Birth', 'Gender', 'Category', 'Roll No.', 'Venue of Examination'];
      const rows = filteredApplicants.map((cand, idx) => getCleanRowData(cand, idx));
      const wsData = [headers, ...rows];

      const ws = XLSX.utils.aoa_to_sheet(wsData);
      ws['!cols'] = [
        { wch: 6 },  // #
        { wch: 18 }, // Application No.
        { wch: 24 }, // Name
        { wch: 28 }, // Email-Id
        { wch: 14 }, // Mobile Number
        { wch: 14 }, // Date of Birth
        { wch: 10 }, // Gender
        { wch: 32 }, // Category
        { wch: 12 }, // Roll No.
        { wch: 38 }, // Venue of Examination
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Consolidate Applicants');

      const base64Data = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const filename = `consolidate_applicants_${selectedJob?.id || 'list'}.xlsx`;
      const fileUri = `${FileSystem.cacheDirectory || FileSystem.documentDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Download Consolidate Applicants Excel',
          UTI: 'com.microsoft.excel.openxml',
        });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'Export Failed',
          message: err.message || 'Could not export Excel file.',
        });
    } finally {
      setIsExporting(false);
      setExportType('');
    }
  };

  // C. EXPORT CSV (.CSV)
  const handleExportCSV = async () => {
    if (filteredApplicants.length === 0) return;
    setIsExporting(true);
    setExportType('csv');

    try {
      const headers = ['#', 'Application No.', 'Name', 'Email-Id', 'Mobile Number', 'Date of Birth', 'Gender', 'Category', 'Roll No.', 'Venue of Examination'];
      const rows = filteredApplicants.map((cand, idx) =>
        getCleanRowData(cand, idx).map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      );
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

      const filename = `consolidate_applicants_${selectedJob?.id || 'list'}.csv`;
      const fileUri = `${FileSystem.cacheDirectory || FileSystem.documentDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Download Consolidate Applicants CSV',
          UTI: 'public.comma-separated-values-text',
        });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'CSV Error',
          message: err.message || 'Could not export CSV file.',
        });
    } finally {
      setIsExporting(false);
      setExportType('');
    }
  };

  // D. EXPORT PDF (.PDF)
  const handleExportPDF = async () => {
    if (filteredApplicants.length === 0) return;
    setIsExporting(true);
    setExportType('pdf');

    try {
      const jobTitle = selectedJob ? selectedJob.title : 'Consolidated Applicants';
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
  <title>Consolidated Applicants - Dr. YSP UHF</title>
  <style>
    @page { size: A4 landscape; margin: 8mm; }
    body { font-family: Arial, sans-serif; margin: 0; padding: 6px; color: #000; }
    .header { text-align: center; border-bottom: 2px solid #0A5C30; padding-bottom: 8px; margin-bottom: 10px; }
    .title { font-size: 15px; font-weight: bold; color: #0A5C30; }
    .sub { font-size: 11px; color: #475569; }
    .info-bar { background: #F8FAFC; border: 1px solid #CBD5E1; padding: 6px 10px; font-size: 11px; margin-bottom: 8px; display: flex; justify-content: space-between; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #CBD5E1; padding: 5px 6px; font-size: 10px; text-align: left; }
    th { background: #F1F5F9; font-weight: bold; text-align: center; }
    .center { text-align: center; }
    .roll { font-weight: bold; color: #0A5C30; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">Dr. Yashwant Singh Parmar University of Horticulture & Forestry</div>
    <div class="sub">Recruitment Management System • Consolidated Applicants Sheet</div>
  </div>

  <div class="info-bar">
    <div><b>Post:</b> ${jobTitle} (Code: ${postCode})</div>
    <div><b>Total Entries:</b> ${filteredApplicants.length} | <b>Date:</b> ${dateStr}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 30px;">#</th>
        <th style="width: 80px;">App No.</th>
        <th>Name</th>
        <th>Email-Id</th>
        <th style="width: 75px;">Mobile</th>
        <th style="width: 65px;">DOB</th>
        <th style="width: 50px;">Gender</th>
        <th>Category</th>
        <th style="width: 55px;">Roll No.</th>
        <th>Venue</th>
      </tr>
    </thead>
    <tbody>
      ${filteredApplicants.map((cand, idx) => {
        const row = getCleanRowData(cand, idx);
        return `
          <tr>
            <td class="center">${row[0]}</td>
            <td class="center">${row[1]}</td>
            <td><b>${row[2]}</b></td>
            <td>${row[3]}</td>
            <td class="center">${row[4]}</td>
            <td class="center">${row[5]}</td>
            <td class="center">${row[6]}</td>
            <td>${row[7]}</td>
            <td class="center roll">${row[8]}</td>
            <td>${row[9]}</td>
          </tr>
        `;
      }).join('')}
    </tbody>
  </table>
</body>
</html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Download Consolidated Applicants PDF',
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (err) {
      showAlert &&
        showAlert({
          type: 'error',
          title: 'PDF Error',
          message: err.message || 'Could not export PDF file.',
        });
    } finally {
      setIsExporting(false);
      setExportType('');
    }
  };

  /* ---------------------------------------------------- */
  /* 5. PAGE NUMBER GENERATOR                             */
  /* ---------------------------------------------------- */
  const pageNumbers = useMemo(() => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (validCurrentPage <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (validCurrentPage >= totalPages - 3) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        pages.push(validCurrentPage - 1);
        pages.push(validCurrentPage);
        pages.push(validCurrentPage + 1);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  }, [totalPages, validCurrentPage]);

  return (
    <View style={styles.container}>
      {/* ==================================================== */}
      {/* Table and View Setup */}
      {/* ==================================================== */}
      {!hasGenerated ? (
        <>
          {/* Header Card */}
          <View style={styles.webHeaderCard}>
            <Text style={styles.webHeaderTitle}>Consolidate List</Text>

            <TouchableOpacity
              style={[styles.cyanGenerateBtn, isLoading && { opacity: 0.7 }]}
              onPress={handleGenerateConsolidateList}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="file-multiple-outline"
                    size={15}
                    color="#FFFFFF"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.cyanBtnText}>Generate Consolidate List</Text>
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
        <View style={styles.applicantsOuterCard}>
          {/* Card Top Title & Switch Job */}
          <View style={styles.cardTopHeader}>
            <View>
              <Text style={styles.applicantsMainTitle}>Applicants</Text>
              <Text style={styles.applicantsSubTitle}>
                {selectedJob?.title || 'Selected Post'} • Total {totalEntries} Entries
              </Text>
            </View>

            <TouchableOpacity
              style={styles.changeJobBtn}
              onPress={() => {
                setHasGenerated(false);
                setApplicantsList([]);
              }}
              activeOpacity={0.8}
            >
              <Feather name="refresh-cw" size={12} color="#475569" style={{ marginRight: 4 }} />
              <Text style={styles.changeJobBtnText}>Change Job</Text>
            </TouchableOpacity>
          </View>

          {/* Action Toolbar: 4 Export Buttons on Left | Search on Right */}
          <View style={styles.tableToolbarRow}>
            {/* 4 Export Buttons (Copy, Excel, CSV, PDF) */}
            <View style={styles.exportButtonsGroup}>
              {/* Copy */}
              <TouchableOpacity
                style={[styles.exportToolBtn, exportType === 'copy' && styles.exportToolBtnActive]}
                onPress={handleExportCopy}
                disabled={isExporting}
                activeOpacity={0.8}
              >
                <Text style={styles.exportToolBtnText}>Copy</Text>
              </TouchableOpacity>

              {/* Excel */}
              <TouchableOpacity
                style={[styles.exportToolBtn, exportType === 'excel' && styles.exportToolBtnActive]}
                onPress={handleExportExcel}
                disabled={isExporting}
                activeOpacity={0.8}
              >
                {isExporting && exportType === 'excel' ? (
                  <ActivityIndicator size="small" color="#0A5C30" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Text style={styles.exportToolBtnText}>Excel</Text>
                )}
              </TouchableOpacity>

              {/* CSV */}
              <TouchableOpacity
                style={[styles.exportToolBtn, exportType === 'csv' && styles.exportToolBtnActive]}
                onPress={handleExportCSV}
                disabled={isExporting}
                activeOpacity={0.8}
              >
                {isExporting && exportType === 'csv' ? (
                  <ActivityIndicator size="small" color="#0A5C30" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Text style={styles.exportToolBtnText}>CSV</Text>
                )}
              </TouchableOpacity>

              {/* PDF */}
              <TouchableOpacity
                style={[styles.exportToolBtn, exportType === 'pdf' && styles.exportToolBtnActive]}
                onPress={handleExportPDF}
                disabled={isExporting}
                activeOpacity={0.8}
              >
                {isExporting && exportType === 'pdf' ? (
                  <ActivityIndicator size="small" color="#0A5C30" style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <Text style={styles.exportToolBtnText}>PDF</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Search Box on Right */}
            <View style={styles.tableSearchWrap}>
              <Text style={styles.searchLabel}>Search:</Text>
              <TextInput
                style={styles.tableSearchInput}
                placeholder=""
                value={searchQuery}
                onChangeText={(text) => {
                  setSearchQuery(text);
                  setCurrentPage(1);
                }}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} style={{ marginLeft: 4 }}>
                  <Ionicons name="close-circle" size={14} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* ==================================================== */}
          {/* 10-COLUMN DATA TABLE (Horizontal Scrollable)         */}
          {/* ==================================================== */}
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View style={styles.tableContainer}>
              {/* Header Row */}
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.thCell, styles.colSr]}>#</Text>
                <Text style={[styles.thCell, styles.colAppNo]}>Application No.</Text>
                <Text style={[styles.thCell, styles.colName]}>Name</Text>
                <Text style={[styles.thCell, styles.colEmail]}>Email-Id</Text>
                <Text style={[styles.thCell, styles.colMobile]}>Mobile Number</Text>
                <Text style={[styles.thCell, styles.colDob]}>Date of Birth</Text>
                <Text style={[styles.thCell, styles.colGender]}>Gender</Text>
                <Text style={[styles.thCell, styles.colCat]}>Category</Text>
                <Text style={[styles.thCell, styles.colRoll]}>Roll No.</Text>
                <Text style={[styles.thCell, styles.colVenue]}>Venue of Examination</Text>
              </View>

              {/* Data Rows */}
              {paginatedList.length > 0 ? (
                paginatedList.map((cand, idx) => {
                  const absoluteIndex = startEntryIndex + idx;
                  const row = getCleanRowData(cand, absoluteIndex - 1);
                  const isAlt = idx % 2 === 1;

                  return (
                    <View
                      key={cand.applied_id || idx}
                      style={[
                        styles.tableDataRow,
                        isAlt && styles.tableDataRowAlt,
                      ]}
                    >
                      <Text style={[styles.tdCell, styles.colSr]}>{row[0]}</Text>
                      <Text style={[styles.tdCell, styles.colAppNo]}>{row[1]}</Text>
                      <Text style={[styles.tdCell, styles.colName, styles.tdBold]} numberOfLines={1}>
                        {row[2]}
                      </Text>
                      <Text style={[styles.tdCell, styles.colEmail]} numberOfLines={1}>
                        {row[3]}
                      </Text>
                      <Text style={[styles.tdCell, styles.colMobile]}>{row[4]}</Text>
                      <Text style={[styles.tdCell, styles.colDob]}>{row[5]}</Text>
                      <Text style={[styles.tdCell, styles.colGender]}>{row[6]}</Text>
                      <Text style={[styles.tdCell, styles.colCat]} numberOfLines={2}>
                        {row[7]}
                      </Text>
                      <Text style={[styles.tdCell, styles.colRoll, styles.tdRoll]}>{row[8]}</Text>
                      <Text style={[styles.tdCell, styles.colVenue]} numberOfLines={2}>
                        {row[9]}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <View style={styles.tableEmptyBox}>
                  <Text style={styles.tableEmptyText}>
                    {searchQuery ? `No records found matching "${searchQuery}".` : 'No applicants data available.'}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* ==================================================== */}
          {/* Table and View Setup */}
          {/* ==================================================== */}
          <View style={styles.paginationFooterRow}>
            {/* Left: Showing X to Y of Z entries */}
            <Text style={styles.showingEntriesText}>
              Showing {startEntryIndex} to {endEntryIndex} of {totalEntries} entries
            </Text>

            {/* Right: Page Navigation Controls */}
            <View style={styles.paginationControls}>
              {/* Previous */}
              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  validCurrentPage === 1 && styles.pageBtnDisabled,
                ]}
                onPress={() => validCurrentPage > 1 && setCurrentPage(validCurrentPage - 1)}
                disabled={validCurrentPage === 1}
                activeOpacity={0.8}
              >
                <Text style={[styles.pageBtnText, validCurrentPage === 1 && styles.pageBtnTextDisabled]}>
                  Previous
                </Text>
              </TouchableOpacity>

              {/* Page Numbers */}
              {pageNumbers.map((p, pIdx) => {
                if (p === '...') {
                  return (
                    <View key={`ellipsis-${pIdx}`} style={styles.ellipsisBox}>
                      <Text style={styles.ellipsisText}>…</Text>
                    </View>
                  );
                }

                const isActive = p === validCurrentPage;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.pageNumberBtn,
                      isActive && styles.pageNumberBtnActive,
                    ]}
                    onPress={() => setCurrentPage(p)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.pageNumberText,
                        isActive && styles.pageNumberTextActive,
                      ]}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {/* Next */}
              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  validCurrentPage === totalPages && styles.pageBtnDisabled,
                ]}
                onPress={() => validCurrentPage < totalPages && setCurrentPage(validCurrentPage + 1)}
                disabled={validCurrentPage === totalPages}
                activeOpacity={0.8}
              >
                <Text style={[styles.pageBtnText, validCurrentPage === totalPages && styles.pageBtnTextDisabled]}>
                  Next
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
                    setApplicantsList([]);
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 32,
  },

  /* 1. Initial State Header Card */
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
  cyanGenerateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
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

  /* Form Card */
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

  /* 2. Applicants Data Table Outer Card */
  applicantsOuterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cardTopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  applicantsMainTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  applicantsSubTitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  changeJobBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
  },
  changeJobBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  /* Table Toolbar Row */
  tableToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 10,
  },
  exportButtonsGroup: {
    flexDirection: 'row',
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  exportToolBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#CBD5E1',
    minWidth: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportToolBtnActive: {
    backgroundColor: '#F1F5F9',
  },
  exportToolBtnText: {
    fontSize: 11.5,
    color: '#334155',
    fontWeight: '600',
  },
  tableSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchLabel: {
    fontSize: 12,
    color: '#475569',
    marginRight: 6,
    fontWeight: '600',
  },
  tableSearchInput: {
    width: 140,
    height: 30,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 3,
    paddingHorizontal: 6,
    fontSize: 12,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },

  /* 10-Column Table (Sum = ~1410px) */
  tableContainer: {
    minWidth: 1410,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CBD5E1',
  },
  thCell: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E293B',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    minHeight: 40,
  },
  tableDataRowAlt: {
    backgroundColor: '#F8FAFC',
  },
  tdCell: {
    fontSize: 11.5,
    color: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tdBold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  tdRoll: {
    fontWeight: '700',
    color: '#0A5C30',
  },

  /* Column Widths */
  colSr: { width: 50, textAlign: 'center' },
  colAppNo: { width: 140, textAlign: 'center' },
  colName: { width: 165 },
  colEmail: { width: 210 },
  colMobile: { width: 120, textAlign: 'center' },
  colDob: { width: 110, textAlign: 'center' },
  colGender: { width: 80, textAlign: 'center' },
  colCat: { width: 210 },
  colRoll: { width: 85, textAlign: 'center' },
  colVenue: { width: 240 },

  tableEmptyBox: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableEmptyText: {
    fontSize: 12,
    color: '#94A3B8',
  },

  /* Pagination Footer */
  paginationFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    flexWrap: 'wrap',
    gap: 10,
  },
  showingEntriesText: {
    fontSize: 11.5,
    color: '#64748B',
  },
  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  pageBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  pageBtnDisabled: {
    opacity: 0.45,
    backgroundColor: '#F8FAFC',
  },
  pageBtnText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  pageBtnTextDisabled: {
    color: '#94A3B8',
  },
  pageNumberBtn: {
    minWidth: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 6,
  },
  pageNumberBtnActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
  },
  pageNumberText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  pageNumberTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  ellipsisBox: {
    minWidth: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ellipsisText: {
    fontSize: 11,
    color: '#64748B',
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
