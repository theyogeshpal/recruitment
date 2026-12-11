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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminRemoveRollNumbersApi, getAdminJobsApi } from '../services/api';

export default function AdminRemoveRollNumberSection({
  showAlert,
  onBack,
  onRollNumbersRemoved,
  jobs: initialJobs = [],
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [isLoadingJobs, setIsLoadingJobs] = useState(initialJobs.length === 0);
  const [selectedJob, setSelectedJob] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Job Search Modal
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [jobSearch, setJobSearch] = useState('');

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      if (initialJobs && initialJobs.length > 0) {
        setJobs(initialJobs);
        setIsLoadingJobs(false);
        return;
      }

      try {
        const res = await getAdminJobsApi();
        if (active && res.success && Array.isArray(res.jobs)) {
          setJobs(res.jobs);
        }
      } catch (_err) {
        // Fallback to initial
      } finally {
        if (active) {
          setIsLoadingJobs(false);
        }
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, [initialJobs]);

  const handleUpdate = () => {
    if (!selectedJob) {
      Alert.alert('Required Field', 'Please select a job.');
      return;
    }

    const jobTitle = selectedJob.post_name || selectedJob.title || 'this job';
    const jobId = selectedJob.id || selectedJob.dbId || selectedJob.job_id;

    Alert.alert(
      'Confirm Remove Roll Numbers',
      `Are you sure you want to remove all allotted roll numbers, venues, and exam schedules for "${jobTitle}"?\n\nThis will reset candidates back to unallocated state.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Remove',
          style: 'destructive',
          onPress: async () => {
            setIsUpdating(true);
            try {
              const res = await adminRemoveRollNumbersApi(jobId);

              if (res.success) {
                showAlert && showAlert({
                  type: 'success',
                  title: 'Roll Numbers Removed',
                  message: res.message || `Roll numbers and exam schedule removed for ${jobTitle}.`,
                });

                setSelectedJob(null);
                onRollNumbersRemoved && onRollNumbersRemoved();
              } else {
                showAlert && showAlert({
                  type: 'error',
                  title: 'Action Failed',
                  message: res.message || 'Could not remove roll numbers.',
                });
              }
            } catch (_err) {
              showAlert && showAlert({
                type: 'error',
                title: 'Error',
                message: 'Network issue while removing roll numbers.',
              });
            } finally {
              setIsUpdating(false);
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
        <Text style={styles.mainTitle}>Remove Roll Number</Text>
        <Text style={styles.mainSubtitle}>
          Reset candidate roll numbers, allotted examination venues, and exam details for a job
        </Text>
      </View>

      {/* Main Form Card matching web portal layout */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="trash-bin-outline" size={18} color="#00A389" style={{ marginRight: 8 }} />
            <Text style={styles.cardTitle}>Remove Roll Number</Text>
          </View>

          <TouchableOpacity
            style={[styles.topUpdateBtn, isUpdating && styles.btnDisabled]}
            onPress={handleUpdate}
            disabled={isUpdating}
            activeOpacity={0.8}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.topUpdateBtnText}>Update</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.cardBody}>
          {isLoadingJobs ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="small" color="#00A389" />
              <Text style={styles.loaderText}>Loading jobs...</Text>
            </View>
          ) : (
            <>
              {/* Job Field */}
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

              {/* Selected Job Detail Card */}
              {selectedJob ? (
                <View style={styles.jobInfoCard}>
                  <View style={styles.jobInfoRow}>
                    <Text style={styles.jobInfoLabel}>Selected Post:</Text>
                    <Text style={styles.jobInfoValue}>{selectedJob.post_name || selectedJob.title}</Text>
                  </View>
                  {selectedJob.post_code ? (
                    <View style={styles.jobInfoRow}>
                      <Text style={styles.jobInfoLabel}>Post Code:</Text>
                      <Text style={styles.jobInfoValue}>{selectedJob.post_code}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Warning Notice Box */}
              <View style={styles.warningBox}>
                <Ionicons name="warning-outline" size={18} color="#D97706" style={{ marginTop: 1 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.warningTitle}>Important Note:</Text>
                  <Text style={styles.warningText}>
                    Clicking Update will remove all generated Roll Numbers, allocated Venues, and Exam Schedules for the selected job. Candidates will need roll numbers regenerated before admit cards can be downloaded.
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>
      </View>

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
                    style={[styles.optionItem, isSelected && styles.optionItemSelected]}
                    onPress={() => {
                      setSelectedJob(item);
                      setIsJobPickerVisible(false);
                      setJobSearch('');
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTitle, isSelected && styles.optionTitleSelected]}>
                        {title}
                      </Text>
                      {code ? (
                        <Text style={styles.optionSub}>Post Code: {code}</Text>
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
  card: {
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FAFAFA',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  topUpdateBtn: {
    backgroundColor: '#00A389',
    paddingHorizontal: 22,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 84,
  },
  topUpdateBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  cardBody: {
    padding: 16,
  },
  loaderWrap: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loaderText: {
    fontSize: 13,
    color: '#64748B',
  },
  inputGroup: {
    marginBottom: 16,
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
  jobInfoCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  jobInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  jobInfoLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  jobInfoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 2,
  },
  warningText: {
    fontSize: 12,
    color: '#B45309',
    lineHeight: 17,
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
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  optionItemSelected: {
    backgroundColor: '#F0FDFA',
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  optionTitleSelected: {
    color: '#00A389',
  },
  optionSub: {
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
