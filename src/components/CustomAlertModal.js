import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

export default function CustomAlertModal({
  visible,
  type = 'info', // 'success' | 'error' | 'warning' | 'info'
  title,
  message,
  buttons = [{ text: 'OK' }],
  onClose,
}) {
  if (!visible) return null;

  const getAlertConfig = () => {
    switch (type) {
      case 'success':
        return {
          icon: <Ionicons name="checkmark-circle" size={32} color="#10B981" />,
          circleBg: '#ECFDF5',
          borderColor: '#A7F3D0',
          gradientColors: ['#0A6836', '#10B981'],
          defaultTitle: 'Success',
        };
      case 'error':
        return {
          icon: <Ionicons name="alert-circle" size={32} color="#EF4444" />,
          circleBg: '#FEF2F2',
          borderColor: '#FECACA',
          gradientColors: ['#B91C1C', '#EF4444'],
          defaultTitle: 'Error',
        };
      case 'warning':
        return {
          icon: <Feather name="alert-triangle" size={30} color="#F59E0B" />,
          circleBg: '#FFFBEB',
          borderColor: '#FDE68A',
          gradientColors: ['#D97706', '#F59E0B'],
          defaultTitle: 'Notice',
        };
      case 'info':
      default:
        return {
          icon: <MaterialCommunityIcons name="information" size={32} color="#0284C7" />,
          circleBg: '#F0F9FF',
          borderColor: '#BAE6FD',
          gradientColors: ['#0284C7', '#38BDF8'],
          defaultTitle: 'Information',
        };
    }
  };

  const config = getAlertConfig();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.alertCard}>
          {/* Top Decorative Ring Icon */}
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: config.circleBg, borderColor: config.borderColor },
            ]}
          >
            {config.icon}
          </View>

          {/* Title */}
          <Text style={styles.alertTitle}>{title || config.defaultTitle}</Text>

          {/* Message */}
          <Text style={styles.alertMessage}>{message}</Text>

          {/* Buttons Row */}
          <View
            style={[
              styles.buttonContainer,
              buttons.length > 2 && { flexDirection: 'column' },
            ]}
          >
            {buttons.map((btn, index) => {
              const isCancel =
                btn.style === 'cancel' || btn.text.toLowerCase() === 'cancel';
              const isPrimary = !isCancel && (index === buttons.length - 1 || buttons.length === 1);

              if (isPrimary) {
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.btnBase,
                      buttons.length === 2 && { flex: 1, marginLeft: 6 },
                      buttons.length > 2 && { width: '100%', marginBottom: 8 },
                    ]}
                    onPress={() => {
                      if (btn.onPress) btn.onPress();
                      onClose();
                    }}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={config.gradientColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryGradient}
                    >
                      <Text style={styles.primaryBtnText}>{btn.text}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.secondaryBtn,
                    buttons.length === 2 && { flex: 1, marginRight: 6 },
                    buttons.length > 2 && { width: '100%', marginBottom: 8 },
                  ]}
                  onPress={() => {
                    if (btn.onPress) btn.onPress();
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryBtnText}>{btn.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  alertCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    paddingTop: 28,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconWrapper: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  alertTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  alertMessage: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 22,
    paddingHorizontal: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnBase: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  primaryGradient: {
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryBtn: {
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secondaryBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '700',
  },
});
