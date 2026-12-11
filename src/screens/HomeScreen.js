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
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import VacancyCard from '../components/VacancyCard';
import { useAlert } from '../context/AlertContext';
import { getPublicVacanciesApi } from '../services/api';

export default function HomeScreen({
  onNavigateToLogin,
  onNavigateToSignup,
  currentUser,
  onNavigateToDashboard,
}) {
  const { showAlert } = useAlert();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('current');
  const [vacanciesList, setVacanciesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isLiveServer, setIsLiveServer] = useState(false);

  const loadBackendVacancies = async () => {
    try {
      const res = await getPublicVacanciesApi();
      if (res.success && (res.currentVacancies?.length || res.pastVacancies?.length)) {
        setVacanciesList([...(res.currentVacancies || []), ...(res.pastVacancies || [])]);
        setIsLiveServer(true);
      } else {
        setIsLiveServer(false);
      }
    } catch {
      setIsLiveServer(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBackendVacancies();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBackendVacancies();
    setRefreshing(false);
  };

  const currentCount = vacanciesList.filter((v) => !v.isPast).length;
  const pastCount = vacanciesList.filter((v) => v.isPast).length;

  const filteredVacancies = vacanciesList.filter((v) => {
    const isTargetTab = activeFilter === 'current' ? !v.isPast : v.isPast;
    if (!isTargetTab) return false;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;

    return (
      v.title.toLowerCase().includes(query) ||
      (v.department && v.department.toLowerCase().includes(query)) ||
      v.postCode.toLowerCase().includes(query) ||
      v.advertisementNo.toLowerCase().includes(query)
    );
  });

  const handleApply = (vacancy) => {
    if (!currentUser) {
      showAlert({
        type: 'info',
        title: 'Candidate Login Required',
        message: `To apply for "${vacancy.title}", please log in or register a new candidate account.`,
        buttons: [
          { text: 'Register Now', onPress: onNavigateToSignup },
          { text: 'Login Here', onPress: onNavigateToLogin },
          { text: 'Cancel', style: 'cancel' },
        ],
      });
    } else {
      showAlert({
        type: 'info',
        title: 'Confirm Application',
        message: `Submit your candidate application for "${vacancy.title}" (Post Code: ${vacancy.postCode})?`,
        buttons: [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Submit Application →',
            onPress: () => {
              showAlert({
                type: 'success',
                title: 'Application Submitted!',
                message:
                  'Your recruitment application has been submitted successfully! You can track its evaluation status in your User Dashboard.',
                buttons: [
                  { text: 'Open Dashboard', onPress: onNavigateToDashboard },
                  { text: 'Close', style: 'cancel' },
                ],
              });
            },
          },
        ],
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Top Header Banner */}
        <LinearGradient
          colors={['#084F2A', '#0B6E3D', '#13874C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.topBar}>
            <View style={styles.logoTitleRow}>
              <View style={styles.headerLogoContainer}>
                <Image
                  source={require('../../assets/logo_ysp.png')}
                  style={styles.headerLogo}
                  resizeMode="contain"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.brandTitle}>Dr. YSP UHF Recruitment</Text>
                <Text style={styles.brandSubtitle}>Nauni - Solan (H.P.)</Text>
              </View>
            </View>

            {currentUser ? (
              <TouchableOpacity
                style={styles.profileBadge}
                onPress={onNavigateToDashboard}
                activeOpacity={0.8}
              >
                <Ionicons name="person-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.profileBadgeText}>Dashboard</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.authBtnGroup}>
                <TouchableOpacity
                  style={styles.loginBtn}
                  onPress={onNavigateToLogin}
                  activeOpacity={0.8}
                >
                  <Text style={styles.loginBtnText}>Login</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.signupBtn}
                  onPress={onNavigateToSignup}
                  activeOpacity={0.8}
                >
                  <Text style={styles.signupBtnText}>Register</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Banner Tag */}
          <View style={styles.heroTextContainer}>
            <Text style={styles.heroMainText}>
              {activeFilter === 'current' ? 'Current Vacancies' : 'Past Vacancies'}
            </Text>
            <Text style={styles.heroSubText}>
              {activeFilter === 'current'
                ? 'Explore active job openings and apply online directly through the portal.'
                : 'Browse concluded recruitment notifications.'}
            </Text>
          </View>

          {/* Search Box */}
          <View style={styles.searchWrapper}>
            <Feather name="search" size={18} color="#0B6E3D" style={{ marginRight: 8 }} />
            <TextInput
              style={[styles.searchInput, Platform.OS === 'web' && { outlineStyle: 'none' }]}
              placeholder={
                activeFilter === 'current'
                  ? 'Search active vacancies by post, subject, or code...'
                  : 'Search past notifications by advt no., post...'
              }
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              selectionColor={colors.primary}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </LinearGradient>

        {/* Major 2 Filters (Current Vacancies vs Past Vacancies) */}
        <View style={styles.filterSection}>
          <View style={styles.segmentedContainer}>
            <TouchableOpacity
              style={[
                styles.filterTab,
                activeFilter === 'current' && styles.filterTabActive,
              ]}
              onPress={() => setActiveFilter('current')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="briefcase-check-outline"
                size={18}
                color={activeFilter === 'current' ? colors.primary : '#64748B'}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.filterTabText,
                  activeFilter === 'current' && styles.filterTabTextActive,
                ]}
              >
                Current Vacancies
              </Text>
              <View
                style={[
                  styles.countBadge,
                  activeFilter === 'current' && styles.countBadgeActive,
                ]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    activeFilter === 'current' && styles.countBadgeTextActive,
                  ]}
                >
                  {currentCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterTab,
                activeFilter === 'past' && styles.filterTabActive,
              ]}
              onPress={() => setActiveFilter('past')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="history"
                size={18}
                color={activeFilter === 'past' ? colors.primary : '#64748B'}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.filterTabText,
                  activeFilter === 'past' && styles.filterTabTextActive,
                ]}
              >
                Past Vacancies
              </Text>
              <View
                style={[
                  styles.countBadge,
                  activeFilter === 'past' && styles.countBadgeActive,
                ]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    activeFilter === 'past' && styles.countBadgeTextActive,
                  ]}
                >
                  {pastCount}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Vacancies List */}
        <View style={styles.listSection}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionHeading}>
              {activeFilter === 'current' ? 'Live Notifications' : 'Archived Notifications'} ({filteredVacancies.length})
            </Text>
            <Text style={activeFilter === 'current' ? styles.liveIndicator : styles.pastIndicator}>
              {activeFilter === 'current' ? '● Accepting Applications' : '● Window Closed'}
            </Text>
          </View>

          {isLoading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 12, color: colors.textSecondary, fontSize: 13, fontWeight: '500' }}>
                Fetching live notifications from university portal...
              </Text>
            </View>
          ) : filteredVacancies.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name={activeFilter === 'current' ? 'briefcase-search' : 'file-search'}
                size={40}
                color="#94A3B8"
              />
              <Text style={styles.emptyStateTitle}>No Vacancies Found</Text>
              <Text style={styles.emptyStateText}>
                {searchQuery
                  ? `No vacancies match your search query "${searchQuery}". Try a different keyword.`
                  : 'No recruitment notifications available on the portal currently.'}
              </Text>
            </View>
          ) : (
            filteredVacancies.map((item) => (
              <VacancyCard
                key={item.id}
                vacancy={item}
                onApply={handleApply}
                onNavigateToLogin={onNavigateToLogin}
                onNavigateToSignup={onNavigateToSignup}
                currentUser={currentUser}
              />
            ))
          )}
        </View>
      </ScrollView>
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
    paddingBottom: 22,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  headerLogoContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  brandSubtitle: {
    fontSize: 11,
    color: '#D1FAE5',
  },
  authBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginRight: 6,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  signupBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  signupBtnText: {
    color: '#0B6E3D',
    fontSize: 12,
    fontWeight: '800',
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  profileBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },
  heroTextContainer: {
    marginBottom: 16,
  },
  heroMainText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSubText: {
    fontSize: 12,
    color: '#D1FAE5',
    marginTop: 4,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },

  /* 2 Major Filters Segmented Tabs */
  filterSection: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 16,
    padding: 4,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
  },
  filterTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  countBadge: {
    backgroundColor: '#CBD5E1',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 6,
  },
  countBadgeActive: {
    backgroundColor: '#EAF6EE',
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  countBadgeTextActive: {
    color: colors.primary,
  },

  /* List Section */
  listSection: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
  },
  liveIndicator: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  pastIndicator: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 10,
  },
  emptyStateText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
