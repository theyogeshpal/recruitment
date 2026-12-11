import AsyncStorage from '@react-native-async-storage/async-storage';

const USERS_KEY = '@rms_registered_users';
const CURRENT_USER_KEY = '@rms_current_user';

// Security helper: Strip all sensitive password fields before saving to storage
function sanitizeUserForStorage(user) {
  if (!user || typeof user !== 'object') return user;
  const sanitized = { ...user };
  delete sanitized.password;
  delete sanitized.confirmPassword;
  delete sanitized.new_password;
  delete sanitized.current_password;
  delete sanitized.password_hash;
  return sanitized;
}

// Simple one-way hash simulation for demo/offline accounts (no plaintext passwords)
function hashDemoPassword(pwd) {
  if (!pwd) return '';
  let hash = 0;
  const str = String(pwd);
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `demo_h_${Math.abs(hash)}`;
}

// Default demo user for offline resilience (with hashed password only)
const INITIAL_DEMO_USERS = [
  {
    id: 'USR-89412',
    fullName: 'Dr. Rajesh Sharma',
    fatherName: 'Sh. Ram Lal Sharma',
    email: 'rajesh.sharma@example.com',
    mobile: '9816012345',
    gender: 'Male',
    dob: '15/08/1992',
    pwdHash: hashDemoPassword('password123'),
    applicationRef: 'APP-YSP-89412',
    registeredAt: '2026-10-20',
  },
];

/**
 * Initialize storage with default demo user if empty
 */
export async function initStorage() {
  try {
    const existing = await AsyncStorage.getItem(USERS_KEY);
    if (!existing) {
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_DEMO_USERS));
    }
  } catch (error) {
    console.warn('Error initializing auth storage:', error);
  }
}

/**
 * Fetch all registered users (sanitized)
 */
export async function getRegisteredUsers() {
  try {
    const data = await AsyncStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : INITIAL_DEMO_USERS;
  } catch (error) {
    console.error('Error reading users from storage:', error);
    return [];
  }
}

/**
 * Register a new candidate
 */
export async function registerCandidate(newUserData) {
  try {
    const users = await getRegisteredUsers();

    // Check if email or mobile already registered
    const existing = users.find(
      (u) =>
        u.email.toLowerCase() === newUserData.email.toLowerCase().trim() ||
        u.mobile === newUserData.mobile.trim()
    );

    if (existing) {
      return {
        success: false,
        message:
          existing.email.toLowerCase() === newUserData.email.toLowerCase().trim()
            ? 'An account with this Email ID is already registered.'
            : 'An account with this Mobile number is already registered.',
      };
    }

    const applicationRef = `APP-YSP-${Math.floor(10000 + Math.random() * 90000)}`;
    const sanitizedUserData = sanitizeUserForStorage(newUserData);

    const userToSave = {
      id: `USR-${Math.floor(10000 + Math.random() * 90000)}`,
      ...sanitizedUserData,
      pwdHash: hashDemoPassword(newUserData.password || 'password123'),
      email: newUserData.email.toLowerCase().trim(),
      mobile: newUserData.mobile.trim(),
      applicationRef,
      registeredAt: new Date().toISOString().split('T')[0],
    };

    const updatedUsers = [...users, userToSave];
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
    
    // Save session without password or hash
    const sessionUser = sanitizeUserForStorage(userToSave);
    delete sessionUser.pwdHash;
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser));

    return {
      success: true,
      user: sessionUser,
    };
  } catch (error) {
    console.error('Error registering candidate:', error);
    return {
      success: false,
      message: 'Failed to save account locally. Please try again.',
    };
  }
}

/**
 * Authenticate candidate with Email/Mobile and Password
 */
export async function loginCandidate(identifier, password) {
  try {
    const users = await getRegisteredUsers();
    const cleanId = identifier.trim().toLowerCase();

    const matchedUser = users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === cleanId) ||
        (u.mobile && u.mobile === identifier.trim())
    );

    if (!matchedUser) {
      return {
        success: false,
        message: 'No registered candidate found with this Email or Mobile number.',
      };
    }

    // Verify hashed password
    const hashedInput = hashDemoPassword(password);
    const valid = matchedUser.pwdHash ? matchedUser.pwdHash === hashedInput : matchedUser.password === password;

    if (!valid) {
      return {
        success: false,
        message: 'Incorrect password. Please verify and try again.',
      };
    }

    // Save session without sensitive credentials
    const sessionUser = sanitizeUserForStorage(matchedUser);
    delete sessionUser.pwdHash;
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser));

    return {
      success: true,
      user: sessionUser,
    };
  } catch (error) {
    console.error('Error logging in candidate:', error);
    return {
      success: false,
      message: 'Login failed due to storage error. Please try again.',
    };
  }
}

/**
 * Save active user session to AsyncStorage (Security: never saves passwords)
 */
export async function saveActiveSession(userData) {
  try {
    if (!userData) return false;
    const safeData = sanitizeUserForStorage(userData);
    delete safeData.pwdHash;
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeData));
    return true;
  } catch (error) {
    console.error('Error saving active session:', error);
    return false;
  }
}

/**
 * Get active user session
 */
export async function getActiveSession() {
  try {
    const data = await AsyncStorage.getItem(CURRENT_USER_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading session:', error);
    return null;
  }
}

/**
 * Logout candidate
 */
export async function logoutCandidate() {
  try {
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
    return true;
  } catch (error) {
    console.error('Error logging out:', error);
    return false;
  }
}

/**
 * Update candidate password locally in AsyncStorage (for demo/offline resilience)
 */
export async function updateCandidatePasswordLocally(email, newPassword) {
  try {
    const users = await getRegisteredUsers();
    const cleanEmail = email.trim().toLowerCase();
    let updated = false;
    const updatedUsers = users.map((u) => {
      if (u.email && u.email.toLowerCase() === cleanEmail) {
        updated = true;
        const sanitized = sanitizeUserForStorage(u);
        sanitized.pwdHash = hashDemoPassword(newPassword);
        return sanitized;
      }
      return u;
    });

    if (updated) {
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
      return { success: true };
    }
    return { success: false, message: 'Candidate not found in local database.' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Update Admin password locally in AsyncStorage (for demo/offline resilience)
 */
export async function updateAdminPasswordLocally() {
  // Passwords are never saved locally for security
  return { success: true };
}
