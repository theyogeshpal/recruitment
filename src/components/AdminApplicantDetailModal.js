import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { colors } from '../theme/colors';
import { resolveGender } from '../utils/genderHelper';
import { resolveDob } from '../utils/dobHelper';
import { LIVE_PORTAL_BASE } from '../services/api';
import PdfViewerModal from './PdfViewerModal';

export default function AdminApplicantDetailModal({
  visible,
  applicant,
  postName,
  onClose,
  onOpenEdit,
  onOpenFeeReceipt,
  showAlert,
}) {
  const [pdfModalVisible, setPdfModalVisible] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfSub, setPdfSub] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  if (!visible || !applicant) return null;

  const isFeePaid = applicant.isPaid || applicant.payment_status === 1 || String(applicant.feeStatus || '').includes('Paid') || String(applicant.feeStatus || '').includes('Exempted');

  const generateApplicationFormHtml = () => {
    const candidateName = applicant.name || 'Candidate';
    const appNo = applicant.appNo || applicant.application_number || applicant.app_no || '-';
    const fatherName = applicant.fatherName || applicant.father_name || applicant.f_name || '-';
    const dob = resolveDob(applicant);
    const gender = resolveGender(applicant);
    const category = applicant.category || 'General / UR';
    const mobile = applicant.mobile || applicant.mob || '-';
    const email = applicant.email || '-';
    const cAddress = applicant.cAddress || applicant.correspondence_address || '-';
    const pAddress = applicant.pAddress || applicant.permanent_address || cAddress;
    const bonafide = applicant.bonafideResident || 'Yes';
    const feeStatus = applicant.feeStatus || (isFeePaid ? 'Fee Paid' : 'Pending');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Application Form - ${candidateName}</title>
        <style>
          @page { size: A4; margin: 12mm; }
          body { font-family: Arial, sans-serif; color: #1e293b; padding: 15px; margin: 0; font-size: 13px; }
          .header { text-align: center; border-bottom: 2px solid #06381D; padding-bottom: 12px; margin-bottom: 16px; }
          .title { font-size: 18px; font-weight: bold; color: #06381D; margin-bottom: 4px; }
          .sub { font-size: 12px; color: #64748B; margin-bottom: 6px; }
          .form-badge { display: inline-block; background: #06381D; color: #fff; padding: 4px 14px; font-size: 12px; font-weight: bold; border-radius: 4px; }
          .section { margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden; }
          .sec-header { background: #f1f5f9; padding: 8px 12px; font-weight: bold; font-size: 13px; color: #0f172a; border-bottom: 1px solid #cbd5e1; }
          table { width: 100%; border-collapse: collapse; }
          td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
          tr:last-child td { border-bottom: none; }
          .lbl { width: 30%; font-weight: bold; color: #475569; background: #f8fafc; }
          .val { width: 70%; color: #0f172a; }
          .footer-note { text-align: center; margin-top: 20px; font-size: 10px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">Dr. Y.S. Parmar University of Horticulture & Forestry</div>
          <div class="sub">Nauni, Solan (H.P.) - 173230 | Recruitment Management System</div>
          <div class="form-badge">CANDIDATE APPLICATION FORM</div>
        </div>

        <div class="section">
          <div class="sec-header">Applied Post Details</div>
          <table>
            <tr><td class="lbl">Post Name</td><td class="val"><strong>${postName || 'Recruitment Post'}</strong></td></tr>
            <tr><td class="lbl">Application Number</td><td class="val"><strong>${appNo}</strong></td></tr>
            <tr><td class="lbl">Payment Status</td><td class="val"><strong>${feeStatus}</strong></td></tr>
          </table>
        </div>

        <div class="section">
          <div class="sec-header">Personal Information</div>
          <table>
            <tr><td class="lbl">Candidate Name</td><td class="val">${candidateName}</td></tr>
            <tr><td class="lbl">Father's Name</td><td class="val">${fatherName}</td></tr>
            <tr><td class="lbl">Date of Birth</td><td class="val">${dob}</td></tr>
            <tr><td class="lbl">Gender</td><td class="val">${gender}</td></tr>
            <tr><td class="lbl">Category</td><td class="val">${category}</td></tr>
            <tr><td class="lbl">HP Bonafide Resident</td><td class="val">${bonafide}</td></tr>
            <tr><td class="lbl">Mobile Number</td><td class="val">+91 ${mobile}</td></tr>
            <tr><td class="lbl">Email Address</td><td class="val">${email}</td></tr>
          </table>
        </div>

        <div class="section">
          <div class="sec-header">Address Details</div>
          <table>
            <tr><td class="lbl">Correspondence Address</td><td class="val">${cAddress}</td></tr>
            <tr><td class="lbl">Permanent Address</td><td class="val">${pAddress}</td></tr>
          </table>
        </div>

        <div class="footer-note">
          Verified Official Candidate Application Record | University RMS Portal
        </div>
      </body>
      </html>
    `;
  };

  const handleDownloadPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const html = generateApplicationFormHtml();

      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html, base64: false });
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: `Save / Download Application - ${applicant.name || 'Candidate'}`,
            UTI: 'com.adobe.pdf',
          });
        } else {
          await Print.printAsync({ uri });
        }
      }
    } catch (err) {
      console.warn('PDF Form download error:', err);
      // Fallback: open in PDF viewer
      const jobId = applicant.job_rel_id || applicant.jobId || '68';
      const userId = applicant.user_id || applicant.userId || applicant.applied_id || applicant.id || '22';
      const docUrl = `${LIVE_PORTAL_BASE}/api/Admin/Job/Download/${jobId}/${userId}`;
      setPdfUrl(docUrl);
      setPdfTitle(`Application - ${applicant.name || 'Candidate'}`);
      setPdfSub(postName || `App #${applicant.appNo || ''}`);
      setPdfModalVisible(true);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (onOpenFeeReceipt) {
      onOpenFeeReceipt(applicant);
    } else {
      const receiptUrl = `${LIVE_PORTAL_BASE}/Admin/Fee/Print/${applicant.applied_id || applicant.id || '1'}`;
      setPdfUrl(receiptUrl);
      setPdfTitle(`Fee Receipt - ${applicant.name || 'Candidate'}`);
      setPdfSub(postName || `App #${applicant.appNo || ''}`);
      setPdfModalVisible(true);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.modalSafe}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>Candidate Application</Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {postName || 'Recruitment Post'}
            </Text>
          </View>

          {/* Quick PDF button */}
          <TouchableOpacity onPress={handleDownloadPdf} style={styles.headerPillBtn} activeOpacity={0.8}>
            <Ionicons name="document-text-outline" size={14} color="#FFFFFF" />
            <Text style={styles.headerPillText}>PDF Form</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Main Profile Summary Card */}
          <View style={styles.summaryCard}>
            <View style={styles.avatarRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>
                  {applicant.name ? applicant.name.charAt(0).toUpperCase() : 'C'}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.candidateName}>{applicant.name}</Text>
                <Text style={styles.fatherName}>Father: {applicant.fatherName || applicant.f_name || '-'}</Text>
                <View style={styles.appNoBadge}>
                  <Text style={styles.appNoText}>App No: {applicant.appNo || applicant.application_number || '-'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.statusRow}>
              <View style={[styles.statusPill, isFeePaid ? styles.paidPill : styles.pendingPill]}>
                <Ionicons
                  name={isFeePaid ? 'checkmark-circle' : 'time-outline'}
                  size={13}
                  color={isFeePaid ? '#15803D' : '#D97706'}
                />
                <Text style={[styles.statusPillText, isFeePaid ? styles.paidPillText : styles.pendingPillText]}>
                  {applicant.feeStatus || (isFeePaid ? 'Fee Paid' : 'Payment Pending')}
                </Text>
              </View>

              <View style={styles.categoryPill}>
                <Text style={styles.categoryPillText}>{applicant.category || 'General / UR'}</Text>
              </View>
            </View>
          </View>

          {/* Personal Information */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Personal & Contact Details</Text>
            <View style={styles.gridRow}>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Gender</Text>
                <Text style={styles.val}>{resolveGender(applicant)}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Date of Birth</Text>
                <Text style={styles.val}>{resolveDob(applicant)}</Text>
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Mobile Number</Text>
                <Text style={styles.val}>+91 {applicant.mobile || applicant.mob || '-'}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>HP Bonafide</Text>
                <Text style={styles.val}>{applicant.bonafideResident || 'Yes'}</Text>
              </View>
            </View>

            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Email Address</Text>
              <Text style={styles.val}>{applicant.email || 'candidate@example.com'}</Text>
            </View>
          </View>

          {/* Address Details */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Address Details</Text>
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Correspondence Address</Text>
              <Text style={styles.val}>
                {applicant.cAddress || 'VPO Nauni, Tehsil & Distt. Solan, HP - 173230'}
              </Text>
            </View>
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>Permanent Address</Text>
              <Text style={styles.val}>
                {applicant.pAddress || applicant.cAddress || 'Same as correspondence address'}
              </Text>
            </View>
          </View>

          {/* Educational Qualifications */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Academic Qualifications</Text>

            {/* 10th */}
            <View style={styles.eduBlock}>
              <View style={styles.eduHeader}>
                <Text style={styles.eduLevel}>10th / Matriculation</Text>
                <Text style={styles.eduPct}>{applicant.edu1Percentage || '78.5'}%</Text>
              </View>
              <Text style={styles.eduSub}>
                Board: {applicant.edu1Board || 'HPBOSE'}  •  Passing Year: {applicant.edu1Year || '2016'}
              </Text>
              <Text style={styles.eduMarks}>
                Marks: {applicant.edu1MarksObt || '550'} / {applicant.edu1MaxMarks || '700'}
              </Text>
            </View>

            {/* 12th */}
            <View style={[styles.eduBlock, { borderBottomWidth: 0, paddingBottom: 0, marginBottom: 0 }]}>
              <View style={styles.eduHeader}>
                <Text style={styles.eduLevel}>12th / Senior Secondary</Text>
                <Text style={styles.eduPct}>{applicant.edu2Percentage || '82.0'}%</Text>
              </View>
              <Text style={styles.eduSub}>
                Board: {applicant.edu2Board || 'HPBOSE'}  •  Passing Year: {applicant.edu2Year || '2018'}
              </Text>
              <Text style={styles.eduMarks}>
                Marks: {applicant.edu2MarksObt || '410'} / {applicant.edu2MaxMarks || '500'}
              </Text>
            </View>
          </View>

          {/* Administrative Action Buttons */}
          <View style={styles.actionBtnRow}>
            {/* Download Official Form PDF */}
            <TouchableOpacity style={styles.downloadFormBtn} onPress={handleDownloadPdf} activeOpacity={0.85}>
              <Ionicons name="download-outline" size={16} color="#FFFFFF" />
              <Text style={styles.downloadFormBtnText}>Download PDF Form</Text>
            </TouchableOpacity>

            {/* Print Fee Receipt */}
            <TouchableOpacity style={styles.receiptBtn} onPress={handleDownloadReceipt} activeOpacity={0.85}>
              <Ionicons name="receipt-outline" size={16} color="#0284C7" />
              <Text style={styles.receiptBtnText}>Fee Slip</Text>
            </TouchableOpacity>

            {/* Admin Edit Form */}
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => {
                onClose();
                if (onOpenEdit) onOpenEdit(applicant);
              }}
              activeOpacity={0.85}
            >
              <Feather name="edit-2" size={15} color="#475569" />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        {/* In-App PDF Viewer with Close Option */}
        <PdfViewerModal
          visible={pdfModalVisible}
          pdfUrl={pdfUrl}
          title={pdfTitle}
          subtitle={pdfSub}
          onClose={() => setPdfModalVisible(false)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalSafe: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06381D',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 36 : 16,
    paddingBottom: 16,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  headerSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    marginTop: 2,
  },
  headerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  headerPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    padding: 16,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#EAF6EE',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#BBF7D0',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  candidateName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  fatherName: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  appNoBadge: {
    backgroundColor: '#F1F5F9',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  appNoText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  paidPill: {
    backgroundColor: '#DCFCE7',
  },
  pendingPill: {
    backgroundColor: '#FEF3C7',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  paidPillText: {
    color: '#15803D',
  },
  pendingPillText: {
    color: '#B45309',
  },
  categoryPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  gridItem: {
    flex: 1,
  },
  fieldBlock: {
    marginBottom: 10,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  val: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 2,
  },
  eduBlock: {
    paddingBottom: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  eduHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eduLevel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  eduPct: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  eduSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  eduMarks: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    marginTop: 2,
  },
  actionBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  downloadFormBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  downloadFormBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  receiptBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 4,
  },
  receiptBtnText: {
    color: '#0284C7',
    fontSize: 12,
    fontWeight: '700',
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 4,
  },
  editBtnText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
  },
});
