import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useAlert } from '../context/AlertContext';
import PdfViewerModal from './PdfViewerModal';

export default function VacancyCard({
  vacancy,
  onApply,
  onNavigateToLogin,
  onNavigateToSignup,
  currentUser,
  isAppliedView = false,
  onEdit,
  onLock,
  onPayFee,
  onDownloadAdmitCard,
}) {
  const { showAlert } = useAlert();
  const [pdfModalVisible, setPdfModalVisible] = useState(false);

  // Is application locked? (is_submit = 1 on portal)
  const isLocked = Boolean(vacancy.isLocked);

  // payment_status: 0 = pending, 1 = paid
  // fee = 0 means auto-exempt (SC/ST etc.) — already paid
  const isFeePaid =
    vacancy.paymentStatus === 1 ||
    vacancy.paymentStatus === '1' ||
    vacancy.feeAmount === 0;

  // Admit Card Schedule Window Check
  const todayStr = new Date().toISOString().split('T')[0];
  const sched = vacancy.admitCardSchedule;
  const isSchedUpcoming = Boolean(sched && sched.start_date && todayStr < sched.start_date);
  const isSchedExpired = Boolean(sched && sched.end_date && todayStr > sched.end_date);
  const isSchedActive = Boolean(
    sched &&
    (!sched.start_date || todayStr >= sched.start_date) &&
    (!sched.end_date || todayStr <= sched.end_date)
  );

  // Admit card ready state:
  // If schedule is configured: active within start & end dates
  // If no schedule configured: fallback to venueAssigned
  const isAdmitCardReady = sched ? isSchedActive : Boolean(vacancy.venueAssigned);

  const handleOpenPdf = () => {
    if (!vacancy.pdfUrl) {
      showAlert({
        type: 'info',
        title: 'Notification Not Available',
        message: 'Official notification PDF is not available for this vacancy.',
      });
      return;
    }
    setPdfModalVisible(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Shortlisted':
        return { bg: '#DCFCE7', text: '#15803D', border: '#86EFAC' };
      case 'Under Review':
        return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
      case 'Interview Scheduled':
        return { bg: '#E0E7FF', text: '#4338CA', border: '#A5B4FC' };
      case 'Rejected':
        return { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5' };
      default:
        return { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' };
    }
  };

  // Application status color helper
  const _statusStyle = vacancy.applicationStatus
    ? getStatusColor(vacancy.applicationStatus)
    : null;

  return (
    <View style={[styles.card, vacancy.isPast && styles.pastCard]}>
      {/* Top Meta Badges: Advt No & Post Code */}
      <View style={styles.topRow}>
        <View style={styles.advtBadge}>
          <MaterialCommunityIcons
            name="bullhorn-outline"
            size={13}
            color="#475569"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.advtText}>Advt: {vacancy.advertisementNo}</Text>
        </View>

        <View style={styles.postCodeBadge}>
          <MaterialCommunityIcons
            name="code-tags"
            size={13}
            color={colors.primary}
            style={{ marginRight: 4 }}
          />
          <Text style={styles.postCodeText}>Code: {vacancy.postCode}</Text>
        </View>
      </View>

      {/* Job Title (Using our textPrimary theme color) */}
      <Text style={styles.title}>{vacancy.title}</Text>

      {/* Dates Box (Start Date & End Date) */}
      <View style={styles.datesContainer}>
        <View style={styles.dateRow}>
          <View style={styles.dateIconCircle}>
            <Ionicons name="calendar-outline" size={14} color={colors.primary} />
          </View>
          <View style={styles.dateTextGroup}>
            <Text style={styles.dateLabel}>Start Date</Text>
            <Text style={styles.dateValue}>{vacancy.startDate || '20-07-2026'}</Text>
          </View>
        </View>

        <View style={styles.dateDivider} />

        <View style={styles.dateRow}>
          <View
            style={[
              styles.dateIconCircle,
              vacancy.isPast && { backgroundColor: '#FEE2E2' },
            ]}
          >
            <Ionicons
              name={vacancy.isPast ? 'lock-closed-outline' : 'time-outline'}
              size={14}
              color={vacancy.isPast ? '#DC2626' : colors.primary}
            />
          </View>
          <View style={styles.dateTextGroup}>
            <Text style={styles.dateLabel}>End Date</Text>
            <Text
              style={[
                styles.dateValue,
                vacancy.isPast && { color: '#DC2626' },
              ]}
            >
              {vacancy.endDate || '20-08-2026'}
              {vacancy.isPast && ' (Closed)'}
            </Text>
          </View>
        </View>
      </View>

      {/* If inside User Panel (Applied View) */}
      {isAppliedView ? (
        <View style={styles.appliedSection}>
          {/* App Number / Status Row */}
          <View style={styles.appliedTopRow}>
            <View style={styles.appNoBlock}>
              <Text style={styles.appNoLabel}>
                {isLocked ? 'Application No.' : 'Application Status'}
              </Text>
              <Text style={[styles.appNoValue, !isLocked && { color: '#B45309' }]}>
                {isLocked
                  ? (vacancy.applicationRef || '00012345678')
                  : 'Draft (Pending Lock)'}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                isLocked
                  ? { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' }
                  : { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isLocked ? '#15803D' : '#D97706' },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: isLocked ? '#15803D' : '#B45309' },
                ]}
              >
                {isLocked ? (vacancy.applicationStatus || 'Locked') : 'Draft / Editable'}
              </Text>
            </View>
          </View>

          {/* Action Buttons Row */}
          <View style={styles.appliedActionsRow}>
            {/* Notification PDF */}
            <TouchableOpacity
              style={styles.actionMiniBtn}
              onPress={handleOpenPdf}
              activeOpacity={0.8}
            >
              <Ionicons name="document-text-outline" size={14} color={colors.primary} />
              <Text style={styles.actionMiniBtnText}>PDF</Text>
            </TouchableOpacity>

            {/* If NOT locked yet: Candidate can EDIT or LOCK */}
            {!isLocked && (
              <>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => onEdit && onEdit(vacancy)}
                  activeOpacity={0.8}
                >
                  <Feather name="edit-2" size={13} color="#0284C7" />
                  <Text style={styles.editBtnText}>Edit Form</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.lockBtn}
                  onPress={() => onLock && onLock(vacancy)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="lock-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.lockBtnText}>Lock Application</Text>
                </TouchableOpacity>
              </>
            )}

            {/* If LOCKED: Show Pay Fee (if unpaid), Fee Paid badge, and Admit card */}
            {isLocked && (
              <>
                {/* Pay Fee Button — shown only after lock & fee is pending */}
                {!isFeePaid && (
                  <TouchableOpacity
                    style={styles.payFeeBtn}
                    onPress={() => onPayFee && onPayFee(vacancy)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="card-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.payFeeBtnText}>
                      Pay ₹{vacancy.feeAmount ?? 1200}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Fee Paid Badge */}
                {isFeePaid && (
                  <View style={styles.feePaidBadge}>
                    <Ionicons name="checkmark-circle" size={13} color="#15803D" />
                    <Text style={styles.feePaidText}>Fee Paid</Text>
                  </View>
                )}

                {/* Admit Card Button — respects university admit card schedule */}
                <TouchableOpacity
                  style={[
                    styles.admitCardBtn,
                    !isAdmitCardReady && styles.admitCardBtnDisabled,
                  ]}
                  onPress={() => {
                    if (isSchedUpcoming) {
                      Alert.alert(
                        'Admit Card Not Available Yet',
                        `Admit card download will start on ${sched.start_date}.`,
                        [{ text: 'OK' }]
                      );
                      return;
                    }
                    if (isSchedExpired) {
                      Alert.alert(
                        'Admit Card Download Closed',
                        `Admit card download period closed on ${sched.end_date}.`,
                        [{ text: 'OK' }]
                      );
                      return;
                    }
                    if (!isAdmitCardReady) {
                      Alert.alert(
                        'Admit Card Not Available',
                        'Your admit card will be available once the exam schedule and venue are announced by the university.',
                        [{ text: 'OK' }]
                      );
                      return;
                    }
                    onDownloadAdmitCard && onDownloadAdmitCard(vacancy);
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="card-account-details-outline"
                    size={14}
                    color={isAdmitCardReady ? '#7C3AED' : '#94A3B8'}
                  />
                  <Text
                    style={[
                      styles.admitCardBtnText,
                      !isAdmitCardReady && styles.admitCardBtnTextDisabled,
                    ]}
                  >
                    {isSchedExpired ? 'Admit Card (Closed)' : isSchedUpcoming ? 'Admit Card (Upcoming)' : 'Admit Card'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      ) : (
        /* Action Row: Left = View Notification (PDF), Right = Apply Now / Closed */
        <View style={styles.actionRow}>
          {/* View Notification Button */}
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={handleOpenPdf}
            activeOpacity={0.8}
          >
            <Ionicons
              name="document-text-outline"
              size={16}
              color={colors.primary}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.notificationBtnText}>View Notification</Text>
          </TouchableOpacity>

          {/* Right Action Button */}
          {vacancy.isPast ? (
            <View style={styles.closedPill}>
              <Text style={styles.closedPillText}>Archived</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.applyBtn,
                vacancy.isApplied && styles.applyBtnDisabled,
              ]}
              onPress={() => onApply && onApply(vacancy)}
              disabled={vacancy.isApplied}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.applyBtnText,
                  vacancy.isApplied && styles.applyBtnTextDisabled,
                ]}
              >
                {vacancy.isApplied ? 'Applied ✓' : 'Apply Now →'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* In-App PDF Document Viewer with Explicit Close Option */}
      <PdfViewerModal
        visible={pdfModalVisible}
        pdfUrl={vacancy.pdfUrl}
        title={vacancy.title || 'Notification PDF'}
        subtitle={vacancy.advertisementNo ? `Advt: ${vacancy.advertisementNo}` : 'Official Circular'}
        onClose={() => setPdfModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E6ECE9',
    shadowColor: '#0B6E3D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  pastCard: {
    borderColor: '#E2E8F0',
    backgroundColor: '#FCFDFD',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  advtBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  advtText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  postCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF6EE',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  postCodeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 23,
    marginBottom: 14,
  },

  /* Dates Section */
  datesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  dateRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EAF6EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  dateTextGroup: {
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
    color: colors.textPrimary,
    marginTop: 1,
  },
  dateDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },

  /* Action Row */
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  notificationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF6EE',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  notificationBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  applyBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  applyBtnDisabled: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  applyBtnTextDisabled: {
    color: '#64748B',
  },
  closedPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  closedPillText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },

  /* ── Applied Section ─────────────────────────────── */
  appliedSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  appliedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appNoBlock: {
    flex: 1,
    marginRight: 8,
  },
  appNoLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  appNoValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },

  /* Action buttons row inside applied card */
  appliedActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF6EE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  actionMiniBtnText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  /* Edit Form Button */
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  editBtnText: {
    color: '#0284C7',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Lock Application Button */
  lockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D97706',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 5,
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  lockBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Pay Fee Button */
  payFeeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D97706',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 5,
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  payFeeBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Fee Paid Badge */
  feePaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  feePaidText: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700',
  },

  /* Admit Card Button */
  admitCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 5,
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  admitCardBtnDisabled: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  admitCardBtnText: {
    color: '#7C3AED',
    fontSize: 11,
    fontWeight: '700',
  },
  admitCardBtnTextDisabled: {
    color: '#94A3B8',
  },
});
