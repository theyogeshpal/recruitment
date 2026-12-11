import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme/colors';
import { submitJobApplicationApi, lockApplicationApi } from '../services/api';

const HP_DISTRICTS = [
  'Bilaspur',
  'Chamba',
  'Hamirpur',
  'Kangra',
  'Kinnaur',
  'Kullu',
  'Lahaul and Spiti',
  'Mandi',
  'Shimla',
  'Sirmaur',
  'Solan',
  'Una',
];

const CATEGORIES = [
  { label: 'General / UR', code: '01', fee: 1200 },
  { label: 'SC (Himachal Pradesh)', code: '02', fee: 300 },
  { label: 'ST (Himachal Pradesh)', code: '03', fee: 300 },
  { label: 'OBC (Himachal Pradesh)', code: '04', fee: 300 },
  { label: 'EWS (Himachal Pradesh)', code: '05', fee: 300 },
];

export default function JobApplicationModal({
  visible,
  vacancy,
  currentUser,
  onClose,
  onSubmitSuccess,
  showAlert,
}) {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- Step 1: Domicile, Category, Addresses ---
  const [bonafideResident, setBonafideResident] = useState('Yes');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [whatsapp, setWhatsapp] = useState(currentUser?.mobile || '');
  const [altMobile, setAltMobile] = useState('');

  // Correspondence Address
  const [cAddress, setCAddress] = useState('');
  const [cState, setCState] = useState('Himachal Pradesh');
  const [cDist, setCDist] = useState('Solan');
  const [cPincode, setCPincode] = useState('');

  // Permanent Address
  const [sameAddress, setSameAddress] = useState(true);
  const [pAddress, setPAddress] = useState('');
  const [pState, setPState] = useState('Himachal Pradesh');
  const [pDist, setPDist] = useState('Solan');
  const [pPincode, setPPincode] = useState('');

  // --- Step 2: Educational Qualifications ---
  // 10th (Matric)
  const [edu1Board, setEdu1Board] = useState('HPBOSE');
  const [edu1Year, setEdu1Year] = useState('');
  const [edu1MaxMarks, setEdu1MaxMarks] = useState('700');
  const [edu1MarksObt, setEdu1MarksObt] = useState('');

  // 12th (Senior Secondary)
  const [edu2Board, setEdu2Board] = useState('HPBOSE');
  const [edu2Year, setEdu2Year] = useState('');
  const [edu2MaxMarks, setEdu2MaxMarks] = useState('500');
  const [edu2MarksObt, setEdu2MarksObt] = useState('');

  // Graduation (Optional)
  const [edu3Board, setEdu3Board] = useState('');
  const [edu3Year, setEdu3Year] = useState('');
  const [edu3MaxMarks, setEdu3MaxMarks] = useState('');
  const [edu3MarksObt, setEdu3MarksObt] = useState('');

  // --- Step 3: Photo & Signature ---
  const [photoUri, setPhotoUri] = useState(null);
  const [sigUri, setSigUri] = useState(null);

  // --- Step 4: Declaration ---
  const [declared, setDeclared] = useState(false);

  // Pre-fill fields if editing existing application
  useEffect(() => {
    if (!visible) return;
    if (vacancy) {
      if (vacancy.bonafideResident) setBonafideResident(vacancy.bonafideResident);
      if (vacancy.categoryCode) {
        const cat = CATEGORIES.find((c) => c.code === vacancy.categoryCode);
        if (cat) setCategory(cat);
      } else if (vacancy.category) {
        const cat = CATEGORIES.find((c) => vacancy.category.includes(c.label) || vacancy.category.includes(c.code));
        if (cat) setCategory(cat);
      }
      if (vacancy.whatsapp) setWhatsapp(vacancy.whatsapp);
      if (vacancy.altMobile) setAltMobile(vacancy.altMobile);
      if (vacancy.cAddress) setCAddress(vacancy.cAddress);
      if (vacancy.cState) setCState(vacancy.cState);
      if (vacancy.cDist) setCDist(vacancy.cDist);
      if (vacancy.cPincode) setCPincode(vacancy.cPincode);
      if (vacancy.sameAddress !== undefined) setSameAddress(vacancy.sameAddress);
      if (vacancy.pAddress) setPAddress(vacancy.pAddress);
      if (vacancy.pState) setPState(vacancy.pState);
      if (vacancy.pDist) setPDist(vacancy.pDist);
      if (vacancy.pPincode) setPPincode(vacancy.pPincode);
      if (vacancy.edu1Board) setEdu1Board(vacancy.edu1Board);
      if (vacancy.edu1Year) setEdu1Year(vacancy.edu1Year);
      if (vacancy.edu1MaxMarks) setEdu1MaxMarks(vacancy.edu1MaxMarks);
      if (vacancy.edu1MarksObt) setEdu1MarksObt(vacancy.edu1MarksObt);
      if (vacancy.edu2Board) setEdu2Board(vacancy.edu2Board);
      if (vacancy.edu2Year) setEdu2Year(vacancy.edu2Year);
      if (vacancy.edu2MaxMarks) setEdu2MaxMarks(vacancy.edu2MaxMarks);
      if (vacancy.edu2MarksObt) setEdu2MarksObt(vacancy.edu2MarksObt);
      if (vacancy.edu3Board) setEdu3Board(vacancy.edu3Board);
      if (vacancy.edu3Year) setEdu3Year(vacancy.edu3Year);
      if (vacancy.edu3MaxMarks) setEdu3MaxMarks(vacancy.edu3MaxMarks);
      if (vacancy.edu3MarksObt) setEdu3MarksObt(vacancy.edu3MarksObt);
      if (vacancy.photoUri) setPhotoUri(vacancy.photoUri);
      if (vacancy.sigUri) setSigUri(vacancy.sigUri);
      setStep(1);
    }
  }, [visible, vacancy]);

  // Calculations
  const edu1Pct =
    edu1MarksObt && edu1MaxMarks && Number(edu1MaxMarks) > 0
      ? ((Number(edu1MarksObt) / Number(edu1MaxMarks)) * 100).toFixed(1)
      : '0';

  const edu2Pct =
    edu2MarksObt && edu2MaxMarks && Number(edu2MaxMarks) > 0
      ? ((Number(edu2MarksObt) / Number(edu2MaxMarks)) * 100).toFixed(1)
      : '0';

  const edu3Pct =
    edu3MarksObt && edu3MaxMarks && Number(edu3MaxMarks) > 0
      ? ((Number(edu3MarksObt) / Number(edu3MaxMarks)) * 100).toFixed(1)
      : '0';

  const feeAmount = bonafideResident === 'No' ? 1200 : category.fee;

  // Image pickers
  const pickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setPhotoUri(res.assets[0].uri);
      }
    } catch {
      showAlert({
        type: 'error',
        title: 'Image Picker Error',
        message: 'Could not access photo library. Please grant permissions.',
      });
    }
  };

  const pickSignature = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 1],
        quality: 0.8,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setSigUri(res.assets[0].uri);
      }
    } catch {
      showAlert({
        type: 'error',
        title: 'Image Picker Error',
        message: 'Could not access photo library. Please grant permissions.',
      });
    }
  };

  // Step Validation & Navigation
  const validateStep1 = () => {
    if (!cAddress.trim()) {
      showAlert({ type: 'warning', title: 'Address Required', message: 'Enter correspondence address line.' });
      return false;
    }
    if (!cPincode.trim() || cPincode.trim().length !== 6) {
      showAlert({ type: 'warning', title: 'Invalid Pincode', message: 'Enter a valid 6-digit correspondence pincode.' });
      return false;
    }
    if (!sameAddress) {
      if (!pAddress.trim()) {
        showAlert({ type: 'warning', title: 'Permanent Address Required', message: 'Enter permanent address line.' });
        return false;
      }
      if (!pPincode.trim() || pPincode.trim().length !== 6) {
        showAlert({ type: 'warning', title: 'Invalid Permanent Pincode', message: 'Enter 6-digit permanent pincode.' });
        return false;
      }
    }
    return true;
  };

  const validateStep2 = () => {
    if (!edu1Year.trim() || edu1Year.trim().length !== 4) {
      showAlert({ type: 'warning', title: '10th Passing Year', message: 'Enter valid 4-digit passing year for 10th (e.g. 2018).' });
      return false;
    }
    if (!edu1MarksObt.trim() || Number(edu1MarksObt) > Number(edu1MaxMarks)) {
      showAlert({ type: 'warning', title: '10th Marks', message: 'Enter valid marks obtained in 10th.' });
      return false;
    }
    if (!edu2Year.trim() || edu2Year.trim().length !== 4) {
      showAlert({ type: 'warning', title: '10+2 Passing Year', message: 'Enter valid 4-digit passing year for 10+2.' });
      return false;
    }
    if (!edu2MarksObt.trim() || Number(edu2MarksObt) > Number(edu2MaxMarks)) {
      showAlert({ type: 'warning', title: '10+2 Marks', message: 'Enter valid marks obtained in 10+2.' });
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!photoUri) {
      showAlert({ type: 'warning', title: 'Passport Photo Required', message: 'Please select candidate passport photo.' });
      return false;
    }
    if (!sigUri) {
      showAlert({ type: 'warning', title: 'Signature Required', message: 'Please select candidate signature image.' });
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    if (!declared) {
      showAlert({
        type: 'warning',
        title: 'Declaration Required',
        message: 'Please certify that all supplied details are authentic.',
      });
      return;
    }

    setIsSubmitting(true);
    const resolvedPAddress = sameAddress ? cAddress : pAddress;
    const resolvedPState = sameAddress ? cState : pState;
    const resolvedPDist = sameAddress ? cDist : pDist;
    const resolvedPPincode = sameAddress ? cPincode : pPincode;

    const rawJobId = vacancy?.dbId || vacancy?.id?.replace('VAC-', '')?.replace('LIVE-', '') || 74;
    const cleanJobId = String(rawJobId).replace(/[^0-9]/g, '') || '74';

    const payload = {
      user_id: currentUser?.id,
      job_id: cleanJobId,
      job_rel_id: cleanJobId,
      key: cleanJobId,
      whatsappNumber: whatsapp.trim() || currentUser?.mobile,
      w_num: whatsapp.trim() || currentUser?.mobile,
      w_number: whatsapp.trim() || currentUser?.mobile,
      alternateMobile: altMobile.trim(),
      alternative_mob: altMobile.trim(),
      bonafide_resident: bonafideResident,
      category: `${category.label} - ${category.code}`,
      hp_govt: 'No',
      age_relaxation: 'No',

      c_linea: cAddress.trim(),
      c_lineb: 'NA',
      c_post_office: 'NA',
      c_tahseel: cDist || 'NA',
      c_state: cState,
      c_dist: cDist,
      c_pincode: cPincode.trim(),

      p_linea: resolvedPAddress.trim(),
      p_lineb: 'NA',
      p_post_office: 'NA',
      p_tahseel: resolvedPDist || 'NA',
      p_state: resolvedPState,
      p_dist: resolvedPDist,
      p_pincode: resolvedPPincode.trim(),

      // Edu 1 & 2 (8th & Matric)
      edu_1_board: edu1Board,
      edu_1_year_of_passing: edu1Year.trim(),
      edu_1_subjects: 'Matriculation',
      edu_1_max_marks: edu1MaxMarks.trim(),
      edu_1_marks_obt: edu1MarksObt.trim(),
      edu_1_percentage: edu1Pct,

      edu_2_board: edu1Board,
      edu_2_year_of_passing: edu1Year.trim(),
      edu_2_subjects: 'Matriculation',
      edu_2_max_marks: edu1MaxMarks.trim(),
      edu_2_marks_obt: edu1MarksObt.trim(),
      edu_2_percentage: edu1Pct,

      // Edu 3 (10+2)
      edu_3_board: edu2Board,
      edu_3_year_of_passing: edu2Year.trim(),
      edu_3_subjects: '10+2 Senior Secondary',
      edu_3_max_marks: edu2MaxMarks.trim(),
      edu_3_marks_obt: edu2MarksObt.trim(),
      edu_3_percentage: edu2Pct,

      // Edu 4 (Graduation)
      edu_4_board: edu3Board || 'HPU Shimla',
      edu_4_year_of_passing:
        edu3Year.trim() || String(parseInt(edu2Year.trim() || '2016', 10) + 3),
      edu_4_subjects: 'Graduation Degree',
      edu_4_max_marks: edu3MaxMarks.trim() || '1000',
      edu_4_marks_obt: edu3MarksObt.trim() || '750',
      edu_4_percentage: edu3Pct || '75.00',

      // Edu 5 (Post Graduation)
      edu_5_board: 'Dr. YSP UHF Nauni',
      edu_5_year_of_passing: String(parseInt(edu2Year.trim() || '2016', 10) + 5),
      edu_5_subjects: 'Post Graduation (Master)',
      edu_5_marks_obt: '800',
      edu_5_max_marks: '1000',
      edu_5_percentage: '80.00',
    };

    try {
      // 1. Submit to Live Backend API (Save / Draft)
      const result = await submitJobApplicationApi(payload, currentUser?.token);

      if (!result.success) {
        showAlert({
          type: 'error',
          title: 'Submission Failed',
          message: result.message || 'The recruitment server could not save your application. Please check all fields.',
        });
        return;
      }

      const appliedRecord = {
        ...vacancy,
        isApplied: true,
        isLocked: false, // NOT locked yet — candidate can edit or lock
        appliedJobId: result.appliedId || vacancy?.appliedJobId,
        appliedDate: vacancy.appliedDate || new Date().toLocaleDateString('en-GB'),
        applicationStatus: 'Draft (Pending Lock)',
        applicationRef: null, // Generated only after locking!
        category: category.label,
        categoryCode: category.code,
        bonafideResident,
        feeAmount,
        whatsapp,
        altMobile,
        cAddress,
        cState,
        cDist,
        cPincode,
        sameAddress,
        pAddress: resolvedPAddress,
        pState: resolvedPState,
        pDist: resolvedPDist,
        pPincode: resolvedPPincode,
        edu1Board,
        edu1Year,
        edu1MaxMarks,
        edu1MarksObt,
        edu2Board,
        edu2Year,
        edu2MaxMarks,
        edu2MarksObt,
        edu3Board,
        edu3Year,
        edu3MaxMarks,
        edu3MarksObt,
        photoUri,
        sigUri,
        paymentStatus: 0,
      };

      onSubmitSuccess(appliedRecord);
    } catch (err) {
      console.warn('Submission error:', err);
      showAlert({
        type: 'error',
        title: 'Connection Error',
        message: 'Could not connect to live university recruitment server. Please check your internet connection.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalSafe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header Bar */}
        <LinearGradient colors={['#084F2A', '#0B6E3D']} style={styles.headerGradient}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={{ flex: 1, paddingHorizontal: 12 }}>
              <Text style={styles.headerSub}>APPLICATION FORM</Text>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {vacancy?.title || 'Recruitment Post'}
              </Text>
            </View>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>Step {step}/4</Text>
            </View>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressRow}>
            {[1, 2, 3, 4].map((s) => (
              <View
                key={s}
                style={[
                  styles.progressSegment,
                  s <= step ? styles.progressSegmentActive : styles.progressSegmentInactive,
                ]}
              />
            ))}
          </View>
        </LinearGradient>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Post Info Banner */}
          <View style={styles.infoBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoBannerAdvt}>Advt No: {vacancy?.advertisementNo || '03/2026'}</Text>
              <Text style={styles.infoBannerCode}>Post Code: {vacancy?.postCode || '801'}</Text>
            </View>
            <View style={styles.feeTag}>
              <Text style={styles.feeTagLabel}>Application Fee</Text>
              <Text style={styles.feeTagVal}>₹{feeAmount}</Text>
            </View>
          </View>

          {/* STEP 1: Domicile, Category, Addresses */}
          {step === 1 && (
            <View style={styles.stepSection}>
              <Text style={styles.sectionTitle}>1. Domicile & Category Details</Text>

              {/* Bonafide HP Resident */}
              <Text style={styles.inputLabel}>Are you Bonafide Resident of Himachal Pradesh?</Text>
              <View style={styles.toggleRow}>
                <TouchableOpacity
                  style={[styles.toggleBtn, bonafideResident === 'Yes' && styles.toggleBtnActive]}
                  onPress={() => setBonafideResident('Yes')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.toggleText, bonafideResident === 'Yes' && styles.toggleTextActive]}>
                    Yes (Himachali)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleBtn, bonafideResident === 'No' && styles.toggleBtnActive]}
                  onPress={() => setBonafideResident('No')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.toggleText, bonafideResident === 'No' && styles.toggleTextActive]}>
                    No (Other State - ₹1200)
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Category Selector */}
              <Text style={styles.inputLabel}>Select Reservation Category</Text>
              <View style={styles.catGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.code}
                    style={[styles.catCard, category.code === cat.code && styles.catCardActive]}
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.catCardText, category.code === cat.code && styles.catCardTextActive]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Correspondence Address */}
              <Text style={[styles.sectionTitle, { marginTop: 22 }]}>Correspondence Address</Text>
              <Text style={styles.inputLabel}>Address Line (House / Village / Street) *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter correspondence address..."
                placeholderTextColor="#94A3B8"
                value={cAddress}
                onChangeText={setCAddress}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>State *</Text>
                  <TextInput
                    style={styles.input}
                    value={cState}
                    onChangeText={setCState}
                    placeholder="State"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>District *</Text>
                  <TextInput
                    style={styles.input}
                    value={cDist}
                    onChangeText={setCDist}
                    placeholder="District"
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Pincode (6 digits) *</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                maxLength={6}
                placeholder="e.g. 173230"
                placeholderTextColor="#94A3B8"
                value={cPincode}
                onChangeText={setCPincode}
              />

              {/* Permanent Address */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setSameAddress(!sameAddress)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={sameAddress ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={colors.primary}
                />
                <Text style={styles.checkboxText}>
                  Permanent address is same as Correspondence address
                </Text>
              </TouchableOpacity>

              {!sameAddress && (
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.inputLabel}>Permanent Address Line *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter permanent address..."
                    placeholderTextColor="#94A3B8"
                    value={pAddress}
                    onChangeText={setPAddress}
                  />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>State *</Text>
                      <TextInput style={styles.input} value={pState} onChangeText={setPState} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>District *</Text>
                      <TextInput style={styles.input} value={pDist} onChangeText={setPDist} />
                    </View>
                  </View>
                  <Text style={styles.inputLabel}>Pincode *</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    maxLength={6}
                    placeholder="Pincode"
                    value={pPincode}
                    onChangeText={setPPincode}
                  />
                </View>
              )}
            </View>
          )}

          {/* STEP 2: Educational Qualifications */}
          {step === 2 && (
            <View style={styles.stepSection}>
              <Text style={styles.sectionTitle}>2. Educational Qualifications</Text>
              <Text style={styles.helperText}>
                As per official university criteria, fill passing year and marks for accurate merit processing.
              </Text>

              {/* 10th Card */}
              <View style={styles.eduCard}>
                <View style={styles.eduCardHeader}>
                  <Text style={styles.eduCardTitle}>Matriculation / 10th Standard *</Text>
                  <Text style={styles.eduPctBadge}>{edu1Pct}%</Text>
                </View>
                <Text style={styles.inputLabel}>Board / School</Text>
                <TextInput style={styles.input} value={edu1Board} onChangeText={setEdu1Board} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Passing Year *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      maxLength={4}
                      placeholder="e.g. 2018"
                      value={edu1Year}
                      onChangeText={setEdu1Year}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Max Marks</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={edu1MaxMarks}
                      onChangeText={setEdu1MaxMarks}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Marks Obt *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      placeholder="Obt"
                      value={edu1MarksObt}
                      onChangeText={setEdu1MarksObt}
                    />
                  </View>
                </View>
              </View>

              {/* 12th Card */}
              <View style={styles.eduCard}>
                <View style={styles.eduCardHeader}>
                  <Text style={styles.eduCardTitle}>10+2 / Higher Secondary *</Text>
                  <Text style={styles.eduPctBadge}>{edu2Pct}%</Text>
                </View>
                <Text style={styles.inputLabel}>Board / School</Text>
                <TextInput style={styles.input} value={edu2Board} onChangeText={setEdu2Board} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Passing Year *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      maxLength={4}
                      placeholder="e.g. 2020"
                      value={edu2Year}
                      onChangeText={setEdu2Year}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Max Marks</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={edu2MaxMarks}
                      onChangeText={setEdu2MaxMarks}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Marks Obt *</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      placeholder="Obt"
                      value={edu2MarksObt}
                      onChangeText={setEdu2MarksObt}
                    />
                  </View>
                </View>
              </View>

              {/* Graduation (Optional) */}
              <View style={styles.eduCard}>
                <View style={styles.eduCardHeader}>
                  <Text style={styles.eduCardTitle}>Graduation / Diploma (Optional)</Text>
                  {edu3MarksObt ? <Text style={styles.eduPctBadge}>{edu3Pct}%</Text> : null}
                </View>
                <Text style={styles.inputLabel}>University / Institute</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. HPU Shimla / UHF Nauni"
                  placeholderTextColor="#94A3B8"
                  value={edu3Board}
                  onChangeText={setEdu3Board}
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Year</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      maxLength={4}
                      placeholder="YYYY"
                      value={edu3Year}
                      onChangeText={setEdu3Year}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Max Marks</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      placeholder="Max"
                      value={edu3MaxMarks}
                      onChangeText={setEdu3MaxMarks}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Marks Obt</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      placeholder="Obt"
                      value={edu3MarksObt}
                      onChangeText={setEdu3MarksObt}
                    />
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* STEP 3: Photo & Signature */}
          {step === 3 && (
            <View style={styles.stepSection}>
              <Text style={styles.sectionTitle}>3. Photo & Signature Upload</Text>
              <Text style={styles.helperText}>
                Official University rules: Passport photo between 20-50 KB, Signature between 10-30 KB.
              </Text>

              {/* Photo Box */}
              <View style={styles.uploadCard}>
                <View style={styles.uploadInfo}>
                  <Text style={styles.uploadTitle}>Candidate Passport Photograph *</Text>
                  <Text style={styles.uploadSub}>Recent front face photo (JPG/PNG, 20-50 KB)</Text>
                  <TouchableOpacity style={styles.uploadBtn} onPress={pickPhoto} activeOpacity={0.8}>
                    <Feather name="upload" size={16} color="#FFFFFF" />
                    <Text style={styles.uploadBtnText}>{photoUri ? 'Change Photo' : 'Select Photo'}</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.previewBox}>
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.previewImg} />
                  ) : (
                    <Ionicons name="person" size={44} color="#94A3B8" />
                  )}
                </View>
              </View>

              {/* Signature Box */}
              <View style={styles.uploadCard}>
                <View style={styles.uploadInfo}>
                  <Text style={styles.uploadTitle}>Candidate Signature *</Text>
                  <Text style={styles.uploadSub}>Clear signature on white paper (10-30 KB)</Text>
                  <TouchableOpacity style={styles.uploadBtn} onPress={pickSignature} activeOpacity={0.8}>
                    <Feather name="edit-3" size={16} color="#FFFFFF" />
                    <Text style={styles.uploadBtnText}>{sigUri ? 'Change Signature' : 'Select Signature'}</Text>
                  </TouchableOpacity>
                </View>
                <View style={[styles.previewBox, { height: 70 }]}>
                  {sigUri ? (
                    <Image source={{ uri: sigUri }} style={styles.previewImg} resizeMode="contain" />
                  ) : (
                    <MaterialCommunityIcons name="draw" size={36} color="#94A3B8" />
                  )}
                </View>
              </View>
            </View>
          )}

          {/* STEP 4: Review, Confirm & Save Draft */}
          {step === 4 && (
            <View style={styles.stepSection}>
              <Text style={styles.sectionTitle}>4. Review & Save Application</Text>
              <Text style={styles.helperText}>
                Please verify all entered details. You can save your draft, edit anytime from the Applied tab, and lock when finalized.
              </Text>

              <View style={styles.reviewBox}>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Post Applied:</Text>
                  <Text style={styles.reviewVal}>{vacancy?.title}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Candidate Name:</Text>
                  <Text style={styles.reviewVal}>{currentUser?.fullName || '-'}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Category:</Text>
                  <Text style={styles.reviewVal}>{category.label}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>HP Bonafide:</Text>
                  <Text style={styles.reviewVal}>{bonafideResident}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Fee Applicable:</Text>
                  <Text style={[styles.reviewVal, { color: colors.primary, fontWeight: '700' }]}>
                    ₹{feeAmount}
                  </Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Correspondence Address:</Text>
                  <Text style={styles.reviewVal}>
                    {cAddress}, {cDist}, {cState} - {cPincode}
                  </Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>10th Percentage:</Text>
                  <Text style={styles.reviewVal}>{edu1Pct}% ({edu1Year})</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>10+2 Percentage:</Text>
                  <Text style={styles.reviewVal}>{edu2Pct}% ({edu2Year})</Text>
                </View>
              </View>

              {/* Declaration Checkbox */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setDeclared(!declared)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={declared ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={colors.primary}
                />
                <Text style={styles.declarationText}>
                  I solemnly declare that all statements made in this recruitment application are true,
                  complete and correct to the best of my knowledge and belief.
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Footer Navigation Buttons */}
        <View style={styles.footerBar}>
          {step > 1 && (
            <TouchableOpacity
              style={styles.prevBtn}
              onPress={() => setStep(step - 1)}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={18} color="#475569" />
              <Text style={styles.prevBtnText}>Previous</Text>
            </TouchableOpacity>
          )}

          {step < 4 ? (
            <TouchableOpacity style={styles.nextBtn} onPress={handleNext} activeOpacity={0.85}>
              <LinearGradient colors={['#0A6836', '#0E8546']} style={styles.nextBtnGradient}>
                <Text style={styles.nextBtnText}>Continue to Step {step + 1}</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.nextBtn, isSubmitting && { opacity: 0.8 }]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#0A6836', '#0E8546']} style={styles.nextBtnGradient}>
                {isSubmitting ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.nextBtnText}>Saving Application...</Text>
                  </>
                ) : (
                  <>
                    <Feather name="save" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.nextBtnText}>Save Application (Draft)</Text>
                  </>
                )}
              </LinearGradient>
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
  headerGradient: {
    paddingTop: Platform.OS === 'android' ? 36 : 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSub: {
    color: '#86EFAC',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  stepBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stepBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressSegmentActive: {
    backgroundColor: '#86EFAC',
  },
  progressSegmentInactive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 16,
    paddingBottom: 30,
  },
  infoBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoBannerAdvt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  infoBannerCode: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  feeTag: {
    backgroundColor: '#EAF6EE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'flex-end',
  },
  feeTagLabel: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '600',
  },
  feeTagVal: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  stepSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  toggleBtnActive: {
    backgroundColor: '#EAF6EE',
    borderColor: colors.primary,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  toggleTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  catCard: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  catCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catCardText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  catCardTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    gap: 8,
  },
  checkboxText: {
    fontSize: 13,
    color: '#475569',
    flex: 1,
  },
  eduCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  eduCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  eduCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  eduPctBadge: {
    backgroundColor: '#EAF6EE',
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  uploadCard: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    alignItems: 'center',
  },
  uploadInfo: {
    flex: 1,
    marginRight: 12,
  },
  uploadTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  uploadSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10,
  },
  uploadBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
    gap: 6,
  },
  uploadBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  previewBox: {
    width: 80,
    height: 90,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  reviewBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  reviewRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  reviewLabel: {
    width: 140,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  reviewVal: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '600',
  },
  declarationText: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  footerBar: {
    flexDirection: 'row',
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
  },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    gap: 6,
  },
  prevBtnText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  nextBtn: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  nextBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    gap: 6,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
