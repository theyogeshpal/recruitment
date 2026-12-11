import React, { useState, useRef, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons, Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { LIVE_PORTAL_BASE } from '../services/api';

/**
 * PayFeeWebViewModal
 *
 * Opens the SBI ePay fee payment page in a full-screen WebView modal.
 * URL format:  /api/Student/Job/Fee/{job_id}/{user_id}
 *
 * Props:
 *  visible        - boolean
 *  jobId          - numeric DB job id (not "VAC-xxx")
 *  appliedJobId   - DB applied_jobs.id (is_applied_id)
 *  userId         - numeric user id
 *  postName       - string, shown in header
 *  feeAmount      - number, shown in header
 *  onClose        - called on modal close
 *  onPaymentDone  - called when payment detected as success/fail (passes { success })
 */
export default function PayFeeWebViewModal({
  visible,
  jobId,
  appliedJobId,
  userId,
  postName = 'Job Application',
  feeAmount,
  onClose,
  onPaymentDone,
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [pageTitle, setPageTitle] = useState('');
  const webViewRef = useRef(null);

  // Payment gateway page URL
  const paymentUrl = `${LIVE_PORTAL_BASE}/api/Student/Job/Fee/${jobId}/${userId}`;

  // Success / Failure route patterns from backend api.php
  const SUCCESS_PATTERN = /Payment\/Successfull/i;
  const FAILED_PATTERN = /Payment\/Failed/i;
  const RECEIPT_PATTERN = /Payment\/Fee\/Print/i;

  const handleNavigationChange = useCallback(
    (navState) => {
      setCanGoBack(navState.canGoBack);
      const url = navState.url || '';

      if (SUCCESS_PATTERN.test(url) || RECEIPT_PATTERN.test(url)) {
        // Short delay so the success page is visible briefly
        setTimeout(() => {
          onPaymentDone && onPaymentDone({ success: true });
        }, 2000);
      } else if (FAILED_PATTERN.test(url)) {
        setTimeout(() => {
          onPaymentDone && onPaymentDone({ success: false });
        }, 1500);
      }
    },
    [onPaymentDone]
  );

  const handleGoBack = () => {
    if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    }
  };

  const handleClose = () => {
    Alert.alert(
      'Close Payment Page?',
      'Are you sure you want to leave? Your payment may not be complete.',
      [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Close',
          style: 'destructive',
          onPress: () => onClose && onClose(),
        },
      ]
    );
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleGoBack}
            style={[styles.headerBtn, !canGoBack && styles.headerBtnDisabled]}
            disabled={!canGoBack}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={22} color={canGoBack ? '#FFFFFF' : 'rgba(255,255,255,0.35)'} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {pageTitle || 'Fee Payment'}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {postName}
              {feeAmount ? `  •  ₹${feeAmount}` : ''}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TouchableOpacity
              onPress={() => Linking.openURL(paymentUrl)}
              style={styles.headerBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="external-link" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleClose} style={styles.headerBtn} activeOpacity={0.7}>
              <Feather name="x" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* SBI ePay Payment WebView */}
        <View style={styles.webViewContainer}>
          <WebView
            ref={webViewRef}
            source={{
              uri: paymentUrl,
              headers: {
                Referer: `${LIVE_PORTAL_BASE}/`,
                Origin: LIVE_PORTAL_BASE,
              },
            }}
            thirdPartyCookiesEnabled={true}
            sharedCookiesEnabled={true}
            onLoadStart={() => setIsLoading(true)}
            onLoadEnd={() => setIsLoading(false)}
            onTitleChange={(e) => setPageTitle(e.nativeEvent.title || '')}
            onNavigationStateChange={handleNavigationChange}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState={false}
            style={styles.webView}
            // Allow redirect back to payment success/fail routes
            originWhitelist={['*']}
            userAgent={
              Platform.OS === 'android'
                ? 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Mobile Safari/537.36'
                : 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
            }
          />

          {/* Loading Overlay */}
          {isLoading && (
            <View style={styles.loadingOverlay}>
              <View style={styles.loadingCard}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingTitle}>Opening Payment Page</Text>
                <Text style={styles.loadingSubtitle}>Connecting to SBI ePay gateway…</Text>
              </View>
            </View>
          )}
        </View>

        {/* Bottom Safety Note */}
        <View style={styles.secureBar}>
          <Ionicons name="lock-closed" size={12} color="#64748B" />
          <Text style={styles.secureText}>
            Secured by SBI ePay  •  All transactions are encrypted
          </Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtnDisabled: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webView: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingCard: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
    marginHorizontal: 40,
  },
  loadingTitle: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  loadingSubtitle: {
    marginTop: 6,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  secureBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
    gap: 5,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  secureText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },
});
