import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { registerCandidate } from '../utils/authStorage';
import CalendarDatePicker from '../components/CalendarDatePicker';
import { useAlert } from '../context/AlertContext';
import { getCaptchaApi, registerCandidateApi } from '../services/api';

export default function SignupScreen({ onNavigateToLogin, onNavigateToHome, onRegisterSuccess }) {
  const { showAlert } = useAlert();

  // Form fields matching image 2
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [gender, setGender] = useState('Male');
  const [dob, setDob] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [authorized, setAuthorized] = useState(false);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaCode, setCaptchaCode] = useState(generateCaptcha);
  const [captchaKey, setCaptchaKey] = useState('');

  function generateCaptcha() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Load captcha from backend on mount
  useEffect(() => {
    async function loadCaptcha() {
      const res = await getCaptchaApi();
      if (res.success) {
        setCaptchaCode(res.captcha);
        setCaptchaKey(res.captchaKey);
      }
    }
    loadCaptcha();
  }, []);

  const refreshCaptcha = async () => {
    setCaptchaInput('');
    const res = await getCaptchaApi();
    if (res.success) {
      setCaptchaCode(res.captcha);
      setCaptchaKey(res.captchaKey);
    } else {
      setCaptchaCode(generateCaptcha());
      setCaptchaKey('');
    }
  };

  const handleRegister = async () => {
    if (!fullName.trim()) {
      showAlert({
        type: 'warning',
        title: 'Required Field',
        message: 'Please enter your Full Name as in matriculation certificate.',
      });
      return;
    }
    if (!fatherName.trim()) {
      showAlert({
        type: 'warning',
        title: 'Required Field',
        message: "Please enter your Father's Name as in matriculation certificate.",
      });
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      showAlert({
        type: 'error',
        title: 'Invalid Email',
        message: 'Please enter a valid registered email address.',
      });
      return;
    }
    if (!mobile.trim() || mobile.length < 10) {
      showAlert({
        type: 'error',
        title: 'Invalid Mobile',
        message: 'Please enter a valid 10-digit mobile number.',
      });
      return;
    }
    if (!dob.trim()) {
      showAlert({
        type: 'warning',
        title: 'Date of Birth Required',
        message: 'Please select your Date of Birth using the calendar.',
      });
      return;
    }
    if (!password || password.length < 6) {
      showAlert({
        type: 'error',
        title: 'Weak Password',
        message: 'Password must be at least 6 characters long.',
      });
      return;
    }
    if (password !== confirmPassword) {
      showAlert({
        type: 'error',
        title: 'Password Mismatch',
        message: 'Password and Confirm Password do not match. Please verify.',
      });
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captchaCode.toUpperCase()) {
      showAlert({
        type: 'error',
        title: 'Invalid Captcha',
        message: 'Captcha entered does not match the image. Please try again.',
      });
      refreshCaptcha();
      return;
    }
    if (!authorized) {
      showAlert({
        type: 'warning',
        title: 'Consent Required',
        message: 'Please accept the authorization disclaimer to proceed with registration.',
      });
      return;
    }

    // Convert dd/mm/yyyy to yyyy-mm-dd if needed for Laravel validator
    let formattedDob = dob.trim();
    if (formattedDob.includes('/')) {
      const parts = formattedDob.split('/');
      if (parts.length === 3) {
        formattedDob = `${parts[2]}-${parts[1]}-${parts[0]}`; // YYYY-MM-DD
      }
    }

    setIsSubmitting(true);
    try {
      // Try backend API registration first
      const apiResult = await registerCandidateApi({
        name: fullName.trim(),
        father_name: fatherName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        gender,
        dob: formattedDob,
        password,
        password_confirmation: confirmPassword,
        captcha: captchaInput.trim(),
        captchaKey: captchaKey || captchaInput.trim(),
        authorize: 1,
      });

      if (apiResult.success) {
        // Backend registration successful
        showAlert({
          type: 'success',
          title: 'Registration Successful!',
          message: `Welcome, ${apiResult.user.fullName}!\nYour candidate account has been registered with the University RMS portal.`,
          buttons: [
            {
              text: 'Open Profile Panel →',
              onPress: () => {
                if (onRegisterSuccess) {
                  onRegisterSuccess(apiResult.user);
                }
              },
            },
          ],
        });
        return;
      }

      // If backend returned a validation error or failure, show live server error
      showAlert({
        type: 'error',
        title: 'Registration Error',
        message: apiResult.message || 'Registration failed on server. Please check all fields.',
      });
      refreshCaptcha();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        enabled={Platform.OS !== 'web'}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={[styles.contentContainer, { paddingBottom: 60 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Brand Banner Header */}
          <LinearGradient
            colors={['#084F2A', '#0B6E3D', '#13874C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            <View style={styles.headerTopRow}>
              <TouchableOpacity
                onPress={onNavigateToHome}
                style={styles.backButton}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={16} color="#FFFFFF" />
                <Text style={styles.backButtonText}>Vacancies</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onNavigateToLogin}
                style={styles.topLoginButton}
                activeOpacity={0.8}
              >
                <Text style={styles.topLoginButtonText}>Login</Text>
                <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* University Logo & Titles */}
            <View style={styles.brandContainer}>
              <View style={styles.logoWrapper}>
                <Image
                  source={require('../../assets/logo_ysp.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.univName}>
                Dr. Yashwant Singh Parmar University of Horticulture & Forestry
              </Text>
              <Text style={styles.univSub}>Nauni - Solan 173230 (HP), INDIA</Text>
              <View style={styles.portalTagContainer}>
                <Text style={styles.portalTagText}>RECRUITMENT MANAGEMENT SYSTEM</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Form Header */}
          <View style={styles.formTitleRow}>
            <View>
              <Text style={styles.pageTitle}>Candidate Registration</Text>
              <Text style={styles.pageSubtitle}>Fill in your details as per matriculation records</Text>
            </View>
          </View>

          {/* CARD 1: PERSONAL INFORMATION */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconBox, { backgroundColor: '#EAF6EE' }]}>
                <Feather name="user" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Personal Details</Text>
                <Text style={styles.cardSubtitle}>As given in matriculation certificate</Text>
              </View>
            </View>

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Full Name <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Feather name="user" size={18} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter full name (as in matriculation)"
                  placeholderTextColor="#94A3B8"
                  value={fullName}
                  onChangeText={setFullName}
                  selectionColor={colors.primary}
                />
              </View>
            </View>

            {/* Father's Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Father's Name <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="people-outline" size={18} color={colors.primary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter father's name (as in matriculation)"
                  placeholderTextColor="#94A3B8"
                  value={fatherName}
                  onChangeText={setFatherName}
                  selectionColor={colors.primary}
                />
              </View>
            </View>

            {/* Gender Selection & DOB Row */}
            <View style={styles.row}>
              {/* Gender */}
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>
                  Gender <Text style={styles.requiredStar}>*</Text>
                </Text>
                <View style={styles.genderContainer}>
                  {['Male', 'Female', 'Other'].map((g) => {
                    const isSelected = gender === g;
                    return (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setGender(g)}
                        style={[
                          styles.genderPill,
                          isSelected && styles.genderPillActive,
                        ]}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.genderPillText,
                            isSelected && styles.genderPillTextActive,
                          ]}
                        >
                          {g}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* DOB */}
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>
                  Date of Birth <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TouchableOpacity
                  style={styles.inputWrapper}
                  onPress={() => setShowDatePicker(true)}
                  activeOpacity={0.7}
                >
                  <Feather name="calendar" size={18} color={colors.primary} style={styles.inputIcon} />
                  <Text style={[styles.dateDisplayText, !dob && styles.placeholderText]}>
                    {dob || 'DD / MM / YYYY'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* CARD 2: CONTACT INFORMATION */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Feather name="phone-call" size={18} color="#2563EB" />
              </View>
              <View>
                <Text style={styles.cardTitle}>Contact Information</Text>
                <Text style={styles.cardSubtitle}>For communications & exam alerts</Text>
              </View>
            </View>

            {/* Email-Id */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Email Address <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Feather name="mail" size={18} color="#2563EB" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  selectionColor={colors.primary}
                />
              </View>
            </View>

            {/* Mobile Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Mobile Number <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <View style={styles.countryCodeBadge}>
                  <Text style={styles.countryCodeText}>+91</Text>
                </View>
                <TextInput
                  style={[styles.input, { paddingLeft: 8 }]}
                  placeholder="10-digit mobile number"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={mobile}
                  onChangeText={setMobile}
                  selectionColor={colors.primary}
                />
              </View>
            </View>
          </View>

          {/* CARD 3: SECURITY & VERIFICATION */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconBox, { backgroundColor: '#FDF2F8' }]}>
                <Feather name="shield" size={18} color="#DB2777" />
              </View>
              <View>
                <Text style={styles.cardTitle}>Security & Credentials</Text>
                <Text style={styles.cardSubtitle}>Create secure login password</Text>
              </View>
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Password <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Feather name="lock" size={18} color="#DB2777" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter new password (min. 6 chars)"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  selectionColor={colors.primary}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Confirm Password <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  confirmPassword && password !== confirmPassword && styles.inputWrapperError,
                ]}
              >
                <Feather name="lock" size={18} color="#DB2777" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Re-enter your password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  selectionColor={colors.primary}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeButton}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
              {confirmPassword.length > 0 && (
                <View style={styles.passwordMatchNotice}>
                  <Ionicons
                    name={password === confirmPassword ? 'checkmark-circle' : 'close-circle'}
                    size={14}
                    color={password === confirmPassword ? '#16A34A' : '#DC2626'}
                  />
                  <Text
                    style={[
                      styles.passwordMatchText,
                      { color: password === confirmPassword ? '#16A34A' : '#DC2626' },
                    ]}
                  >
                    {password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}
                  </Text>
                </View>
              )}
            </View>

            {/* Captcha Section */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Security Captcha <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.captchaRow}>
                {/* Visual Captcha Box */}
                <View style={styles.captchaContainer}>
                  <Text style={styles.captchaStrike}>~~~~~~~~</Text>
                  <Text style={styles.captchaText}>{captchaCode}</Text>
                  <TouchableOpacity
                    onPress={refreshCaptcha}
                    style={styles.refreshCaptchaBtn}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="refresh" size={16} color="#0B6E3D" />
                  </TouchableOpacity>
                </View>

                {/* Captcha Input */}
                <View style={[styles.inputWrapper, { flex: 1, marginLeft: 10 }]}>
                  <Ionicons name="shield-outline" size={18} color={colors.primary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter Captcha"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={captchaInput}
                    onChangeText={setCaptchaInput}
                    maxLength={6}
                    selectionColor={colors.primary}
                  />
                </View>
              </View>
            </View>
          </View>

          {/* CARD 4: CONSENT & AUTHORIZATION */}
          <View style={styles.consentCard}>
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setAuthorized(!authorized)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.checkboxBox,
                  authorized && styles.checkboxBoxChecked,
                ]}
              >
                {authorized && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
              </View>
              <Text style={styles.consentText}>
                I authorize <Text style={styles.boldText}>Dr. Yashwant Singh Parmar University of Horticulture & Forestry</Text> Nauni, Solan to contact me with updates and notifications via Email, SMS, WhatsApp and Call. This will override the registry on DND / NDNC.
              </Text>
            </TouchableOpacity>
          </View>

          {/* SUBMIT BUTTON */}
          <TouchableOpacity
            style={[
              styles.submitButtonContainer,
              isSubmitting && { opacity: 0.8 },
            ]}
            onPress={handleRegister}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#0A6836', '#0F964E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitGradient}
            >
              {isSubmitting ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.submitButtonText}>Creating Account...</Text>
                </>
              ) : (
                <>
                  <MaterialCommunityIcons name="account-plus-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.submitButtonText}>Create Account</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* BOTTOM LOGIN LINK */}
          <View style={styles.bottomLoginRow}>
            <Text style={styles.bottomLoginPrompt}>Already registered with RMS? </Text>
            <TouchableOpacity onPress={onNavigateToLogin}>
              <Text style={styles.bottomLoginLink}>Login Here</Text>
            </TouchableOpacity>
          </View>

          {/* Official Footer Note */}
          <View style={styles.footerInfo}>
            <Text style={styles.footerCopyright}>
              © 1985-2026 Dr. Yashwant Singh Parmar University of Horticulture & Forestry.
            </Text>
            <Text style={styles.footerSub}>Nauni, Solan (HP), India</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Calendar Date Picker Modal */}
      <CalendarDatePicker
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelectDate={(formattedDate) => setDob(formattedDate)}
        currentDateString={dob}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#084F2A',
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingBottom: 40,
  },

  /* Header Gradient Banner */
  headerGradient: {
    paddingTop: Platform.OS === 'android' ? 36 : 16,
    paddingBottom: 26,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  headerBadgeText: {
    color: '#EAF6EE',
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 5,
  },
  topLoginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  topLoginButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
    marginRight: 4,
  },
  brandContainer: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  logoWrapper: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  univName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 22,
    letterSpacing: 0.2,
  },
  univSub: {
    color: '#D1FAE5',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '500',
  },
  portalTagContainer: {
    marginTop: 10,
    backgroundColor: '#EAB308',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  portalTagText: {
    color: '#1C1917',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  /* Form Title Header */
  formTitleRow: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
  },

  /* Grouped Cards */
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E6ECE9',
    shadowColor: '#0B6E3D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cardIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },

  /* Input Elements */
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
    color: '#DC2626',
    fontWeight: '700',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  inputWrapperError: {
    borderColor: '#DC2626',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  dateDisplayText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '600',
    paddingVertical: 8,
  },
  placeholderText: {
    color: '#94A3B8',
    fontWeight: '400',
  },
  eyeButton: {
    padding: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  /* Gender Segmented Control */
  genderContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    height: 48,
    alignItems: 'center',
  },
  genderPill: {
    flex: 1,
    height: '100%',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderPillActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  genderPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  genderPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Country Code Badge */
  countryCodeBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 8,
  },
  countryCodeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },

  /* Password Match Alert */
  passwordMatchNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    marginLeft: 2,
  },
  passwordMatchText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },

  /* Captcha Box */
  captchaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  captchaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    position: 'relative',
    overflow: 'hidden',
  },
  captchaStrike: {
    position: 'absolute',
    color: 'rgba(100, 116, 139, 0.4)',
    fontSize: 22,
    letterSpacing: 2,
    fontWeight: '900',
  },
  captchaText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 20,
    fontWeight: '900',
    color: '#1E293B',
    letterSpacing: 4,
    transform: [{ skewX: '-12deg' }],
  },
  refreshCaptchaBtn: {
    marginLeft: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },

  /* Consent Disclaimer Card */
  consentCard: {
    backgroundColor: '#F8FAFC',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginRight: 12,
  },
  checkboxBoxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
    color: '#1E293B',
  },

  /* Submit Button */
  submitButtonContainer: {
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  submitGradient: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Bottom Login Link */
  bottomLoginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  bottomLoginPrompt: {
    fontSize: 14,
    color: '#64748B',
  },
  bottomLoginLink: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },

  /* Footer */
  footerInfo: {
    marginTop: 26,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  footerCopyright: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
  },
  footerSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
});
