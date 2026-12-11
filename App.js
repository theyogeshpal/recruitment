import React, { useState, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SignupScreen from './src/screens/SignupScreen';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import UserPanelScreen from './src/screens/UserPanelScreen';
import AdminDashboardScreen from './src/screens/AdminDashboardScreen';
import { initStorage, getActiveSession, logoutCandidate, saveActiveSession } from './src/utils/authStorage';
import { AlertProvider } from './src/context/AlertContext';
import SplashScreen from './src/screens/SplashScreen';

function MainApp() {
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  // By default, open 'home' screen
  const [currentScreen, setCurrentScreen] = useState('home');
  const [currentUser, setCurrentUser] = useState(null);

  // Restore session from AsyncStorage on app launch
  useEffect(() => {
    async function setupAuth() {
      await initStorage();
      const session = await getActiveSession();
      if (session) {
        setCurrentUser(session);
        // Automatically restore proper dashboard based on user role
        if (session.isAdmin || session.userType === 1) {
          setCurrentScreen('adminDashboard');
        } else {
          setCurrentScreen('userPanel');
        }
      }
    }
    setupAuth();
  }, []);

  if (isSplashLoading) {
    return <SplashScreen onFinish={() => setIsSplashLoading(false)} />;
  }

  const handleRegisterSuccess = async (userData) => {
    await saveActiveSession(userData);
    setCurrentUser(userData);
    setCurrentScreen('userPanel'); // Registered candidates are always regular users
  };

  const handleLoginSuccess = async (userData) => {
    // Save session in AsyncStorage so login stays persisted across app restarts
    await saveActiveSession(userData);
    setCurrentUser(userData);

    // Role-based redirect
    if (userData?.isAdmin || userData?.userType === 1) {
      setCurrentScreen('adminDashboard');
    } else {
      setCurrentScreen('userPanel');
    }
  };

  const handleLogout = async () => {
    await logoutCandidate();
    setCurrentUser(null);
    setCurrentScreen('home');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#084F2A" />

      {/* Screen Render */}
      <View style={styles.screenContainer}>
        {currentScreen === 'home' && (
          <HomeScreen
            onNavigateToLogin={() => setCurrentScreen('login')}
            onNavigateToSignup={() => setCurrentScreen('signup')}
            onNavigateToDashboard={() => setCurrentScreen('userPanel')}
            currentUser={currentUser}
          />
        )}

        {currentScreen === 'signup' && (
          <SignupScreen
            onNavigateToLogin={() => setCurrentScreen('login')}
            onNavigateToHome={() => setCurrentScreen('home')}
            onRegisterSuccess={handleRegisterSuccess}
          />
        )}

        {currentScreen === 'login' && (
          <LoginScreen
            onNavigateToSignup={() => setCurrentScreen('signup')}
            onNavigateToHome={() => setCurrentScreen('home')}
            onLoginSuccess={handleLoginSuccess}
            onBrowseAsGuest={() => setCurrentScreen('home')}
          />
        )}

        {currentScreen === 'userPanel' && (
          <UserPanelScreen
            currentUser={currentUser}
            onLogout={handleLogout}
            onNavigateToHome={() => setCurrentScreen('home')}
          />
        )}

        {currentScreen === 'adminDashboard' && (
          <AdminDashboardScreen
            currentUser={currentUser}
            onLogout={handleLogout}
            onNavigateToHome={() => setCurrentScreen('home')}
          />
        )}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AlertProvider>
        <MainApp />
      </AlertProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#084F2A',
  },
  screenContainer: {
    flex: 1,
  },
});
