import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  Animated,
  Dimensions,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ onFinish }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const textFadeAnim = useRef(new Animated.Value(0)).current;
  const bottomAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    // 1. Logo pop & fade in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. University Text & Badges fade in
      Animated.parallel([
        Animated.timing(textFadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(bottomAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    });

    // 3. Smooth transition to main app after 2.4 seconds
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        if (onFinish) onFinish();
      });
    }, 2400);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#052E16" />

      {/* Deep Forest Emerald Gradient Background */}
      <LinearGradient
        colors={['#052E16', '#084F2A', '#0B6E3D', '#042211']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.gradient}
      >
        {/* Decorative Ambient Background Rings */}
        <View style={styles.ambientCircleOuter} />
        <View style={styles.ambientCircleInner} />

        {/* Center Animated Brand Content */}
        <Animated.View
          style={[
            styles.centerContent,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Frosted Logo Badge */}
          <View style={styles.logoBadgeContainer}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../assets/logo_ysp.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
          </View>

          {/* University Name & Accreditations */}
          <Animated.View style={{ opacity: textFadeAnim, alignItems: 'center' }}>
            <View style={styles.accreditationPill}>
              <Text style={styles.accreditationText}>ICAR ACCREDITED STATE UNIVERSITY</Text>
            </View>

            <Text style={styles.univNameMain}>DR. YASHWANT SINGH PARMAR</Text>
            <Text style={styles.univNameSub}>
              UNIVERSITY OF HORTICULTURE & FORESTRY
            </Text>
            <Text style={styles.univLocation}>NAUNI, SOLAN (H.P.) 173230</Text>

            {/* Ornamental Gold Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <View style={styles.dividerDiamond} />
              <View style={styles.dividerLine} />
            </View>

            {/* Portal Badge */}
            <View style={styles.portalBadge}>
              <Text style={styles.portalBadgeTitle}>
                RECRUITMENT MANAGEMENT SYSTEM
              </Text>
              <Text style={styles.portalBadgeSub}>Candidate Recruitment Portal</Text>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Footer Area with Loader & Govt Credit */}
        <Animated.View
          style={[
            styles.footer,
            {
              opacity: textFadeAnim,
              transform: [{ translateY: bottomAnim }],
            },
          ]}
        >
          <ActivityIndicator size="small" color="#86EFAC" style={{ marginBottom: 12 }} />
          <Text style={styles.loadingText}>Initializing Recruitment Portal...</Text>
          <Text style={styles.copyrightText}>
            © 2026 Dr. YSP University of Horticulture & Forestry
          </Text>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#052E16',
  },
  gradient: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Platform.OS === 'android' ? 50 : 60,
    paddingHorizontal: 20,
  },
  ambientCircleOuter: {
    position: 'absolute',
    width: width * 1.3,
    height: width * 1.3,
    borderRadius: (width * 1.3) / 2,
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.08)',
    top: -width * 0.3,
  },
  ambientCircleInner: {
    position: 'absolute',
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: (width * 0.9) / 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    top: -width * 0.1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  logoBadgeContainer: {
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 16,
  },
  logoBadge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FDE047', // Warm University Gold Rim
    padding: 10,
  },
  logoImage: {
    width: '90%',
    height: '90%',
  },
  accreditationPill: {
    backgroundColor: 'rgba(253, 224, 71, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(253, 224, 71, 0.3)',
    marginBottom: 12,
  },
  accreditationText: {
    color: '#FEF08A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  univNameMain: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  univNameSub: {
    fontSize: 13,
    fontWeight: '700',
    color: '#86EFAC',
    letterSpacing: 0.4,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
    paddingHorizontal: 10,
  },
  univLocation: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '60%',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dividerDiamond: {
    width: 6,
    height: 6,
    transform: [{ rotate: '45deg' }],
    backgroundColor: '#FDE047',
    marginHorizontal: 8,
  },
  portalBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  portalBadgeTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  portalBadgeSub: {
    fontSize: 10,
    color: '#86EFAC',
    marginTop: 2,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    width: '100%',
  },
  loadingText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  copyrightText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    textAlign: 'center',
  },
});
