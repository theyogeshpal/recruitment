import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  FlatList,
  TextInput,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { adminChangeExamDateApi, getAdminJobsApi, getAdminExamDetailsListApi } from '../services/api';
import ExamDateTimePickerModal from './ExamDateTimePickerModal';

export default function AdminChangeExamDateSection({
  showAlert,
  onBack,
  onExamDateUpdated,
  jobs: initialJobs = [],
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [examSchedules, setExamSchedules] = useState([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(initialJobs.length === 0);

  // Form states
  const [selectedJob, setSelectedJob] = useState(null);
  const [previousExamDateTime, setPreviousExamDateTime] = useState('');
  const [newExamDateTime, setNewExamDateTime] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Modals
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [jobSearch, setJobSearch] = useState('');
  const [activePickerTarget, setActivePickerTarget] = useState(null); // 'prev' | 'new' | null

  useEffect(() => {
    async function loadData() {
      if (initialJobs && initialJobs.length > 0) {
        setJobs(initialJobs);
      }
      try {
        const [jobsRes, examRes] = await Promise.all([
          typeof getAdminJobsApi === 'function' ? getAdminJobsApi() : Promise.resolve({ jobs: [] }),
          typeof getAdminExamDetailsListApi === 'function'
            ? getAdminExamDetailsListApi()
            : Promise.resolve({ exam_details: [] }),
        ]);

        if (jobsRes?.success && Array.isArray(jobsRes.jobs) && jobsRes.jobs.length > 0) {
          setJobs(jobsRes.jobs);
        }
        if (examRes?.success && Array.isArray(examRes.exam_details)) {
          setExamSchedules(examRes.exam_details);
        }
      } catch (err) {
        console.warn('Error loading exam change data:', err);
      } finally {
        setIsLoadingJobs(false);
      }
    }
    loadData();
  }, [initialJobs]);

  // When a job is chosen, auto-fill existing previous exam date if found
  const handleSelectJob = (job) => {
    setSelectedJob(job);
    setIsJobPickerVisible(false);
    setJobSearch('');

    // Check if there is an existing exam schedule for this job
    const matchingSchedule = examSchedules.find(
      (s) => String(s.job_id) === String(job.id) || String(s.job_id) === String(job.dbId)
    );

    if (matchingSchedule && matchingSchedule.exam_date) {
      setPreviousExamDateTime(matchingSchedule.exam_date);
    } else if (job.tentative_date) {
      setPreviousExamDateTime(job.tentative_date);
    } else {
      setPreviousExamDateTime('');
    }
  };

  const handleUpdate = async () => {
    if (!selectedJob) {
      showAlert({
        type: 'warning',
        title: 'Job Required',
        message: 'Please select a job post to change its exam date.',
      });
      return;
    }

    if (!newExamDateTime) {
      showAlert({
        type: 'warning',
        title: 'New Date Required',
        message: 'Please select the new exam date and time.',
      });
      return;
    }

    setIsUpdating(true);
    try {
      const jobId = selectedJob.dbId || selectedJob.id;
      const res = await adminChangeExamDateApi(jobId, newExamDateTime, previousExamDateTime);

      if (res.success) {
        showAlert({
          type: 'success',
          title: 'Exam Date Updated',
          message: res.message || `Exam date for ${selectedJob.post_name || selectedJob.title} has been updated.`,
        });

        // Update local state
        setPreviousExamDateTime(newExamDateTime);
        setNewExamDateTime('');

        if (onExamDateUpdated) {
          onExamDateUpdated();
        }
        return;
      }

      showAlert({
        type: 'error',
        title: 'Update Failed',
        message: res.message || 'Unable to update exam date. Please try again.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredJobs = jobs.filter((j) => {
    if (!jobSearch.trim()) return true;
    const q = jobSearch.toLowerCase();
    const title = (j.post_name || j.title || '').toLowerCase();
    const code = String(j.post_code || '').toLowerCase();
    const advt = String(j.advertisement_no || j.advt_no || '').toLowerCase();
    return title.includes(q) || code.includes(q) || advt.includes(q);
  });

  return (
    <View style={styles.container}>
      {/* Back button when opened from utilities list */}
      {onBack && (
        <TouchableOpacity
          onPress={onBack}
          style={styles.backBtnRow}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color="#0F766E" />
          <Text style={styles.backBtnText}>Back to Admin Utilities</Text>
        </TouchableOpacity>
      )}

      {/* Main Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons name="calendar-sync-outline" size={22} color="#0D9488" />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.cardTitle}>Change Exam Date</Text>
              <Text style={styles.cardSubtitle}>
                Reschedule exam date & time for registered candidates
              </Text>
            </View>
          </View>

          {/* Top-Right Update Button matching web portal */}
          <TouchableOpacity
            style={[styles.topUpdateBtn, isUpdating && { opacity: 0.8 }]}
            onPress={handleUpdate}
            disabled={isUpdating}
            activeOpacity={0.85}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.topUpdateBtnText}>Update</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* Form Fields */}
        <View style={styles.formContainer}>
          {/* 1. Job Dropdown */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Job</Text>
            <TouchableOpacity
              style={styles.pickerSelector}
              onPress={() => setIsJobPickerVisible(true)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.pickerSelectorText,
                  !selectedJob && styles.pickerSelectorPlaceholder,
                ]}
                numberOfLines={1}
              >
                {selectedJob
                  ? `${selectedJob.post_name || selectedJob.title} (Code: ${selectedJob.post_code || 'N/A'})`
                  : 'Select'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* 2. Previous Exam Date Time */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Previous Exam Date Time</Text>
            <TouchableOpacity
              style={styles.datePickerInput}
              onPress={() => setActivePickerTarget('prev')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.dateInputText,
                  !previousExamDateTime && styles.dateInputPlaceholder,
                ]}
              >
                {previousExamDateTime || 'dd-mm-yyyy --:--'}
              </Text>
              <Ionicons name="calendar-outline" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* 3. New Exam Date Time */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>New Exam Date Time</Text>
            <TouchableOpacity
              style={[
                styles.datePickerInput,
                newExamDateTime ? styles.datePickerInputActive : null,
              ]}
              onPress={() => setActivePickerTarget('new')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.dateInputText,
                  !newExamDateTime && styles.dateInputPlaceholder,
                  newExamDateTime ? { color: '#0F766E', fontWeight: '700' } : null,
                ]}
              >
                {newExamDateTime || 'dd-mm-yyyy --:--'}
              </Text>
              <Ionicons
                name="calendar-outline"
                size={18}
                color={newExamDateTime ? '#0F766E' : '#64748B'}
              />
            </TouchableOpacity>
          </View>

          {/* Bottom Primary Update Button */}
          <TouchableOpacity
            style={[styles.bottomSaveBtn, isUpdating && { opacity: 0.8 }]}
            onPress={handleUpdate}
            disabled={isUpdating}
            activeOpacity={0.85}
          >
            {isUpdating ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.bottomSaveBtnText}>Updating Exam Date...</Text>
              </>
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={19} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.bottomSaveBtnText}>Update Exam Schedule</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Security Help Note */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={18} color="#0D9488" style={{ marginTop: 2 }} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.infoBoxTitle}>Examination Reschedule Notice</Text>
            <Text style={styles.infoBoxText}>
              Updating the exam date applies across the applicant database and admit card scheduling modules. Candidates will view the updated examination schedule in their portal and admit card.
            </Text>
          </View>
        </View>
      </View>

      {/* Job Selection Modal */}
      <Modal
        visible={isJobPickerVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsJobPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Recruitment Job</Text>
              <TouchableOpacity onPress={() => setIsJobPickerVisible(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.modalSearchBox}>
              <Feather name="search" size={16} color="#94A3B8" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search by post name or code..."
                placeholderTextColor="#94A3B8"
                value={jobSearch}
                onChangeText={setJobSearch}
                autoFocus={false}
              />
              {jobSearch.length > 0 && (
                <TouchableOpacity onPress={() => setJobSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            {/* Job List */}
            {isLoadingJobs ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#0D9488" />
                <Text style={{ marginTop: 12, color: '#64748B', fontSize: 13 }}>Loading jobs...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredJobs}
                keyExtractor={(item) => String(item.id || item.dbId)}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const isSelected = selectedJob && (selectedJob.id === item.id || selectedJob.dbId === item.id);
                  return (
                    <TouchableOpacity
                      style={[styles.jobOptionItem, isSelected && styles.jobOptionItemSelected]}
                      onPress={() => handleSelectJob(item)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.jobOptionTitle, isSelected && styles.jobOptionTitleSelected]}>
                          {item.post_name || item.title}
                        </Text>
                        <Text style={styles.jobOptionSubtitle}>
                          Post Code: {item.post_code || 'N/A'} • Advt: {item.advt_no || item.advertisement_no || 'N/A'}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color="#0D9488" />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={{ padding: 30, alignItems: 'center' }}>
                    <Text style={{ color: '#94A3B8', fontSize: 13 }}>No matching recruitment jobs found</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Date & Time Picker Modal */}
      <ExamDateTimePickerModal
        visible={activePickerTarget !== null}
        onClose={() => setActivePickerTarget(null)}
        initialValue={activePickerTarget === 'prev' ? previousExamDateTime : newExamDateTime}
        title={activePickerTarget === 'prev' ? 'Select Previous Exam Date & Time' : 'Select New Exam Date & Time'}
        onSelect={(val) => {
          if (activePickerTarget === 'prev') {
            setPreviousExamDateTime(val);
          } else {
            setNewExamDateTime(val);
          }
          setActivePickerTarget(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  backBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  pathBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 12,
    gap: 6,
  },
  pathBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  topUpdateBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 2,
  },
  topUpdateBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 18,
  },
  formContainer: {
    gap: 16,
  },
  fieldGroup: {
    marginBottom: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  pickerSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  pickerSelectorText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  pickerSelectorPlaceholder: {
    color: '#94A3B8',
    fontWeight: '400',
  },
  datePickerInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  datePickerInputActive: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  dateInputText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '600',
  },
  dateInputPlaceholder: {
    color: '#94A3B8',
    fontWeight: '400',
  },
  bottomSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D9488',
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  bottomSaveBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: 12,
    padding: 14,
    marginTop: 22,
  },
  infoBoxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
    marginBottom: 2,
  },
  infoBoxText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 17,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 14,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    marginLeft: 8,
  },
  jobOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  jobOptionItemSelected: {
    backgroundColor: '#F0FDFA',
    borderRadius: 10,
  },
  jobOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  jobOptionTitleSelected: {
    color: '#0D9488',
  },
  jobOptionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
});
