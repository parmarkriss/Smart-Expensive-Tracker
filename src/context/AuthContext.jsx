import { createContext, useContext, useEffect, useState } from 'react';
import { createUniqueId } from '../utils/formatters';
import {
  loadFromStorage,
  removeFromStorage,
  saveToStorage,
  STORAGE_KEYS,
} from '../utils/storage';
import { normalizeEmail } from '../utils/validation';

// IMPORTANT LEARNING NOTE:
// This is simple frontend-only authentication stored in localStorage for learning
// and portfolio demonstration purposes. It is NOT secure production authentication.

const AuthContext = createContext();

// Remove the password before exposing a user object to React components
function getSafeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: normalizeEmail(user.email),
    createdAt: user.createdAt,
  };
}

// Normalize email addresses on any existing records loaded from localStorage
function loadNormalizedUsers() {
  const savedUsers = loadFromStorage(STORAGE_KEYS.USERS, []);
  if (!Array.isArray(savedUsers)) return [];
  return savedUsers.map((user) => ({
    ...user,
    email: normalizeEmail(user?.email),
  }));
}

export function AuthProvider({ children }) {
  // List of all registered users (saved in localStorage)
  const [users, setUsers] = useState(loadNormalizedUsers);

  // Currently logged-in user (restored on page refresh using saved user ID)
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUserId = loadFromStorage(STORAGE_KEYS.CURRENT_USER_ID, null);
    if (!savedUserId) return null;

    const savedUsers = loadNormalizedUsers();
    const matchedUser = savedUsers.find((user) => user.id === savedUserId);
    return getSafeUser(matchedUser);
  });

  // Keep users array synced with localStorage whenever it changes
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.USERS, users);
  }, [users]);

  // Register a new user with a unique ID
  function registerUser({ name, email, password }) {
    const normalizedEmail = normalizeEmail(email);

    // Prevent duplicate email registrations (case-insensitive, trimmed)
    const existingUser = users.find(
      (user) => normalizeEmail(user.email) === normalizedEmail
    );
    if (existingUser) {
      return {
        success: false,
        message: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const newUser = {
      id: createUniqueId('user'),
      name: String(name ?? '').trim(),
      email: normalizedEmail,
      password, // Stored in plain text ONLY because this is a frontend-only learning project
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    saveToStorage(STORAGE_KEYS.USERS, updatedUsers);

    // Log the new user in right after registration
    saveToStorage(STORAGE_KEYS.CURRENT_USER_ID, newUser.id);
    setCurrentUser(getSafeUser(newUser));

    return { success: true, user: getSafeUser(newUser) };
  }

  // Log in an existing user by matching normalized email and password
  function loginUser({ email, password }) {
    const normalizedEmail = normalizeEmail(email);
    const matchedUser = users.find(
      (user) => normalizeEmail(user.email) === normalizedEmail
    );

    if (!matchedUser) {
      return {
        success: false,
        message: 'No account found with this email. Please create an account first.',
      };
    }

    if (matchedUser.password !== password) {
      return {
        success: false,
        message: 'Incorrect password. Please try again.',
      };
    }

    // Ensure legacy saved user record is stored with normalized email
    if (matchedUser.email !== normalizedEmail) {
      const updatedUsers = users.map((user) =>
        user.id === matchedUser.id ? { ...user, email: normalizedEmail } : user
      );
      setUsers(updatedUsers);
      saveToStorage(STORAGE_KEYS.USERS, updatedUsers);
    }

    saveToStorage(STORAGE_KEYS.CURRENT_USER_ID, matchedUser.id);
    setCurrentUser(getSafeUser(matchedUser));

    return { success: true, user: getSafeUser(matchedUser) };
  }

  // Log out the current user (keeps all saved financial data safe in localStorage)
  function logoutUser() {
    removeFromStorage(STORAGE_KEYS.CURRENT_USER_ID);
    setCurrentUser(null);
  }

  // Update the current user's display name
  function updateProfileName(newName) {
    if (!currentUser) return { success: false, message: 'No user logged in.' };

    const trimmedName = newName.trim();
    if (trimmedName.length < 2) {
      return { success: false, message: 'Name must be at least 2 characters.' };
    }

    const updatedUsers = users.map((user) => {
      if (user.id === currentUser.id) {
        return { ...user, name: trimmedName };
      }
      return user;
    });

    setUsers(updatedUsers);
    setCurrentUser((prev) => ({ ...prev, name: trimmedName }));
    return { success: true, message: 'Profile name updated successfully.' };
  }

  // Change the current user's password after checking the current password
  function changePassword({ currentPassword, newPassword }) {
    if (!currentUser) return { success: false, message: 'No user logged in.' };

    const userRecord = users.find((user) => user.id === currentUser.id);
    if (!userRecord || userRecord.password !== currentPassword) {
      return { success: false, message: 'Current password is incorrect.' };
    }

    if (newPassword.length < 6) {
      return {
        success: false,
        message: 'New password must be at least 6 characters.',
      };
    }

    const updatedUsers = users.map((user) => {
      if (user.id === currentUser.id) {
        return { ...user, password: newPassword };
      }
      return user;
    });

    setUsers(updatedUsers);
    return { success: true, message: 'Password changed successfully.' };
  }

  const value = {
    currentUser,
    isAuthenticated: Boolean(currentUser),
    registerUser,
    loginUser,
    logoutUser,
    updateProfileName,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
