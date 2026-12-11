import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Keyboard,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { adminChangeCandidatePasswordApi } from '../services/api';
import { updateCandidatePasswordLocally } from '../utils/authStorage';

export default function AdminCandidatePasswordSection({ showAlert, onBack }) {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Validate and submit
  const handleSave = async () => {
    Keyboard.dismiss();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      showAlert({
        type: 'warning',
        title: 'Email Required',
        message: 'Please enter the registered candidate email address.',
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      showAlert({
        type: 'warning',
        title: 'Invalid Email',
        message: 'Please enter a valid candidate email address.',
      });
      return;
    }

    if (!newPassword) {
      showAlert({
        type: 'warning',
        title: 'Password Required',
        message: 'Please enter the new password.',
      });
      return;
    }

    if (newPassword.length < 6) {
      showAlert({
        type: 'warning',
        title: 'Password Too Short',
        message: 'New password must be at least 6 characters in length.',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      showAlert({
        type: 'error',
        title: 'Password Mismatch',
        message: 'Confirm password does not match the new password. Please verify both fields.',
      });
      return;
    }

    setIsSaving(true);
    try {
      // 1. Call Backend Admin API (/api/admin/candidate/change-password)
      const res = await adminChangeCandidatePasswordApi(cleanEmail, newPassword);

      if (res.success) {
        // Also update locally in case user is testing offline demo accounts
        await updateCandidatePasswordLocally(cleanEmail, newPassword);

        showAlert({
          type: 'success',
          title: 'Password Updated',
          message: res.message || `Password for ${cleanEmail} has been updated successfully.`,
        });

        // Clear form
        setEmail('');
        setNewPassword('');
        setConfirmPassword('');
        return;
      }

      // Offline fallback: check local demo user
      if (res.isOffline) {
        const localRes = await updateCandidatePasswordLocally(cleanEmail, newPassword);
        if (localRes.success) {
          showAlert({
            type: 'success',
            title: 'Password Updated (Offline)',
            message: `Password for ${cleanEmail} has been updated in local candidate records.`,
          });
          setEmail('');
          setNewPassword('');
          setConfirmPassword('');
          return;
        }
      }

      showAlert({
        type: 'error',
        title: 'Update Failed',
        message: res.message || 'Unable to update candidate password. Please verify the email address.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setEmail('');
    setNewPassword('');
    setConfirmPassword('');
  };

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
              <MaterialCommunityIcons name="lock-reset" size={22} color="#0D9488" />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.cardTitle}>Candidate Change Password</Text>
              <Text style={styles.cardSubtitle}>
                Reset and update login password for registered recruitment candidates
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Form Fields */}
        <View style={styles.formContainer}>
          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Email<Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.inputWrapper}>
              <Feather name="mail" size={17} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                placeholder="candidate@example.com"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                selectionColor="#0D9488"
              />
              {email.length > 0 && (
                <TouchableOpacity onPress={() => setEmail('')} style={{ padding: 4 }}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* New Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              New Password<Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.inputWrapper}>
              <Feather name="lock" size={17} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                placeholder="New Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={setNewPassword}
                selectionColor="#0D9488"
              />
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
                style={styles.eyeBtn}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Confirm Password<Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.inputWrapper}>
              <Feather name="check-circle" size={17} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                placeholder="Confirm Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                selectionColor="#0D9488"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeBtn}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Actions Row */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              onPress={handleReset}
              style={styles.resetButton}
              activeOpacity={0.7}
              disabled={isSaving}
            >
              <Ionicons name="refresh-outline" size={16} color="#64748B" />
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              style={[styles.saveButton, isSaving && { opacity: 0.8 }]}
              activeOpacity={0.85}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.saveButtonText}>Updating...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="save-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.saveButtonText}>Save</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Security Help Note */}
        <View style={styles.infoBox}>
          <Ionicons name="shield-checkmark" size={18} color="#0D9488" style={{ marginTop: 2 }} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.infoBoxTitle}>Security Verification</Text>
            <Text style={styles.infoBoxText}>
              Updating password directly applies to the candidate&apos;s RMS account across both the web recruitment
              portal and the mobile application. Password must be at least 6 characters.
            </Text>
          </View>
        </View>
      </View>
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
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 18,
  },
  formContainer: {
    gap: 16,
  },
  inputGroup: {
    marginBottom: 2,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  requiredStar: {
    color: '#EF4444',
    fontWeight: '900',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#1E293B',
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeBtn: {
    padding: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 8,
    gap: 12,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D9488', // Web portal teal button
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 10,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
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
});
