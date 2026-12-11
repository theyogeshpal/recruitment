import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Linking,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Ionicons, Feather } from '@expo/vector-icons';
import { colors } from '../theme/colors';

/**
 * PdfViewerModal
 *
 * Full-screen in-app PDF document viewer with an explicit Close option,
 * loading indicator, external browser fallback, and safe area handling.
 *
 * Props:
 *  - visible (boolean): Controls modal visibility
 *  - pdfUrl (string): Web URL of the PDF document
 *  - title (string): Document title shown in header (e.g. "Notification PDF")
 *  - subtitle (string): Optional subtitle (e.g. "Advt: 04/2025")
 *  - onClose (function): Callback invoked when user taps the Close button
 */
export default function PdfViewerModal({
  visible,
  pdfUrl,
  htmlContent,
  title = 'Notification PDF',
  subtitle = 'Official Document',
  onClose,
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  if (!visible) return null;

  // For Android, Google Docs viewer renders remote PDF files inside WebView reliably
  const isPdfExtension =
    pdfUrl && (pdfUrl.toLowerCase().includes('.pdf') || pdfUrl.toLowerCase().includes('/download/'));
  const viewerUri =
    Platform.OS === 'android' && isPdfExtension
      ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(pdfUrl)}`
      : pdfUrl;

  const handleOpenExternal = () => {
    if (pdfUrl) {
      Linking.openURL(pdfUrl).catch(() => {});
    }
  };

  const handleClose = () => {
    setIsLoading(true);
    setHasError(false);
    if (onClose) onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <StatusBar barStyle="light-content" backgroundColor="#06381D" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Header Bar */}
        <View style={styles.header}>
          {/* Prominent Close Button */}
          <TouchableOpacity
            onPress={handleClose}
            style={styles.closeBtn}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Close PDF"
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
            <Text style={styles.closeBtnText}>Close</Text>
          </TouchableOpacity>

          {/* Document Title / Subtitle */}
          <View style={styles.titleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.headerSub} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>

          {/* Action: Open in External Browser */}
          <TouchableOpacity
            onPress={handleOpenExternal}
            style={styles.actionBtn}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open in external browser"
          >
            <Feather name="external-link" size={19} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Content Body: WebView or Error fallback */}
        <View style={styles.content}>
          {htmlContent || viewerUri ? (
            <WebView
              source={htmlContent ? { html: htmlContent } : { uri: viewerUri }}
              style={styles.webView}
              onLoadStart={() => setIsLoading(true)}
              onLoadEnd={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
              javaScriptEnabled
              domStorageEnabled
              scalesPageToFit
              startInLoadingState={false}
            />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={56} color="#94A3B8" />
              <Text style={styles.errorTitle}>No PDF URL provided</Text>
              <Text style={styles.errorSub}>The document link could not be found.</Text>
            </View>
          )}

          {/* Loading Overlay */}
          {isLoading && !hasError && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={colors.primary || '#0B5E28'} />
              <Text style={styles.loadingText}>Loading document...</Text>
            </View>
          )}

          {/* Error / Fallback State */}
          {hasError && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={54} color="#EF4444" />
              <Text style={styles.errorTitle}>Unable to preview PDF directly</Text>
              <Text style={styles.errorSub}>
                Tap below to open or download this document via your default browser or PDF reader.
              </Text>
              <TouchableOpacity
                style={styles.fallbackBtn}
                onPress={handleOpenExternal}
                activeOpacity={0.8}
              >
                <Feather name="external-link" size={16} color="#FFFFFF" />
                <Text style={styles.fallbackBtnText}>Open in Browser / PDF App</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Footer Hint Bar */}
        <View style={styles.footerHintBar}>
          <Text style={styles.footerHintText}>
            Tap <Text style={{ fontWeight: '700' }}>Close</Text> above or press device Back to return
          </Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#06381D',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: '#06381D',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    gap: 4,
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  titleWrap: {
    flex: 1,
    marginHorizontal: 10,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  content: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  errorContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    zIndex: 11,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  fallbackBtn: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary || '#0B5E28',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    elevation: 2,
  },
  fallbackBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footerHintBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerHintText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
});
