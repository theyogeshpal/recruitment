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
import {
  adminChangeVenueApi,
  getAdminJobsApi,
  getAdminVenuesApi,
  getAdminExamDetailsListApi,
} from '../services/api';
import ExamDateTimePickerModal from './ExamDateTimePickerModal';

export default function AdminChangeVenueSection({
  showAlert,
  onBack,
  onVenueUpdated,
  jobs: initialJobs = [],
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [venues, setVenues] = useState([]);
  const [examSchedules, setExamSchedules] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Form states
  const [selectedJob, setSelectedJob] = useState(null);
  const [examDateTime, setExamDateTime] = useState('');
  const [selectedNewVenue, setSelectedNewVenue] = useState(null);
  const [currentVenueName, setCurrentVenueName] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Modals
  const [isJobPickerVisible, setIsJobPickerVisible] = useState(false);
  const [isVenuePickerVisible, setIsVenuePickerVisible] = useState(false);
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [jobSearch, setJobSearch] = useState('');
  const [venueSearch, setVenueSearch] = useState('');

  // Initial load
  useEffect(() => {
    let active = true;

    async function loadResources() {
      try {
        const [jobsRes, venuesRes, examRes] = await Promise.all([
          initialJobs && initialJobs.length > 0 ? { success: true, jobs: initialJobs } : getAdminJobsApi(),
          getAdminVenuesApi(),
          getAdminExamDetailsListApi(),
        ]);

        if (active) {
          if (jobsRes.success && Array.isArray(jobsRes.jobs)) {
            setJobs(jobsRes.jobs);
          }
          if (venuesRes.success && Array.isArray(venuesRes.venues)) {
            setVenues(venuesRes.venues);
          }
          if (examRes.success && Array.isArray(examRes.examDetails)) {
            setExamSchedules(examRes.examDetails);
          }
          setIsLoadingData(false);
        }
      } catch (_err) {
        if (active) {
          setIsLoadingData(false);
        }
      }
    }

    loadResources();

    return () => {
      active = false;
    };
  }, [initialJobs]);

  // When job is selected, auto-populate current exam date & current venue
  const handleSelectJob = (job) => {
    setSelectedJob(job);
    setIsJobPickerVisible(false);
    setJobSearch('');

    const jId = String(job.id || job.dbId || job.job_id);

    // Find in exam details
    const matchedExam = examSchedules.find(
      (e) => String(e.jobId || e.job_id) === jId
    );

    if (matchedExam) {
      if (matchedExam.examDate) {
        setExamDateTime(matchedExam.examDate);
      }
      if (matchedExam.venue) {
        setCurrentVenueName(matchedExam.venue);
      }
    } else if (job.tentative_date || job.exam_date) {
      setExamDateTime(job.tentative_date || job.exam_date);
    }
  };

  // Handle Venue update submission
  const handleUpdateVenue = async () => {
    if (!selectedJob) {
      Alert.alert('Required Field', 'Please select a job.');
      return;
    }

    if (!selectedNewVenue) {
      Alert.alert('Required Field', 'Please select the New Venue.');
      return;
    }

    const jobId = selectedJob.id || selectedJob.dbId || selectedJob.job_id;
    const newVenueId = selectedNewVenue.id || selectedNewVenue.venue_id;

    setIsUpdating(true);
    try {
      const res = await adminChangeVenueApi(jobId, newVenueId, examDateTime);

      if (res.success) {
        showAlert && showAlert({
          type: 'success',
          title: 'Venue Updated',
          message: res.message || `Exam venue changed to ${selectedNewVenue.name}`,
        });

        setCurrentVenueName(selectedNewVenue.name);
        setSelectedNewVenue(null);

        onVenueUpdated && onVenueUpdated();
      } else {
        showAlert && showAlert({
          type: 'error',
          title: 'Update Failed',
          message: res.message || 'Could not update venue.',
        });
      }
    } catch (_err) {
      showAlert && showAlert({
        type: 'error',
        title: 'Error',
        message: 'Network error while updating venue.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  // Filter jobs for picker
  const filteredJobs = jobs.filter((j) => {
    const title = (j.post_name || j.title || '').toLowerCase();
    const code = (j.post_code || j.postCode || '').toLowerCase();
    const q = jobSearch.toLowerCase();
    return title.includes(q) || code.includes(q);
  });

  // Filter venues for picker
  const filteredVenues = venues.filter((v) => {
    const name = (v.name || v.venue_name || '').toLowerCase();
    const address = (v.address || v.center || '').toLowerCase();
    const q = venueSearch.toLowerCase();
    return name.includes(q) || address.includes(q);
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
        <Text style={styles.mainTitle}>Change Venue</Text>
        <Text style={styles.mainSubtitle}>
          Update examination center and venue for scheduled tests and allotted candidates
        </Text>
      </View>

      {/* Main Form Card matching web portal layout */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="business" size={18} color="#00A389" style={{ marginRight: 8 }} />
            <Text style={styles.cardTitle}>Change Venue</Text>
          </View>

          <TouchableOpacity
            style={[styles.topUpdateBtn, isUpdating && styles.btnDisabled]}
            onPress={handleUpdateVenue}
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
          {isLoadingData ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="small" color="#00A389" />
              <Text style={styles.loaderText}>Loading jobs & venues...</Text>
            </View>
          ) : (
            <>
              {/* Field 1: Job Selector */}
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

              {/* Current Venue Info Badge if available */}
              {currentVenueName ? (
                <View style={styles.currentVenueBadge}>
                  <Ionicons name="location-outline" size={15} color="#0D9488" />
                  <Text style={styles.currentVenueText}>
                    Current Assigned Venue: <Text style={{ fontWeight: '700' }}>{currentVenueName}</Text>
                  </Text>
                </View>
              ) : null}

              {/* Field 2: Exam Date Time */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Exam Date Time</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setIsDatePickerVisible(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownBtnText,
                      !examDateTime && styles.dropdownBtnPlaceholder,
                    ]}
                  >
                    {examDateTime || 'dd-mm-yyyy --:--'}
                  </Text>
                  <Ionicons name="calendar-outline" size={18} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Field 3: New Venue Selector */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  New Venue <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setIsVenuePickerVisible(true)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dropdownBtnText,
                      !selectedNewVenue && styles.dropdownBtnPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {selectedNewVenue
                      ? `${selectedNewVenue.name || selectedNewVenue.venue_name}${selectedNewVenue.address ? ` - ${selectedNewVenue.address}` : ''}`
                      : 'Select'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#64748B" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Date Time Picker Modal */}
      <ExamDateTimePickerModal
        visible={isDatePickerVisible}
        mode="datetime"
        initialValue={examDateTime}
        title="Select Exam Date & Time"
        onSelect={(val) => {
          setExamDateTime(val);
          setIsDatePickerVisible(false);
        }}
        onClose={() => setIsDatePickerVisible(false)}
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
                    onPress={() => handleSelectJob(item)}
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

      {/* Venue Picker Modal */}
      <Modal
        visible={isVenuePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsVenuePickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderTitle}>Select New Venue</Text>
              <TouchableOpacity
                onPress={() => setIsVenuePickerVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={18} color="#94A3B8" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search venue name or location..."
                placeholderTextColor="#94A3B8"
                value={venueSearch}
                onChangeText={setVenueSearch}
              />
              {venueSearch ? (
                <TouchableOpacity onPress={() => setVenueSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={filteredVenues}
              keyExtractor={(item, index) => String(item.id || item.venue_id || index)}
              renderItem={({ item }) => {
                const isSelected =
                  selectedNewVenue &&
                  String(selectedNewVenue.id || selectedNewVenue.venue_id) ===
                    String(item.id || item.venue_id);
                const name = item.name || item.venue_name || 'Examination Center';
                const addr = item.address || item.center || '';
                const capacity = item.capacity ? `Capacity: ${item.capacity}` : '';

                return (
                  <TouchableOpacity
                    style={[styles.optionItem, isSelected && styles.optionItemSelected]}
                    onPress={() => {
                      setSelectedNewVenue(item);
                      setIsVenuePickerVisible(false);
                      setVenueSearch('');
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTitle, isSelected && styles.optionTitleSelected]}>
                        {name}
                      </Text>
                      {addr ? <Text style={styles.optionSub}>{addr}</Text> : null}
                      {capacity ? (
                        <Text style={[styles.optionSub, { color: '#0D9488', marginTop: 1 }]}>
                          {capacity}
                        </Text>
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
                  <Text style={styles.modalEmptyText}>No venues found</Text>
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
  currentVenueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
    gap: 6,
  },
  currentVenueText: {
    fontSize: 12,
    color: '#0F766E',
    flex: 1,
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
