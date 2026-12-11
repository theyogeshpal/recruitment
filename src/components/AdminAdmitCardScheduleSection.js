import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  FlatList,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import {
  getAdminAdmitCardSchedulesApi,
  saveAdminAdmitCardScheduleApi,
  deleteAdminAdmitCardScheduleApi,
  getAdminJobsApi,
} from '../services/api';
import ExamDateTimePickerModal from './ExamDateTimePickerModal';

export default function AdminAdmitCardScheduleSection({
  showAlert,
  onBack,
  jobs: initialJobs = [],
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Form states
  const [editingId, setEditingId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals & Pickers
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [jobSearch, setJobSearch] = useState('');
  const [datePickerTarget, setDatePickerTarget] = useState(null); // 'start' | 'end' | null

  // Fetch schedules & jobs
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const schedRes = await getAdminAdmitCardSchedulesApi();
      if (schedRes.success && Array.isArray(schedRes.schedules)) {
        setSchedules(schedRes.schedules);
      }

      if (!initialJobs || initialJobs.length === 0) {
        const jobsRes = await getAdminJobsApi();
        if (jobsRes.success && Array.isArray(jobsRes.jobs)) {
          setJobs(jobsRes.jobs);
        }
      } else {
        setJobs(initialJobs);
      }
    } catch (_err) {
      showAlert && showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to load admit card schedules.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [initialJobs, showAlert]);

  useEffect(() => {
    let active = true;
    getAdminAdmitCardSchedulesApi().then((schedRes) => {
      if (active) {
        if (schedRes.success && Array.isArray(schedRes.schedules)) {
          setSchedules(schedRes.schedules);
        }
        setIsLoading(false);
      }
    });

    if (!initialJobs || initialJobs.length === 0) {
      getAdminJobsApi().then((jobsRes) => {
        if (active && jobsRes.success && Array.isArray(jobsRes.jobs)) {
          setJobs(jobsRes.jobs);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [initialJobs]);

  // Handle Save or Update
  const handleSave = async () => {
    if (!selectedJob) {
      Alert.alert('Required Field', 'Please select a job.');
      return;
    }
    if (!startDate) {
      Alert.alert('Required Field', 'Please select a Start Date.');
      return;
    }
    if (!endDate) {
      Alert.alert('Required Field', 'Please select an End Date.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      Alert.alert('Invalid Date Range', 'Start Date cannot be after End Date.');
      return;
    }

    setIsSaving(true);
    try {
      const jobId = selectedJob.id || selectedJob.dbId || selectedJob.job_id;
      const res = await saveAdminAdmitCardScheduleApi(jobId, startDate, endDate, editingId);

      if (res.success) {
        showAlert && showAlert({
          type: 'success',
          title: editingId ? 'Schedule Updated' : 'Schedule Saved',
          message: res.message || 'Admit card schedule saved successfully.',
        });

        // Reset form
        handleCancelEdit();
        // Refresh list
        loadData();
      } else {
        showAlert && showAlert({
          type: 'error',
          title: 'Save Failed',
          message: res.message || 'Could not save schedule.',
        });
      }
    } catch (_err) {
      showAlert && showAlert({
        type: 'error',
        title: 'Error',
        message: 'Network issue while saving admit card schedule.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Edit selection
  const handleStartEdit = (item) => {
    setEditingId(item.id);
    const matchedJob = jobs.find(
      (j) => String(j.id || j.dbId) === String(item.job_id)
    );
    setSelectedJob(
      matchedJob || {
        id: item.job_id,
        post_name: item.post_name || `Job #${item.job_id}`,
        post_code: item.post_code || '',
      }
    );
    setStartDate(item.start_date || '');
    setEndDate(item.end_date || '');
  };

  // Cancel Edit
  const handleCancelEdit = () => {
    setEditingId(null);
    setSelectedJob(null);
    setStartDate('');
    setEndDate('');
  };

  // Handle Delete
  const handleDelete = (item) => {
    Alert.alert(
      'Delete Admit Card Schedule',
      `Are you sure you want to delete the schedule for "${item.post_name || 'this job'}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await deleteAdminAdmitCardScheduleApi(item.id);
              if (res.success) {
                showAlert && showAlert({
                  type: 'success',
                  title: 'Deleted',
                  message: 'Schedule deleted successfully.',
                });
                if (editingId === item.id) {
                  handleCancelEdit();
                }
                loadData();
              } else {
                showAlert && showAlert({
                  type: 'error',
                  title: 'Delete Failed',
                  message: res.message || 'Could not delete schedule.',
                });
              }
            } catch (_err) {
              showAlert && showAlert({
                type: 'error',
                title: 'Error',
                message: 'Failed to delete schedule.',
              });
            }
          },
        },
      ]
    );
  };

  // Filter jobs for picker
  const filteredJobs = jobs.filter((j) => {
    const title = (j.post_name || j.title || '').toLowerCase();
    const code = (j.post_code || j.postCode || '').toLowerCase();
    const q = jobSearch.toLowerCase();
    return title.includes(q) || code.includes(q);
  });

  return (
    <View style={styles.container}>
      {/* Back button & Section Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={18} color="#0F766E" />
          <Text style={styles.backButtonText}>Back to Admin Utilities</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.titleWrap}>
        <Text style={styles.mainTitle}>Admit Card Schedule</Text>
        <Text style={styles.mainSubtitle}>
          Configure admit card download start and end dates for candidates
        </Text>
      </View>

      {/* TOP CARD: Add / Edit Admit Card Schedule */}
      <View style={styles.formCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderIcon}>
            <Ionicons name={editingId ? 'pencil' : 'calendar-sharp'} size={18} color="#00A389" />
          </View>
          <Text style={styles.cardTitle}>
            {editingId ? 'Edit Admit Card Schedule' : 'Add Admit Card Schedule'}
          </Text>
        </View>

        <View style={styles.cardBody}>
          {/* Job Dropdown Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Job <Text style={styles.requiredStar}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => setIsJobPickerVisible(true)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.dropdownBtnText,
                  !selectedJob && styles.dropdownBtnPlaceholder,
                ]}
                numberOfLines={1}
              >
                {selectedJob
                  ? `${selectedJob.post_name || selectedJob.title || 'Job'} (${selectedJob.post_code || selectedJob.postCode || ''})`
                  : 'Select'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Date Pickers Row */}
          <View style={styles.dateRow}>
            {/* Start Date */}
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>
                Start Date <Text style={styles.requiredStar}>*</Text>
              </Text>
              <TouchableOpacity
                style={styles.datePickerBtn}
                onPress={() => setDatePickerTarget('start')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.datePickerBtnText,
                    !startDate && styles.datePickerBtnPlaceholder,
                  ]}
                >
                  {startDate || 'dd-mm-yyyy'}
                </Text>
                <Ionicons name="calendar-outline" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* End Date */}
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>
                End Date <Text style={styles.requiredStar}>*</Text>
              </Text>
              <TouchableOpacity
                style={styles.datePickerBtn}
                onPress={() => setDatePickerTarget('end')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.datePickerBtnText,
                    !endDate && styles.datePickerBtnPlaceholder,
                  ]}
                >
                  {endDate || 'dd-mm-yyyy'}
                </Text>
                <Ionicons name="calendar-outline" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Buttons Row */}
          <View style={styles.actionRow}>
            {editingId && (
              <TouchableOpacity
                style={styles.cancelEditBtn}
                onPress={handleCancelEdit}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelEditBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.btnDisabled]}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>
                  {editingId ? 'Update' : 'Save'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* BOTTOM CARD: Admit Card Schedule List */}
      <View style={styles.listCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderIcon}>
            <Ionicons name="list" size={18} color="#00A389" />
          </View>
          <Text style={styles.cardTitle}>Admit Card Schedule List</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{schedules.length}</Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color="#00A389" />
            <Text style={styles.loadingText}>Loading schedules...</Text>
          </View>
        ) : schedules.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="calendar-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Schedules Configured</Text>
            <Text style={styles.emptySubtitle}>
              Select a job above and assign Start & End dates for Admit Card downloads.
            </Text>
          </View>
        ) : (
          <View style={styles.tableWrap}>
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.thCell, styles.colIndex]}>#</Text>
              <Text style={[styles.thCell, styles.colJob]}>Job</Text>
              <Text style={[styles.thCell, styles.colDate]}>Start Date</Text>
              <Text style={[styles.thCell, styles.colDate]}>End Date</Text>
              <Text style={[styles.thCell, styles.colAction]}>Action</Text>
            </View>

            {/* Rows */}
            {schedules.map((item, idx) => (
              <View
                key={String(item.id || idx)}
                style={[
                  styles.tableBodyRow,
                  idx % 2 === 1 && styles.tableBodyRowAlt,
                  editingId === item.id && styles.tableBodyRowSelected,
                ]}
              >
                <Text style={[styles.tdCell, styles.colIndex]}>{idx + 1}</Text>

                <View style={styles.colJob}>
                  <Text style={styles.jobNameText} numberOfLines={2}>
                    {item.post_name || `Job #${item.job_id}`}
                    {item.post_code ? ` (${item.post_code})` : ''}
                  </Text>
                </View>

                <Text style={[styles.tdCell, styles.colDate]}>
                  {item.start_date || '—'}
                </Text>

                <Text style={[styles.tdCell, styles.colDate]}>
                  {item.end_date || '—'}
                </Text>

                <View style={[styles.actionCellWrap, styles.colAction]}>
                  <TouchableOpacity
                    style={styles.tableEditBtn}
                    onPress={() => handleStartEdit(item)}
                    activeOpacity={0.7}
                  >
                    <Feather name="edit" size={14} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.tableDeleteBtn}
                    onPress={() => handleDelete(item)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash-outline" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Date Picker Modal (reusable for Start Date & End Date) */}
      <ExamDateTimePickerModal
        visible={datePickerTarget !== null}
        mode="date"
        dateFormat="YYYY-MM-DD"
        initialValue={datePickerTarget === 'start' ? startDate : endDate}
        title={datePickerTarget === 'start' ? 'Select Start Date' : 'Select End Date'}
        onSelect={(val) => {
          if (datePickerTarget === 'start') {
            setStartDate(val);
          } else if (datePickerTarget === 'end') {
            setEndDate(val);
          }
          setDatePickerTarget(null);
        }}
        onClose={() => setDatePickerTarget(null)}
      />

      {/* Job Picker Modal */}
      <Modal
        visible={isJobPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsJobPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Select Job</Text>
              <TouchableOpacity
                onPress={() => setIsJobPickerVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={18} color="#94A3B8" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search job or post code..."
                placeholderTextColor="#94A3B8"
                value={jobSearch}
                onChangeText={setJobSearch}
              />
              {jobSearch ? (
                <TouchableOpacity onPress={() => setJobSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Job List */}
            <FlatList
              data={filteredJobs}
              keyExtractor={(item, index) => String(item.id || item.dbId || index)}
              renderItem={({ item }) => {
                const isSelected =
                  selectedJob &&
                  String(selectedJob.id || selectedJob.dbId) ===
                    String(item.id || item.dbId);
                const title = item.post_name || item.title || 'Recruitment Job';
                const code = item.post_code || item.postCode || '';

                return (
                  <TouchableOpacity
                    style={[styles.jobOptionItem, isSelected && styles.jobOptionItemSelected]}
                    onPress={() => {
                      setSelectedJob(item);
                      setIsJobPickerVisible(false);
                      setJobSearch('');
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.jobOptionTitle, isSelected && styles.jobOptionTitleSelected]}>
                        {title}
                      </Text>
                      {code ? (
                        <Text style={styles.jobOptionCode}>Post Code: {code}</Text>
                      ) : null}
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color="#00A389" />
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.modalEmptyWrap}>
                  <Text style={styles.modalEmptyText}>No matching jobs found</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 36,
  },
  headerRow: {
    marginBottom: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDFA',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 6,
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  titleWrap: {
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  mainSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 3,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FAFAFA',
  },
  cardHeaderIcon: {
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  countBadge: {
    backgroundColor: '#E6FFFA',
    borderWidth: 1,
    borderColor: '#00A389',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00A389',
  },
  cardBody: {
    padding: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  requiredStar: {
    color: '#EF4444',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownBtnText: {
    fontSize: 14,
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
  },
  dropdownBtnPlaceholder: {
    color: '#94A3B8',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  datePickerBtnText: {
    fontSize: 13,
    color: '#0F172A',
  },
  datePickerBtnPlaceholder: {
    color: '#94A3B8',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
    gap: 10,
  },
  cancelEditBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  cancelEditBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  saveBtn: {
    backgroundColor: '#00A389',
    paddingHorizontal: 28,
    paddingVertical: 11,
    borderRadius: 8,
    minWidth: 90,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  loaderWrap: {
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },
  emptyWrap: {
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
  tableWrap: {
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  thCell: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textAlign: 'left',
  },
  colIndex: {
    width: 28,
  },
  colJob: {
    flex: 2,
    paddingRight: 6,
  },
  colDate: {
    flex: 1.1,
    paddingRight: 4,
  },
  colAction: {
    width: 66,
  },
  tableBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 11,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  tableBodyRowAlt: {
    backgroundColor: '#FAFCFD',
  },
  tableBodyRowSelected: {
    backgroundColor: '#F0FDFA',
  },
  tdCell: {
    fontSize: 12,
    color: '#334155',
  },
  jobNameText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  actionCellWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tableEditBtn: {
    backgroundColor: '#00A389',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableDeleteBtn: {
    backgroundColor: '#EF4444',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    width: '100%',
    maxHeight: '75%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    margin: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  jobOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  jobOptionItemSelected: {
    backgroundColor: '#F0FDFA',
  },
  jobOptionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  jobOptionTitleSelected: {
    color: '#00A389',
  },
  jobOptionCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  modalEmptyWrap: {
    padding: 30,
    alignItems: 'center',
  },
  modalEmptyText: {
    fontSize: 13,
    color: '#94A3B8',
  },
});
