import React, { useState, useEffect, useRef } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { loginCandidate } from '../utils/authStorage';
import { useAlert } from '../context/AlertContext';
import {
  getCaptchaApi,
  loginCandidateApi,
  requestLoginOtpApi,
  verifyLoginOtpApi,
  resendLoginOtpApi,
} from '../services/api';

export default function LoginScreen({ onNavigateToSignup, onLoginSuccess, onBrowseAsGuest }) {
  const { showAlert } = useAlert();
  const otpInputRef = useRef(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // OTP Verification States
  const [otpStep, setOtpStep] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [resendCountdown, setResendCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [demoUserData, setDemoUserData] = useState(null);

  const [captchaCode, setCaptchaCode] = useState(generateCaptcha);
  const [captchaKey, setCaptchaKey] = useState('');

  function generateCaptcha() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let res = '';
    for (let i = 0; i < 5; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
  }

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

  // Countdown timer for Resend OTP
  useEffect(() => {
    let timer = null;
    if (otpStep && resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [otpStep, resendCountdown]);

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

  const handleLogin = async () => {
    if (!identifier.trim()) {
      showAlert({
        type: 'warning',
        title: 'Required Field',
        message: 'Please enter your registered Email or 10-digit Mobile number.',
      });
      return;
    }
    if (!password) {
      showAlert({
        type: 'warning',
        title: 'Password Required',
        message: 'Please enter your password to login.',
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

    setIsLoggingIn(true);
    try {
      // 1. Static Admin bypass for development testing
      if (
        identifier.trim().toLowerCase() === 'admin@gmail.com' &&
        password === '123123123'
      ) {
        const staticAdminUser = {
          id: 999,
          fullName: 'University Administrator',
          fatherName: 'Dr. YS Parmar UHF Admin',
          email: 'admin@gmail.com',
          mobile: '9876543210',
          gender: 'Male',
          dob: '01/01/1985',
          userType: 1,
          isAdmin: true,
          applicationRef: 'ADMIN-PORTAL-MASTER',
        };

        if (onLoginSuccess) {
          onLoginSuccess(staticAdminUser);
        }
        return;
      }

      // 2. Request OTP verification from backend (Step 1)
      const otpRes = await requestLoginOtpApi(
        identifier.trim(),
        password,
        captchaInput.trim(),
        captchaKey || captchaInput.trim()
      );

      if (otpRes.success && otpRes.requiresOtp) {
        setOtpEmail(otpRes.email || identifier.trim());
        setMaskedEmail(otpRes.maskedEmail || identifier.trim());
        setOtpValue('');
        setOtpStep(true);
        setResendCountdown(60);
        setCanResend(false);
        setIsDemoSession(false);
        showAlert({
          type: 'success',
          title: 'OTP Dispatched',
          message: otpRes.message || `A 6-digit verification code has been sent to ${otpRes.maskedEmail}.`,
        });
        return;
      }

      // Fallback: If backend endpoint is not yet deployed (404), fall back to standard login
      if (otpRes.notSupported) {
        const directRes = await loginCandidateApi(
          identifier.trim(),
          password,
          captchaInput.trim(),
          captchaKey || captchaInput.trim()
        );
        if (directRes.success) {
          if (onLoginSuccess) {
            onLoginSuccess(directRes.user);
          }
          return;
        }
        showAlert({
          type: 'error',
          title: 'Authentication Failed',
          message: directRes.message || 'Invalid credentials or unable to reach server. Please check your details.',
        });
        refreshCaptcha();
        return;
      }

      // If offline / server unreachable, check local candidate storage
      if (otpRes.isOffline) {
        const localAuth = await loginCandidate(identifier.trim(), password);
        if (localAuth.success) {
          setDemoUserData(localAuth.user);
          setIsDemoSession(true);
          setOtpEmail(localAuth.user.email);
          const emailParts = (localAuth.user.email || '').split('@');
          const masked = (emailParts[0] ? emailParts[0].slice(0, 2) + '***' : 'c***') + '@' + (emailParts[1] || 'example.com');
          setMaskedEmail(masked);
          setOtpValue('');
          setOtpStep(true);
          setResendCountdown(60);
          setCanResend(false);
          showAlert({
            type: 'info',
            title: 'Offline / Demo Verification',
            message: 'For offline testing, enter OTP: 123456 to verify.',
          });
          return;
        }
      }

      // Backend returned error or invalid credentials
      showAlert({
        type: 'error',
        title: 'Authentication Failed',
        message: otpRes.message || 'Invalid credentials or unable to reach server. Please check your details.',
      });
      refreshCaptcha();
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpValue || otpValue.trim().length !== 6) {
      showAlert({
        type: 'warning',
        title: '6-Digit OTP Required',
        message: 'Please enter the complete 6-digit verification code.',
      });
      return;
    }

    setIsVerifyingOtp(true);
    try {
      if (isDemoSession) {
        if (otpValue.trim() === '123456') {
          showAlert({
            type: 'success',
            title: 'Verification Successful',
            message: 'OTP verified successfully.',
          });
          if (onLoginSuccess) {
            onLoginSuccess(demoUserData);
          }
          return;
        } else {
          showAlert({
            type: 'error',
            title: 'Invalid OTP',
            message: 'Incorrect OTP. For demo/offline mode, please enter 123456.',
          });
          return;
        }
      }

      const res = await verifyLoginOtpApi(otpEmail, otpValue.trim());
      if (res.success) {
        showAlert({
          type: 'success',
          title: 'Login Successful',
          message: 'Email OTP verified successfully. Welcome back!',
        });
        if (onLoginSuccess) {
          onLoginSuccess({
            ...res.user,
            token: res.token,
          });
        }
        return;
      }

      showAlert({
        type: 'error',
        title: 'Verification Failed',
        message: res.message || 'Invalid or expired OTP. Please check and try again.',
      });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend || isResendingOtp) return;
    setIsResendingOtp(true);
    try {
      if (isDemoSession) {
        setResendCountdown(60);
        setCanResend(false);
        showAlert({
          type: 'info',
          title: 'OTP Resent',
          message: 'A fresh demo verification code (123456) has been dispatched.',
        });
        return;
      }

      const res = await resendLoginOtpApi(otpEmail);
      if (res.success) {
        setResendCountdown(60);
        setCanResend(false);
        showAlert({
          type: 'success',
          title: 'OTP Resent',
          message: res.message || 'A fresh OTP has been sent to your email.',
        });
      } else {
        showAlert({
          type: 'error',
          title: 'Failed to Resend',
          message: res.message || 'Unable to resend OTP at this time.',
        });
      }
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleBackToLogin = () => {
    setOtpStep(false);
    setOtpValue('');
    setIsDemoSession(false);
    setDemoUserData(null);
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
          contentContainerStyle={[styles.contentContainer, { flexGrow: 1, paddingBottom: 50 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Gradient */}
          <LinearGradient
            colors={['#084F2A', '#0B6E3D', '#13874C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            <View style={styles.headerTopRow}>
              <TouchableOpacity
                onPress={onBrowseAsGuest}
                style={styles.guestPill}
                activeOpacity={0.8}
              >
                <Ionicons name="compass-outline" size={14} color="#FFFFFF" />
                <Text style={styles.guestPillText}>Browse Vacancies</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onNavigateToSignup}
                style={styles.topRegisterBtn}
                activeOpacity={0.8}
              >
                <Text style={styles.topRegisterText}>Register</Text>
                <Ionicons name="arrow-forward" size={13} color="#0B6E3D" />
              </TouchableOpacity>
            </View>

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
                <Text style={styles.portalTagText}>
                  {otpStep ? 'OTP VERIFICATION' : 'CANDIDATE LOGIN'}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* Login / OTP Card */}
          <View style={styles.card}>
            {!otpStep ? (
              <>
                <Text style={styles.welcomeTitle}>Welcome Back</Text>
                <Text style={styles.welcomeSubtitle}>
                  Log in to manage your recruitment applications & exam notifications
                </Text>

                {/* Email / Mobile */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Registered Email / Mobile</Text>
                  <View style={styles.inputWrapper}>
                    <Feather
                      name="user"
                      size={18}
                      color={colors.primary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="name@example.com or 10-digit mobile"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                      value={identifier}
                      onChangeText={setIdentifier}
                      selectionColor={colors.primary}
                    />
                  </View>
                </View>

                {/* Password */}
                <View style={styles.inputGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <TouchableOpacity
                      onPress={() =>
                        showAlert({
                          type: 'info',
                          title: 'Reset Password Helpdesk',
                          message:
                            'To reset your RMS account password, please contact the University Helpdesk at recruitment@yspuniversity.ac.in or request OTP on your registered phone.',
                        })
                      }
                    >
                      <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.inputWrapper}>
                    <Feather
                      name="lock"
                      size={18}
                      color={colors.primary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your password"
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

                {/* Captcha */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Security Captcha</Text>
                  <View style={styles.captchaRow}>
                    <View style={styles.captchaContainer}>
                      <Text style={styles.captchaStrike}>~~~~~~~</Text>
                      <Text style={styles.captchaText}>{captchaCode}</Text>
                      <TouchableOpacity onPress={refreshCaptcha} style={styles.refreshCaptchaBtn}>
                        <Ionicons name="refresh" size={16} color="#0B6E3D" />
                      </TouchableOpacity>
                    </View>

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

                {/* Login Button */}
                <TouchableOpacity
                  style={[
                    styles.submitButtonContainer,
                    isLoggingIn && { opacity: 0.8 },
                  ]}
                  onPress={handleLogin}
                  disabled={isLoggingIn}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#0A6836', '#0F964E']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.submitGradient}
                  >
                    {isLoggingIn ? (
                      <>
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.submitButtonText}>Verifying Details...</Text>
                      </>
                    ) : (
                      <>
                        <Feather name="log-in" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.submitButtonText}>Login to RMS Portal</Text>
                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Bottom Register Switch */}
                <View style={styles.bottomRegisterRow}>
                  <Text style={styles.bottomRegisterPrompt}>New Candidate? </Text>
                  <TouchableOpacity onPress={onNavigateToSignup}>
                    <Text style={styles.bottomRegisterLink}>Register Here</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* OTP Verification Step */
              <View style={styles.otpCardContainer}>
                <View style={styles.otpIconBadge}>
                  <MaterialCommunityIcons name="email-lock-outline" size={32} color="#0B6E3D" />
                </View>

                <Text style={styles.otpTitle}>Two-Step Verification</Text>
                <Text style={styles.otpSubtitle}>
                  For enhanced security, a 6-digit one-time verification password has been sent to your email.
                </Text>

                <View style={styles.maskedEmailBadge}>
                  <Feather name="mail" size={14} color="#0B6E3D" />
                  <Text style={styles.maskedEmailText}>{maskedEmail || otpEmail}</Text>
                </View>

                {/* 6-Digit OTP Boxes */}
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={() => otpInputRef.current?.focus()}
                  style={styles.otpBoxesWrapper}
                >
                  <View style={styles.otpBoxesRow}>
                    {[0, 1, 2, 3, 4, 5].map((index) => {
                      const char = otpValue[index] || '';
                      const isCurrent = otpValue.length === index;
                      return (
                        <View
                          key={index}
                          style={[
                            styles.otpDigitBox,
                            char ? styles.otpDigitBoxFilled : null,
                            isCurrent ? styles.otpDigitBoxCurrent : null,
                          ]}
                        >
                          <Text style={styles.otpDigitText}>{char}</Text>
                        </View>
                      );
                    })}
                  </View>

                  <TextInput
                    ref={otpInputRef}
                    style={styles.hiddenOtpInput}
                    value={otpValue}
                    onChangeText={(val) => setOtpValue(val.replace(/[^0-9]/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    maxLength={6}
                    autoFocus={true}
                    caretHidden={true}
                  />
                </TouchableOpacity>

                {/* Resend OTP Row */}
                <View style={styles.resendRow}>
                  {canResend ? (
                    <TouchableOpacity
                      onPress={handleResendOtp}
                      disabled={isResendingOtp}
                      style={styles.resendBtn}
                      activeOpacity={0.7}
                    >
                      {isResendingOtp ? (
                        <ActivityIndicator size="small" color="#0B6E3D" />
                      ) : (
                        <>
                          <Ionicons name="refresh" size={15} color="#0B6E3D" />
                          <Text style={styles.resendBtnText}>Resend OTP Code</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.resendCountdownBox}>
                      <Ionicons name="time-outline" size={15} color="#64748B" />
                      <Text style={styles.resendCountdownText}>
                        Resend code in <Text style={{ fontWeight: '700', color: '#0B6E3D' }}>{resendCountdown}s</Text>
                      </Text>
                    </View>
                  )}
                </View>

                {/* Verify & Sign In CTA */}
                <TouchableOpacity
                  style={[
                    styles.submitButtonContainer,
                    (isVerifyingOtp || otpValue.length !== 6) && { opacity: 0.8 },
                  ]}
                  onPress={handleVerifyOtp}
                  disabled={isVerifyingOtp || otpValue.length !== 6}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#0A6836', '#0F964E']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.submitGradient}
                  >
                    {isVerifyingOtp ? (
                      <>
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.submitButtonText}>Verifying OTP...</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="shield-checkmark-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.submitButtonText}>Verify & Sign In</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Back to Login / Change Credentials */}
                <TouchableOpacity
                  onPress={handleBackToLogin}
                  style={styles.backToLoginBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={15} color="#64748B" />
                  <Text style={styles.backToLoginText}>Change Email or Password</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Guest Access Card */}
          <TouchableOpacity
            style={styles.guestCard}
            onPress={onBrowseAsGuest}
            activeOpacity={0.8}
          >
            <View style={styles.guestCardLeft}>
              <View style={styles.guestIconCircle}>
                <MaterialCommunityIcons name="briefcase-search-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.guestCardTitle}>Explore Vacancies as Guest</Text>
                <Text style={styles.guestCardSubtitle}>
                  View all active notifications and eligibility criteria
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  headerGradient: {
    paddingTop: Platform.OS === 'android' ? 36 : 16,
    paddingBottom: 26,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  guestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  guestPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  topRegisterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  topRegisterText: {
    color: '#0B6E3D',
    fontWeight: '800',
    fontSize: 12,
    marginRight: 4,
  },
  brandContainer: {
    alignItems: 'center',
  },
  logoWrapper: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#FFFFFF',
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 4,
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
  },
  univSub: {
    color: '#D1FAE5',
    fontSize: 12,
    marginTop: 4,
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

  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 18,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E6ECE9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  forgotPasswordText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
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
  eyeButton: {
    padding: 6,
  },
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
    fontSize: 20,
    letterSpacing: 2,
    fontWeight: '900',
  },
  captchaText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 19,
    fontWeight: '900',
    color: '#1E293B',
    letterSpacing: 3,
    transform: [{ skewX: '-10deg' }],
  },
  refreshCaptchaBtn: {
    marginLeft: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 5,
  },

  submitButtonContainer: {
    marginTop: 10,
    borderRadius: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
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
  },
  bottomRegisterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  bottomRegisterPrompt: {
    fontSize: 14,
    color: '#64748B',
  },
  bottomRegisterLink: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },

  /* OTP Two-Factor Styles */
  otpCardContainer: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  otpIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EAF6EE',
    borderWidth: 1.5,
    borderColor: '#C6E8D2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  otpTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  otpSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  maskedEmailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
    marginBottom: 16,
  },
  maskedEmailText: {
    color: '#0B6E3D',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 7,
  },
  otpBoxesWrapper: {
    width: '100%',
    position: 'relative',
    marginVertical: 10,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 4,
  },
  otpDigitBox: {
    width: 44,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigitBoxFilled: {
    borderColor: '#0B6E3D',
    backgroundColor: '#F0FDF4',
  },
  otpDigitBoxCurrent: {
    borderColor: '#0B6E3D',
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
  },
  otpDigitText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
  },
  hiddenOtpInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
  },
  resendRow: {
    marginTop: 14,
    marginBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  resendBtnText: {
    color: '#0B6E3D',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 6,
  },
  resendCountdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  resendCountdownText: {
    color: '#64748B',
    fontSize: 13,
    marginLeft: 6,
  },
  backToLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 8,
  },
  backToLoginText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 6,
  },

  guestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E6ECE9',
  },
  guestCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  guestIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAF6EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  guestCardSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
