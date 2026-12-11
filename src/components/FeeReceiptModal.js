import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function FeeReceiptModal({
  visible,
  applicant,
  postTitle = 'Field Assistant Gr-I (Job Trainee)',
  postCode = '802',
  onClose,
}) {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!visible || !applicant) return null;

  const appNo =
    applicant.application_number ||
    applicant.app_no ||
    applicant.appNo ||
    '-';
  const feeAmount =
    applicant.fee ||
    applicant.fee_amount ||
    (applicant.fee_status || applicant.feeStatus || 'INR 1200 /-');
  const transId =
    applicant.transaction_id ||
    applicant.transactionId ||
    applicant.order_id ||
    '-';
  const paymentDate =
    applicant.payment_date ||
    applicant.paymentDate ||
    applicant.application_date ||
    '-';
  const paymentStatus =
    applicant.payment_status ||
    applicant.paymentStatus ||
    (applicant.is_paid || applicant.payment_status === '1' ? 'SUCCESS' : 'SUCCESS');
  const receiptId =
    applicant.receipt_id ||
    applicant.applied_id ||
    applicant.id ||
    '';
  const candidateName = applicant.name || 'Candidate';
  const candidateEmail = applicant.email || '-';
  const candidateMobile = applicant.mobile || '-';
  const postDisplay =
    applicant.post_name_code ||
    (postTitle ? `${postTitle} (${postCode})` : 'Recruitment Post');

  const generateHtml = () => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Fee Receipt - ${candidateName}</title>
        <style>
          @page {
            size: A4;
            margin: 15mm;
          }
          body {
            font-family: Arial, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #212529;
            margin: 0;
            padding: 24px;
            background-color: #ffffff;
          }
          .header-box {
            text-align: center;
            border-bottom: 2px solid #06381D;
            padding-bottom: 16px;
            margin-bottom: 20px;
          }
          .univ-title {
            font-size: 19px;
            font-weight: bold;
            color: #06381D;
            margin: 0 0 4px 0;
            text-transform: uppercase;
          }
          .univ-sub {
            font-size: 13px;
            color: #475569;
            margin: 0 0 8px 0;
          }
          .receipt-badge {
            display: inline-block;
            background-color: #06381D;
            color: #FFFFFF;
            padding: 4px 16px;
            font-size: 13px;
            font-weight: bold;
            border-radius: 4px;
            letter-spacing: 0.5px;
          }
          .card {
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            background-color: #ffffff;
            max-width: 750px;
            margin: 0 auto;
            overflow: hidden;
          }
          .card-header {
            padding: 12px 20px;
            font-size: 16px;
            font-weight: 700;
            color: #1e293b;
            background-color: #f8fafc;
            border-bottom: 1px solid #cbd5e1;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          tr {
            border-bottom: 1px solid #e2e8f0;
          }
          tr:last-child {
            border-bottom: none;
          }
          td {
            padding: 12px 20px;
            font-size: 14px;
            vertical-align: middle;
            line-height: 1.5;
          }
          td.label {
            width: 36%;
            font-weight: 700;
            color: #334155;
            background-color: #fcfcfc;
          }
          td.val {
            color: #0f172a;
            word-break: break-all;
          }
          .status-tag {
            color: #16a34a;
            font-weight: bold;
          }
          .footer-note {
            margin-top: 24px;
            text-align: center;
            font-size: 11px;
            color: #94a3b8;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="univ-title">Dr. Y.S. Parmar University of Horticulture & Forestry</div>
          <div class="univ-sub">Nauni, Solan (H.P.) - 173230 | Recruitment Management System</div>
          <div class="receipt-badge">OFFICIAL FEE PAYMENT RECEIPT</div>
        </div>

        <div class="card">
          <div class="card-header">Transaction Details</div>
          <table>
            <tr>
              <td class="label">Post Name (Code)</td>
              <td class="val"><strong>${postDisplay}</strong></td>
            </tr>
            <tr>
              <td class="label">Candidate Name</td>
              <td class="val">${candidateName}</td>
            </tr>
            <tr>
              <td class="label">Email-Id</td>
              <td class="val">${candidateEmail}</td>
            </tr>
            <tr>
              <td class="label">Mobile No.</td>
              <td class="val">${candidateMobile}</td>
            </tr>
            <tr>
              <td class="label">Application Number</td>
              <td class="val"><strong>${appNo}</strong></td>
            </tr>
            <tr>
              <td class="label">Fee Amount</td>
              <td class="val"><strong>${feeAmount}</strong></td>
            </tr>
            <tr>
              <td class="label">Transaction ID / Ref</td>
              <td class="val">${transId}</td>
            </tr>
            <tr>
              <td class="label">Payment Date & Time</td>
              <td class="val">${paymentDate}</td>
            </tr>
            <tr>
              <td class="label">Payment Status</td>
              <td class="val"><span class="status-tag">${paymentStatus}</span></td>
            </tr>
          </table>
        </div>

        <div class="footer-note">
          This is a computer-generated official payment receipt. No physical signature required.
        </div>
      </body>
      </html>
    `;
  };

  const handleDownloadPdf = async () => {
    try {
      setIsDownloading(true);
      const html = generateHtml();

      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({
          html,
          base64: false,
        });

        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: `Save / Download Fee Receipt - ${candidateName}`,
            UTI: 'com.adobe.pdf',
          });
        } else {
          await Print.printAsync({ uri });
        }
      }
    } catch (err) {
      console.warn('PDF download error:', err);
      Alert.alert(
        'Download Notice',
        `Could not generate PDF: ${err.message}`
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrintDirect = async () => {
    try {
      const html = generateHtml();
      await Print.printAsync({ html });
    } catch (err) {
      console.warn('Print error:', err);
    }
  };

  const rows = [
    { label: 'Post Name (Code)', val: postDisplay },
    { label: 'Name', val: candidateName },
    { label: 'Email-Id', val: candidateEmail },
    { label: 'Mobile No.', val: candidateMobile },
    { label: 'Application Number', val: appNo },
    { label: 'Fee', val: feeAmount },
    { label: 'Transaction Id', val: transId },
    { label: 'Payment Date', val: paymentDate },
    {
      label: 'Payment Status',
      val: paymentStatus,
      isStatus: true,
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Top Header Bar */}
          <View style={styles.modalTopBar}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="receipt-outline" size={18} color="#0284C7" />
              <Text style={styles.modalTopTitle}>Fee Receipt</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeIconBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalBody}
            contentContainerStyle={styles.modalBodyContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Table and View Setup */}
            <View style={styles.receiptContainer}>
              <View style={styles.receiptHeader}>
                <Text style={styles.receiptTitle}>Fee Receipt</Text>
              </View>

              <View style={styles.tableWrap}>
                {rows.map((row, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.tableRow,
                      idx === rows.length - 1 && { borderBottomWidth: 0 },
                    ]}
                  >
                    <View style={styles.labelCol}>
                      <Text style={styles.labelText}>{row.label}</Text>
                    </View>
                    <View style={styles.valCol}>
                      {row.isStatus ? (
                        <Text style={styles.statusSuccessText}>{row.val}</Text>
                      ) : (
                        <Text style={styles.valText}>{row.val}</Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>

              {/* Action Buttons: Download PDF & Save as PDF / Print */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.primaryBlueBtn, isDownloading && { opacity: 0.8 }]}
                  onPress={handleDownloadPdf}
                  activeOpacity={0.8}
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons
                        name="cloud-download-outline"
                        size={17}
                        color="#FFFFFF"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.primaryBlueBtnText}>Download PDF</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={handlePrintDirect}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="print-outline"
                    size={17}
                    color="#0D9488"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.secondaryBtnText}>Save as PDF</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '92%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTopTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeIconBtn: {
    padding: 4,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  modalBody: {
    flexGrow: 1,
  },
  modalBodyContent: {
    padding: 16,
  },
  receiptContainer: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  receiptHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  receiptTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  tableWrap: {
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    minHeight: 44,
  },
  labelCol: {
    width: '38%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  labelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  valCol: {
    width: '62%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  valText: {
    fontSize: 13,
    color: '#334155',
  },
  statusSuccessText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#16A34A',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 18,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  primaryBlueBtn: {
    backgroundColor: '#06381D',
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 125,
  },
  primaryBlueBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1.5,
    borderColor: '#0D9488',
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 125,
  },
  secondaryBtnText: {
    color: '#0D9488',
    fontSize: 13,
    fontWeight: '700',
  },
});
