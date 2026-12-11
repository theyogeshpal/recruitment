import React, { useState, useMemo, useEffect } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

// 26 Reservation Categories as seen in Portal Database / Web UI
const ALL_CATEGORIES = [
  'General',
  'Economically Weaker Section (EWS)',
  'General (Son of Ex-Serviceman and has own request)',
  'Reserved Category Candidate of other state',
  'General (UR) of HP',
  'General (Persons with Disabilities) of HP',
  'Scheduled Caste of HP',
  'Scheduled Tribe of HP',
  'Other Backward Class of HP',
  'Scheduled Caste (UR) of HP',
  'Scheduled Tribe (UR) of HP',
  'Other Backward Class (UR) of HP',
  'SC (ESM) released on their own request',
  'ST (ESM) released on their own request',
  'OBC (ESM) released on their own request',
  'SC (Persons with Disabilities) of HP',
  'ST (Persons with Disabilities) of HP',
  'OBC (Persons with Disabilities) of HP',
  'General (ESM) of HP',
  'SC (ESM) of HP',
  'ST (ESM) of HP',
  'OBC (ESM) of HP',
  'General (Visually Impaired) of HP',
  'SC (Visually Impaired) of HP',
  'ST (Visually Impaired) of HP',
  'OBC (Visually Impaired) of HP',
];

const ACADEMIC_LEVELS = [
  { id: '8th', label: '8th Pass' },
  { id: 'Matric', label: 'Matric (10th)' },
  { id: '+2', label: '+2 (12th)' },
  { id: 'Graduation', label: 'Graduation' },
  { id: 'Post Graduation', label: 'Post Graduation' },
  { id: 'Diploma', label: 'Diploma' },
  { id: 'Ph.D', label: 'Ph.D' },
];

const GENDER_OPTIONS = [
  { id: 'Male', label: 'Male', icon: 'male' },
  { id: 'Female', label: 'Female', icon: 'female' },
  { id: 'Transgender', label: 'Transgender', icon: 'transgender' },
];

export default function AdminJobModal({
  visible,
  jobToEdit,
  onClose,
  onSaveJob,
  showAlert,
}) {
  const isEditing = Boolean(jobToEdit);
  const [activeStep, setActiveStep] = useState(1); // 1: Details, 2: Schedule, 3: Eligibility

  // SECTION 1: Add Job Fields
  const [advtNo, setAdvtNo] = useState(jobToEdit?.advertisementNo || '');
  const [postCode, setPostCode] = useState(
    jobToEdit ? String(jobToEdit.postCode || '') : ''
  );
  const [postName, setPostName] = useState(jobToEdit?.title || '');
  const [noOfPost, setNoOfPost] = useState(
    jobToEdit ? String(jobToEdit.noOfPost || '') : ''
  );
  const [salary, setSalary] = useState(jobToEdit?.salary || '');
  const [experienceRequired, setExperienceRequired] = useState(
    jobToEdit?.experience || 'No'
  );
  const [casteCertificate, setCasteCertificate] = useState(
    jobToEdit?.caste_cert || 'No'
  );
  const [drivingLicense, setDrivingLicense] = useState(
    jobToEdit?.driving_license || 'No'
  );
  const [notificationPdfName, setNotificationPdfName] = useState(
    jobToEdit?.pdfUrl || ''
  );

  // SECTION 2: Dates & Schedule
  const [startDate, setStartDate] = useState(jobToEdit?.startDate || '');
  const [endDate, setEndDate] = useState(jobToEdit?.endDate || '');
  const [startAdmitDate, setStartAdmitDate] = useState(
    jobToEdit?.admit_card_date || ''
  );
  const [endAdmitDate, setEndAdmitDate] = useState(
    jobToEdit?.end_admit_card_date || ''
  );
  const [examDateTime, setExamDateTime] = useState(
    jobToEdit?.tentative_date || ''
  );

  // SECTION 3: Eligibility & Relaxation
  const [ageAsOn, setAgeAsOn] = useState(jobToEdit?.age_as_on || '');
  const [minAge, setMinAge] = useState(
    jobToEdit ? String(jobToEdit.minAge || '') : ''
  );
  const [maxAge, setMaxAge] = useState(
    jobToEdit ? String(jobToEdit.maxAge || '') : ''
  );
  const [selectedAcademics, setSelectedAcademics] = useState(
    jobToEdit?.academics ? jobToEdit.academics.split(', ') : []
  );
  const [genderOption, setGenderOption] = useState(
    jobToEdit?.gender ? jobToEdit.gender.split(', ') : ['Male', 'Female']
  );
  const [selectedCategories, setSelectedCategories] = useState(
    jobToEdit?.org_category || []
  );

  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  const [ageRelaxCategories, setAgeRelaxCategories] = useState(
    jobToEdit?.age_relaxation_category || []
  );
  const [ageRelaxYears, setAgeRelaxYears] = useState(
    jobToEdit?.age_relaxation_years || ''
  );
  const [isCatExpanded, setIsCatExpanded] = useState(true);
  const [isRelaxCatExpanded, setIsRelaxCatExpanded] = useState(true);

  // Sync state when modal is shown or jobToEdit changes
  useEffect(() => {
    if (visible) {
      if (jobToEdit) {
        setAdvtNo(jobToEdit.advertisementNo || '');
        setPostCode(String(jobToEdit.postCode || ''));
        setPostName(jobToEdit.title || '');
        setNoOfPost(String(jobToEdit.noOfPost || ''));
        setSalary(jobToEdit.salary || '');
        setExperienceRequired(jobToEdit.experience || 'No');
        setCasteCertificate(jobToEdit.caste_cert || 'No');
        setDrivingLicense(jobToEdit.driving_license || 'No');
        setNotificationPdfName(jobToEdit.pdfUrl || '');
        setStartDate(jobToEdit.startDate || '');
        setEndDate(jobToEdit.endDate || '');
        setStartAdmitDate(jobToEdit.admit_card_date || '');
        setEndAdmitDate(jobToEdit.end_admit_card_date || '');
        setExamDateTime(jobToEdit.tentative_date || '');
        setAgeAsOn(jobToEdit.age_as_on || '');
        setMinAge(String(jobToEdit.minAge || ''));
        setMaxAge(String(jobToEdit.maxAge || ''));
        setSelectedAcademics(
          jobToEdit.academics ? jobToEdit.academics.split(', ') : []
        );
        setGenderOption(
          jobToEdit.gender ? jobToEdit.gender.split(', ') : ['Male', 'Female']
        );
        setSelectedCategories(
          Array.isArray(jobToEdit.org_category) ? jobToEdit.org_category : []
        );
        setAgeRelaxCategories(
          Array.isArray(jobToEdit.age_relaxation_category)
            ? jobToEdit.age_relaxation_category
            : []
        );
        setAgeRelaxYears(String(jobToEdit.age_relaxation_years || ''));
      } else {
        // Completely blank defaults for new job creation
        setAdvtNo('');
        setPostCode('');
        setPostName('');
        setNoOfPost('');
        setSalary('');
        setExperienceRequired('No');
        setCasteCertificate('No');
        setDrivingLicense('No');
        setNotificationPdfName('');
        setStartDate('');
        setEndDate('');
        setStartAdmitDate('');
        setEndAdmitDate('');
        setExamDateTime('');
        setAgeAsOn('');
        setMinAge('');
        setMaxAge('');
        setSelectedAcademics([]);
        setGenderOption(['Male', 'Female']);
        setSelectedCategories([]);
        setAgeRelaxCategories([]);
        setAgeRelaxYears('');
      }
      setCategorySearchQuery('');
      setActiveStep(1);
    }
  }, [visible, jobToEdit]);

  // Filtered categories for search
  const filteredCategories = useMemo(() => {
    if (!categorySearchQuery.trim()) return ALL_CATEGORIES;
    const q = categorySearchQuery.toLowerCase();
    return ALL_CATEGORIES.filter((c) => c.toLowerCase().includes(q));
  }, [categorySearchQuery]);

  const toggleAcademic = (id) => {
    setSelectedAcademics((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleGender = (g) => {
    setGenderOption((prev) =>
      prev.includes(g)
        ? prev.length > 1
          ? prev.filter((x) => x !== g)
          : prev
        : [...prev, g]
    );
  };

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]
    );
  };

  const toggleAgeRelaxCat = (cat) => {
    setAgeRelaxCategories((prev) =>
      prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]
    );
  };

  const selectOnlyHPCategories = () => {
    const hpList = ALL_CATEGORIES.filter((c) => c.includes('HP'));
    setSelectedCategories(hpList);
  };

  const selectOnlyESMCategories = () => {
    const esmList = ALL_CATEGORIES.filter(
      (c) => c.includes('ESM') || c.includes('Ex-Serviceman')
    );
    setSelectedCategories(esmList);
  };

  const handleSave = () => {
    if (!advtNo.trim()) {
      showAlert({
        type: 'warning',
        title: 'Advertisement No Required',
        message: 'Please enter the Advertisement Number (e.g. 03/2026).',
      });
      setActiveStep(1);
      return;
    }
    if (!postCode.trim()) {
      showAlert({
        type: 'warning',
        title: 'Post Code Required',
        message: 'Please enter the numeric Post Code.',
      });
      setActiveStep(1);
      return;
    }
    if (!postName.trim()) {
      showAlert({
        type: 'warning',
        title: 'Post Name Required',
        message: 'Please enter the title or name of the post.',
      });
      setActiveStep(1);
      return;
    }
    if (!startDate.trim() || !endDate.trim()) {
      showAlert({
        type: 'warning',
        title: 'Registration Dates Required',
        message: 'Please specify the Registration Start and End dates.',
      });
      setActiveStep(2);
      return;
    }
    if (selectedCategories.length === 0) {
      showAlert({
        type: 'warning',
        title: 'Category Required',
        message: 'Please select at least one reservation category eligible for this post.',
      });
      setActiveStep(3);
      return;
    }

    const payload = {
      id: jobToEdit?.id || `VAC-${postCode.trim()}`,
      dbId: jobToEdit?.dbId || Date.now(),
      title: postName.trim(),
      advertisementNo: advtNo.trim(),
      postCode: postCode.trim(),
      noOfPost: parseInt(noOfPost, 10) || 1,
      salary: salary.trim() || 'As per UHF rules',
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      admit_card_date: startAdmitDate.trim() || startDate.trim(),
      end_admit_card_date: endAdmitDate.trim() || endDate.trim(),
      tentative_date: examDateTime.trim() || 'TBA',
      experience: experienceRequired,
      caste_cert: casteCertificate,
      driving_license: drivingLicense,
      age_as_on: ageAsOn.trim(),
      minAge: parseInt(minAge, 10) || 18,
      maxAge: parseInt(maxAge, 10) || 45,
      gender: genderOption.join(', '),
      academics: selectedAcademics.join(', '),
      org_category: selectedCategories,
      age_relaxation_category: ageRelaxCategories,
      age_relaxation_years: ageRelaxYears,
      pdfUrl:
        notificationPdfName.trim() ||
        'https://www.yspuniversity.ac.in/rectt.uhf2025/public/uploads/notification.pdf',
      isPast: false,
      totalPaidApplicants: jobToEdit?.totalPaidApplicants ?? 0,
    };

    onSaveJob(payload);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalSafe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ==================================================== */}
        {/* TOP APP BAR                                         */}
        {/* ==================================================== */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.headerIconButton}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={22} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerMainTitle}>
              {isEditing ? 'Edit Vacancy Post' : 'Add New Job Vacancy'}
            </Text>
            <Text style={styles.headerSubTitle}>
              Recruitment Management System (RMS)
            </Text>
          </View>

          <TouchableOpacity
            style={styles.headerSaveAction}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
            <Text style={styles.headerSaveText}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* ==================================================== */}
        {/* STEP PROGRESS NAVIGATION TABS                        */}
        {/* ==================================================== */}
        <View style={styles.stepTabsContainer}>
          {[
            { step: 1, label: 'Post Details', icon: 'document-text-outline' },
            { step: 2, label: 'Schedule & Dates', icon: 'calendar-outline' },
            { step: 3, label: 'Eligibility & Rules', icon: 'school-outline' },
          ].map((tab) => {
            const isActive = activeStep === tab.step;
            const isDone = activeStep > tab.step;
            return (
              <TouchableOpacity
                key={tab.step}
                style={[
                  styles.stepTabItem,
                  isActive && styles.stepTabItemActive,
                ]}
                onPress={() => setActiveStep(tab.step)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.stepBadgeCircle,
                    isActive && styles.stepBadgeCircleActive,
                    isDone && styles.stepBadgeCircleDone,
                  ]}
                >
                  {isDone ? (
                    <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[
                        styles.stepBadgeNumber,
                        isActive && styles.stepBadgeNumberActive,
                      ]}
                    >
                      {tab.step}
                    </Text>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.stepTabLabel,
                    isActive && styles.stepTabLabelActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ==================================================== */}
        {/* FORM SCROLL CONTENT CONTAINER                       */}
        {/* ==================================================== */}
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ================================================= */}
          {/* STEP 1: POST DETAILS                              */}
          {/* ================================================= */}
          {activeStep === 1 && (
            <View>
              {/* Card 1: Core Post Information */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#EAF6EE' }]}>
                    <Ionicons name="briefcase-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Basic Job Information</Text>
                    <Text style={styles.cardSubtitle}>
                      Official advertisement identifiers & designations
                    </Text>
                  </View>
                </View>

                {/* Advt No & Post Code in Two Columns */}
                <View style={styles.gridTwo}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Advertisement No. <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="e.g. 03/2026"
                        placeholderTextColor="#94A3B8"
                        value={advtNo}
                        onChangeText={setAdvtNo}
                      />
                    </View>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Post Code <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="e.g. 821"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={postCode}
                        onChangeText={setPostCode}
                      />
                    </View>
                  </View>
                </View>

                {/* Post Name (Full Width) */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>
                    Post Name <Text style={styles.star}>*</Text>
                  </Text>
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="clipboard-outline"
                      size={18}
                      color="#64748B"
                      style={styles.fieldLeftIcon}
                    />
                    <TextInput
                      style={styles.nativeInput}
                      placeholder="e.g. Junior Office Assistant (IT)"
                      placeholderTextColor="#94A3B8"
                      value={postName}
                      onChangeText={setPostName}
                    />
                  </View>
                </View>

                {/* Number of Post & Salary */}
                <View style={styles.gridTwo}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Total Vacancies <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <Ionicons
                        name="people-outline"
                        size={17}
                        color="#64748B"
                        style={styles.fieldLeftIcon}
                      />
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="1"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={noOfPost}
                        onChangeText={setNoOfPost}
                      />
                    </View>
                  </View>

                  <View style={{ flex: 1.4 }}>
                    <Text style={styles.label}>
                      Pay Scale / Salary <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="e.g. ₹18,000 - ₹56,900"
                        placeholderTextColor="#94A3B8"
                        value={salary}
                        onChangeText={setSalary}
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* Card 2: Document Attachment */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#FEE2E2' }]}>
                    <Ionicons name="document-attach-outline" size={18} color="#DC2626" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Advertisement Notification</Text>
                    <Text style={styles.cardSubtitle}>
                      Upload official PDF notification circular
                    </Text>
                  </View>
                </View>

                <View style={styles.uploadCardContainer}>
                  <View style={styles.uploadPdfBadge}>
                    <MaterialCommunityIcons name="file-pdf-box" size={36} color="#DC2626" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.uploadFileName} numberOfLines={1}>
                      {notificationPdfName ? 'advt_notification_032026.pdf' : 'No document attached'}
                    </Text>
                    <Text style={styles.uploadFileHint}>
                      {notificationPdfName ? 'Ready for candidate download' : 'PDF format, max 10MB'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.uploadTriggerBtn}
                    onPress={() => {
                      setNotificationPdfName('https://www.yspuniversity.ac.in/rectt.uhf2025/public/uploads/notification.pdf');
                      showAlert({
                        type: 'success',
                        title: 'PDF Linked',
                        message: 'Official advertisement notification circular attached successfully.',
                      });
                    }}
                    activeOpacity={0.8}
                  >
                    <Feather name="upload-cloud" size={14} color="#0F172A" style={{ marginRight: 4 }} />
                    <Text style={styles.uploadTriggerText}>
                      {notificationPdfName ? 'Change' : 'Choose File'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Card 3: Mandated Credentials & Licenses */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#FEF3C7' }]}>
                    <Ionicons name="shield-checkmark-outline" size={18} color="#D97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Candidate Requirements</Text>
                    <Text style={styles.cardSubtitle}>
                      Certificates and credentials mandatory for application
                    </Text>
                  </View>
                </View>

                {/* Experience Required */}
                <View style={styles.toggleRuleRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.ruleTitle}>Prior Work Experience</Text>
                    <Text style={styles.ruleSubtitle}>Is prior relevant experience mandatory?</Text>
                  </View>
                  <View style={styles.binarySwitchWrap}>
                    {['No', 'Yes'].map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          styles.binarySwitchBtn,
                          experienceRequired === opt && styles.binarySwitchBtnActive,
                        ]}
                        onPress={() => setExperienceRequired(opt)}
                      >
                        <Text
                          style={[
                            styles.binarySwitchText,
                            experienceRequired === opt && styles.binarySwitchTextActive,
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.ruleDivider} />

                {/* Caste Certificate Required */}
                <View style={styles.toggleRuleRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.ruleTitle}>Caste Certificate</Text>
                    <Text style={styles.ruleSubtitle}>Mandatory for reservation quota?</Text>
                  </View>
                  <View style={styles.binarySwitchWrap}>
                    {['Yes', 'No'].map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          styles.binarySwitchBtn,
                          casteCertificate === opt && styles.binarySwitchBtnActive,
                        ]}
                        onPress={() => setCasteCertificate(opt)}
                      >
                        <Text
                          style={[
                            styles.binarySwitchText,
                            casteCertificate === opt && styles.binarySwitchTextActive,
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.ruleDivider} />

                {/* Driving License */}
                <View style={styles.toggleRuleRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.ruleTitle}>Driving License</Text>
                    <Text style={styles.ruleSubtitle}>Required for driving / field duties?</Text>
                  </View>
                  <View style={styles.binarySwitchWrap}>
                    {['No', 'Yes'].map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          styles.binarySwitchBtn,
                          drivingLicense === opt && styles.binarySwitchBtnActive,
                        ]}
                        onPress={() => setDrivingLicense(opt)}
                      >
                        <Text
                          style={[
                            styles.binarySwitchText,
                            drivingLicense === opt && styles.binarySwitchTextActive,
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* ================================================= */}
          {/* STEP 2: DATES & SCHEDULE                          */}
          {/* ================================================= */}
          {activeStep === 2 && (
            <View>
              {/* Card 1: Registration Window */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#E0F2FE' }]}>
                    <Ionicons name="calendar" size={18} color="#0284C7" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Registration Window</Text>
                    <Text style={styles.cardSubtitle}>
                      Active dates for candidates to apply online
                    </Text>
                  </View>
                </View>

                <View style={styles.gridTwo}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Start Date <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <Ionicons
                        name="calendar-outline"
                        size={17}
                        color="#64748B"
                        style={styles.fieldLeftIcon}
                      />
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="dd-mm-yyyy"
                        placeholderTextColor="#94A3B8"
                        value={startDate}
                        onChangeText={setStartDate}
                      />
                    </View>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      End Date <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <Ionicons
                        name="calendar-outline"
                        size={17}
                        color="#64748B"
                        style={styles.fieldLeftIcon}
                      />
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="dd-mm-yyyy"
                        placeholderTextColor="#94A3B8"
                        value={endDate}
                        onChangeText={setEndDate}
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* Card 2: Admit Card Download Window */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#EDE9FE' }]}>
                    <Ionicons name="card-outline" size={18} color="#7C3AED" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Admit Card Schedule</Text>
                    <Text style={styles.cardSubtitle}>
                      Hall ticket download availability period
                    </Text>
                  </View>
                </View>

                <View style={styles.gridTwo}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Download Start <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <Ionicons
                        name="calendar-outline"
                        size={17}
                        color="#64748B"
                        style={styles.fieldLeftIcon}
                      />
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="dd-mm-yyyy"
                        placeholderTextColor="#94A3B8"
                        value={startAdmitDate}
                        onChangeText={setStartAdmitDate}
                      />
                    </View>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Download End <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <Ionicons
                        name="calendar-outline"
                        size={17}
                        color="#64748B"
                        style={styles.fieldLeftIcon}
                      />
                      <TextInput
                        style={styles.nativeInput}
                        placeholder="dd-mm-yyyy"
                        placeholderTextColor="#94A3B8"
                        value={endAdmitDate}
                        onChangeText={setEndAdmitDate}
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* Card 3: Exam Date & Tentative Time */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#FEF3C7' }]}>
                    <Ionicons name="time-outline" size={18} color="#D97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Exam Date & Timing</Text>
                    <Text style={styles.cardSubtitle}>
                      Tentative written test or interview schedule
                    </Text>
                  </View>
                </View>

                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>
                    Exam Date and Time <Text style={styles.star}>*</Text>
                  </Text>
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="alarm-outline"
                      size={18}
                      color="#64748B"
                      style={styles.fieldLeftIcon}
                    />
                    <TextInput
                      style={styles.nativeInput}
                      placeholder="e.g. 10-09-2026 10:00 AM"
                      placeholderTextColor="#94A3B8"
                      value={examDateTime}
                      onChangeText={setExamDateTime}
                    />
                  </View>
                </View>

                {/* Date Helpers / Quick Hints */}
                <View style={styles.hintNoticeBox}>
                  <Ionicons name="information-circle-outline" size={16} color="#0284C7" />
                  <Text style={styles.hintNoticeText}>
                    Date format should be standard DD-MM-YYYY as expected by UHF recruitment engine.
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* ================================================= */}
          {/* STEP 3: ELIGIBILITY & RESERVATION CATEGORIES      */}
          {/* ================================================= */}
          {activeStep === 3 && (
            <View>
              {/* Card 1: Age Rules */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#DCFCE7' }]}>
                    <Ionicons name="person-circle-outline" size={18} color="#15803D" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Age Criteria</Text>
                    <Text style={styles.cardSubtitle}>
                      Cutoff date and min/max age threshold
                    </Text>
                  </View>
                </View>

                {/* Age As On (Full Width Row) */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>
                    Age As On <Text style={styles.star}>*</Text>
                  </Text>
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="calendar-outline"
                      size={17}
                      color="#64748B"
                      style={styles.fieldLeftIcon}
                    />
                    <TextInput
                      style={styles.nativeInput}
                      placeholder="01-01-2026"
                      placeholderTextColor="#94A3B8"
                      value={ageAsOn}
                      onChangeText={setAgeAsOn}
                    />
                  </View>
                </View>

                {/* Min Age and Max Age (Two Equal Columns) */}
                <View style={styles.gridTwo}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Minimum Age <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <TextInput
                        style={[styles.nativeInput, { textAlign: 'center' }]}
                        placeholder="18"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={minAge}
                        onChangeText={setMinAge}
                      />
                    </View>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>
                      Maximum Age <Text style={styles.star}>*</Text>
                    </Text>
                    <View style={styles.inputContainer}>
                      <TextInput
                        style={[styles.nativeInput, { textAlign: 'center' }]}
                        placeholder="45"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={maxAge}
                        onChangeText={setMaxAge}
                      />
                    </View>
                  </View>
                </View>
              </View>

              {/* Card 2: Academic Qualification */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#EDE9FE' }]}>
                    <Ionicons name="school-outline" size={18} color="#7C3AED" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      Academic Qualification <Text style={styles.star}>*</Text>
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      Tap to select all applicable education qualifications
                    </Text>
                  </View>
                </View>

                <View style={styles.chipWrap}>
                  {ACADEMIC_LEVELS.map((item) => {
                    const isSelected = selectedAcademics.includes(item.id);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.chipItem,
                          isSelected && styles.chipItemActive,
                        ]}
                        onPress={() => toggleAcademic(item.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={isSelected ? 'checkmark-circle' : 'add-circle-outline'}
                          size={15}
                          color={isSelected ? '#FFFFFF' : '#64748B'}
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          style={[
                            styles.chipText,
                            isSelected && styles.chipTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Card 3: Gender Eligibility */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#F1F5F9' }]}>
                    <Ionicons name="male-female-outline" size={18} color="#0F172A" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      Gender Eligibility <Text style={styles.star}>*</Text>
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      Allowed applicant genders for this post
                    </Text>
                  </View>
                </View>

                <View style={styles.genderRow}>
                  {GENDER_OPTIONS.map((g) => {
                    const isChecked = genderOption.includes(g.id);
                    return (
                      <TouchableOpacity
                        key={g.id}
                        style={[
                          styles.genderCard,
                          isChecked && styles.genderCardActive,
                        ]}
                        onPress={() => toggleGender(g.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={isChecked ? 'checkmark-circle' : 'ellipse-outline'}
                          size={16}
                          color={isChecked ? colors.primary : '#94A3B8'}
                        />
                        <Text
                          style={[
                            styles.genderLabel,
                            isChecked && styles.genderLabelActive,
                          ]}
                        >
                          {g.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Card 4: 26 Reservation Categories */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#E0F2FE' }]}>
                    <Ionicons name="layers-outline" size={18} color="#0284C7" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      Reservation Categories ({selectedCategories.length}/26)
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      Select all categories entitled to apply for this post
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setIsCatExpanded((prev) => !prev)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons
                      name={isCatExpanded ? 'chevron-up-circle' : 'chevron-down-circle'}
                      size={22}
                      color="#0284C7"
                    />
                  </TouchableOpacity>
                </View>

                {/* Quick Filters Pill Bar */}
                <View style={styles.quickFilterBar}>
                  <TouchableOpacity
                    style={styles.quickFilterPill}
                    onPress={() => {
                      if (selectedCategories.length === ALL_CATEGORIES.length) {
                        setSelectedCategories([]);
                      } else {
                        setSelectedCategories([...ALL_CATEGORIES]);
                      }
                    }}
                  >
                    <Text style={styles.quickFilterPillText}>
                      {selectedCategories.length === ALL_CATEGORIES.length ? 'Clear All' : 'Select All 26'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.quickFilterPill}
                    onPress={selectOnlyHPCategories}
                  >
                    <Text style={styles.quickFilterPillText}>HP Only</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.quickFilterPill}
                    onPress={selectOnlyESMCategories}
                  >
                    <Text style={styles.quickFilterPillText}>ESM Only</Text>
                  </TouchableOpacity>
                </View>

                {/* Search Bar for 26 Categories */}
                <View style={styles.categorySearchContainer}>
                  <Ionicons name="search" size={15} color="#64748B" style={{ marginRight: 6 }} />
                  <TextInput
                    style={styles.categorySearchInput}
                    placeholder="Search 26 categories (e.g. SC, ESM, HP)..."
                    placeholderTextColor="#94A3B8"
                    value={categorySearchQuery}
                    onChangeText={setCategorySearchQuery}
                  />
                  {categorySearchQuery ? (
                    <TouchableOpacity onPress={() => setCategorySearchQuery('')}>
                      <Ionicons name="close-circle" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Categories List (Full visible rendering, no clipping) */}
                {isCatExpanded && (
                  <View style={styles.categoryListContainer}>
                    {filteredCategories.map((cat, idx) => {
                      const isChecked = selectedCategories.includes(cat);
                      return (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.categoryRowItem,
                            isChecked && styles.categoryRowItemActive,
                          ]}
                          onPress={() => toggleCategory(cat)}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name={isChecked ? 'checkbox' : 'square-outline'}
                            size={19}
                            color={isChecked ? colors.primary : '#94A3B8'}
                          />
                          <Text
                            style={[
                              styles.categoryRowText,
                              isChecked && styles.categoryRowTextActive,
                            ]}
                          >
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Card 5: Age Relaxation Rules */}
              <View style={styles.cardBox}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.cardIconWrap, { backgroundColor: '#FEF3C7' }]}>
                    <MaterialCommunityIcons name="timer-sand" size={18} color="#D97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Age Relaxation</Text>
                    <Text style={styles.cardSubtitle}>
                      Applicable relaxation years by reservation quota
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setIsRelaxCatExpanded((prev) => !prev)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons
                      name={isRelaxCatExpanded ? 'chevron-up-circle' : 'chevron-down-circle'}
                      size={22}
                      color="#D97706"
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.fieldBlock}>
                  <Text style={styles.label}>
                    Years of Relaxation <Text style={styles.star}>*</Text>
                  </Text>
                  <View style={[styles.inputContainer, { width: 140 }]}>
                    <Ionicons name="time-outline" size={17} color="#64748B" style={styles.fieldLeftIcon} />
                    <TextInput
                      style={styles.nativeInput}
                      placeholder="e.g. 5"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={ageRelaxYears}
                      onChangeText={setAgeRelaxYears}
                    />
                  </View>
                </View>

                {/* Quick actions for relaxation categories */}
                <View style={[styles.quickFilterBar, { marginTop: 6 }]}>
                  <TouchableOpacity
                    style={styles.quickFilterPill}
                    onPress={() => {
                      if (ageRelaxCategories.length === ALL_CATEGORIES.length) {
                        setAgeRelaxCategories([]);
                      } else {
                        setAgeRelaxCategories([...ALL_CATEGORIES]);
                      }
                    }}
                  >
                    <Text style={styles.quickFilterPillText}>
                      {ageRelaxCategories.length === ALL_CATEGORIES.length ? 'Clear All' : 'Select All Categories'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={[styles.label, { marginTop: 6, marginBottom: 8 }]}>
                  Categories Eligible for Relaxation ({ageRelaxCategories.length})
                </Text>

                {/* Full relaxation categories list (No clipping) */}
                {isRelaxCatExpanded && (
                  <View style={styles.categoryListContainer}>
                    {ALL_CATEGORIES.map((cat, idx) => {
                      const isChecked = ageRelaxCategories.includes(cat);
                      return (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.categoryRowItem,
                            isChecked && styles.categoryRowItemActive,
                          ]}
                          onPress={() => toggleAgeRelaxCat(cat)}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name={isChecked ? 'checkbox' : 'square-outline'}
                            size={19}
                            color={isChecked ? colors.primary : '#94A3B8'}
                          />
                          <Text
                            style={[
                              styles.categoryRowText,
                              isChecked && styles.categoryRowTextActive,
                            ]}
                          >
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        {/* ==================================================== */}
        {/* BOTTOM STICKY ACTION CONTROLS                       */}
        {/* ==================================================== */}
        <View style={styles.bottomBar}>
          {activeStep > 1 ? (
            <TouchableOpacity
              style={styles.stepBackBtn}
              onPress={() => setActiveStep((prev) => Math.max(1, prev - 1))}
              activeOpacity={0.8}
            >
              <Ionicons name="chevron-back" size={17} color="#334155" />
              <Text style={styles.stepBackBtnText}>Previous</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.stepCancelBtn}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.stepCancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}

          {activeStep < 3 ? (
            <TouchableOpacity
              style={styles.stepNextBtn}
              onPress={() => {
                if (activeStep === 1) {
                  if (!advtNo.trim() || !postCode.trim() || !postName.trim()) {
                    showAlert({
                      type: 'warning',
                      title: 'Fill Required Fields',
                      message: 'Please provide Advt No, Post Code, and Post Name.',
                    });
                    return;
                  }
                }
                setActiveStep((prev) => Math.min(3, prev + 1));
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.stepNextBtnText}>Next Step</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.stepSaveBtn}
              onPress={handleSave}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-done" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.stepSaveBtnText}>
                {isEditing ? 'Update Vacancy' : 'Publish Vacancy'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalSafe: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  /* Top App Bar */
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 38 : 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  headerIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerMainTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  headerSubTitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  headerSaveAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 4,
  },
  headerSaveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Step Indicator Tabs */
  stepTabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  stepTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepTabItemActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  stepBadgeCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  stepBadgeCircleActive: {
    backgroundColor: colors.primary,
  },
  stepBadgeCircleDone: {
    backgroundColor: '#16A34A',
  },
  stepBadgeNumber: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  stepBadgeNumberActive: {
    color: '#FFFFFF',
  },
  stepTabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  stepTabLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },

  /* Scroll Area */
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },

  /* Card Boxes */
  cardBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },

  /* Form Grids & Layouts */
  gridTwo: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  gridThree: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  fieldBlock: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  star: {
    color: '#DC2626',
    fontWeight: '800',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  fieldLeftIcon: {
    marginRight: 8,
  },
  nativeInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 10,
  },

  /* Document Upload Card */
  uploadCardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  uploadPdfBadge: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadFileName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  uploadFileHint: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  uploadTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  uploadTriggerText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },

  /* Requirement Rules Switchers */
  toggleRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  ruleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  ruleSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  binarySwitchWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  binarySwitchBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
  },
  binarySwitchBtnActive: {
    backgroundColor: colors.primary,
  },
  binarySwitchText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  binarySwitchTextActive: {
    color: '#FFFFFF',
  },
  ruleDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },

  /* Hint Notice */
  hintNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
    gap: 8,
  },
  hintNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#0369A1',
    lineHeight: 16,
  },

  /* Chip Items (Academic Levels) */
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chipItemActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Gender Segment Cards */
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    gap: 6,
  },
  genderCardActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  genderLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  genderLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },

  /* Category List & Search */
  quickFilterBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  quickFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickFilterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  categorySearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 10,
  },
  categorySearchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
  },
  categoryListContainer: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    backgroundColor: '#FAFAFA',
    padding: 6,
    marginTop: 6,
  },
  categoryRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 3,
  },
  categoryRowItemActive: {
    backgroundColor: '#EAF6EE',
  },
  categoryRowText: {
    fontSize: 12,
    color: '#334155',
    marginLeft: 10,
    flex: 1,
    lineHeight: 16,
  },
  categoryRowTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },

  /* Bottom Sticky Action Bar */
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 12,
  },
  stepBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 4,
  },
  stepBackBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  stepCancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  stepNextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: 10,
    gap: 6,
    elevation: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  stepNextBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  stepSaveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#16A34A',
    paddingVertical: 13,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  stepSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
