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
import { adminChangePasswordApi } from '../services/api';
import { updateAdminPasswordLocally } from '../utils/authStorage';

export default function AdminChangePasswordSection({
  showAlert,
  onBack,
  currentUser,
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility toggles
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!currentPassword) {
      Alert.alert('Required Field', 'Please enter your current password.');
      return;
    }

    if (!newPassword) {
      Alert.alert('Required Field', 'Please enter your new password.');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Password Too Short', 'New password must be at least 6 characters long.');
      return;
    }

    if (!confirmPassword) {
      Alert.alert('Required Field', 'Please confirm your new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Password Mismatch', 'New Password and Confirm Password do not match.');
      return;
    }

    setIsSaving(true);
    try {
      const adminId = currentUser?.id;
      const adminEmail = currentUser?.email;

      const res = await adminChangePasswordApi(
        currentPassword,
        newPassword,
        confirmPassword,
        adminId,
        adminEmail
      );

      if (res.success) {
        // Update local session
        await updateAdminPasswordLocally(newPassword);

        showAlert && showAlert({
          type: 'success',
          title: 'Password Changed',
          message: res.message || 'Your administrator password has been updated successfully.',
        });

        // Reset fields
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        showAlert && showAlert({
          type: 'error',
          title: 'Update Failed',
          message: res.message || 'Could not update password. Please check your current password.',
        });
      }
    } catch (_err) {
      showAlert && showAlert({
        type: 'error',
        title: 'Error',
        message: 'Network issue while changing password.',
      });
    } finally {
      setIsSaving(false);
    }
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
        <Text style={styles.mainTitle}>Change Password</Text>
        <Text style={styles.mainSubtitle}>
          Update security credentials for your administrator account
        </Text>
      </View>

      {/* Main Card matching web portal layout */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderIcon}>
            <Ionicons name="key" size={18} color="#00A389" />
          </View>
          <Text style={styles.cardTitle}>Change Password</Text>
        </View>

        <View style={styles.cardBody}>
          {/* Field 1: Current Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Current Password <Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.passwordInputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.textInput}
                placeholder="Current Password"
                placeholderTextColor="#94A3B8"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrentPass}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowCurrentPass(!showCurrentPass)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showCurrentPass ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Field 2: New Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              New Password <Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.passwordInputWrap}>
              <Ionicons name="shield-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.textInput}
                placeholder="New Password (min 6 characters)"
                placeholderTextColor="#94A3B8"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPass}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowNewPass(!showNewPass)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showNewPass ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Field 3: Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Confirm Password <Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.passwordInputWrap}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.textInput}
                placeholder="Confirm Password"
                placeholderTextColor="#94A3B8"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPass}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPass(!showConfirmPass)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showConfirmPass ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.btnDisabled]}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save</Text>
              )}
            </TouchableOpacity>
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
  passwordInputWrap: {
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
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  saveBtn: {
    backgroundColor: '#00A389',
    height: 44,
    paddingHorizontal: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
