import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminActivateLoginApi } from '../services/api';

export default function AdminActivateLoginSection({
  showAlert,
  onBack,
}) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activatedUser, setActivatedUser] = useState(null);

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert('Required Field', 'Please enter candidate email address.');
      return;
    }

    // Basic email format check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address (e.g. candidate@example.com).');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await adminActivateLoginApi(cleanEmail);

      if (res.success) {
        setActivatedUser({
          email: cleanEmail,
          name: res.candidateName || 'Candidate',
          alreadyVerified: res.alreadyVerified,
        });

        showAlert && showAlert({
          type: res.alreadyVerified ? 'info' : 'success',
          title: res.alreadyVerified ? 'Already Active' : 'Account Activated',
          message: res.message || `Candidate account ${cleanEmail} is now active.`,
        });
      } else {
        setActivatedUser(null);
        showAlert && showAlert({
          type: 'error',
          title: 'Activation Failed',
          message: res.message || 'Could not find or activate candidate account.',
        });
      }
    } catch (_err) {
      showAlert && showAlert({
        type: 'error',
        title: 'Error',
        message: 'Network issue while activating login.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setEmail('');
    setActivatedUser(null);
  };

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
        <Text style={styles.mainTitle}>Activate Login</Text>
        <Text style={styles.mainSubtitle}>
          Manually verify candidate accounts and unlock login access for recruitment applications
        </Text>
      </View>

      {/* Main Card matching web portal screenshot layout */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderIcon}>
            <Ionicons name="shield-checkmark" size={18} color="#00A389" />
          </View>
          <Text style={styles.cardTitle}>Activate Login</Text>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.inputLabel}>
            Email <Text style={styles.requiredStar}>*</Text>
          </Text>

          <View style={styles.formRow}>
            {/* Email Input */}
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.textInput}
                placeholder="candidate@example.com"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {email ? (
                <TouchableOpacity onPress={() => setEmail('')}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitBtn, isSubmitting && styles.btnDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Success / Status Card */}
          {activatedUser && (
            <View style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Ionicons
                  name={activatedUser.alreadyVerified ? 'information-circle' : 'checkmark-circle'}
                  size={20}
                  color={activatedUser.alreadyVerified ? '#0284C7' : '#059669'}
                />
                <Text style={styles.resultTitle}>
                  {activatedUser.alreadyVerified ? 'Account Already Verified' : 'Account Successfully Activated'}
                </Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Candidate Name:</Text>
                <Text style={styles.resultValue}>{activatedUser.name}</Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Registered Email:</Text>
                <Text style={styles.resultValue}>{activatedUser.email}</Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Login Status:</Text>
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>Active & Verified</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.doneBtn}
                onPress={handleReset}
                activeOpacity={0.7}
              >
                <Text style={styles.doneBtnText}>Activate Another Account</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Helper Tips */}
          <View style={styles.helpBox}>
            <Ionicons name="bulb-outline" size={16} color="#0F766E" />
            <Text style={styles.helpText}>
              Use this tool when a student complains that they did not receive their email verification OTP. Activating here sets their account to verified so they can immediately sign in.
            </Text>
          </View>
        </View>
      </View>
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
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  cardBody: {
    padding: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  requiredStar: {
    color: '#EF4444',
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  submitBtn: {
    backgroundColor: '#00A389',
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 84,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  resultCard: {
    marginTop: 18,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: 10,
    padding: 14,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F766E',
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#E6FFFA',
  },
  resultLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  resultValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  activeBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  doneBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#0F766E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  doneBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  helpBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  helpText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    flex: 1,
  },
});
