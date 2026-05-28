/* eslint-disable react-refresh/only-export-components */
import React, { useContext, useState, useEffect } from "react";
import { auth, db } from "../firebaseConfig";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
  updatePassword
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

const AuthContext = React.createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  function signup(email, password) {
    return createUserWithEmailAndPassword(auth, email, password);
  }

  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  function logout() {
    return signOut(auth);
  }

  function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
  }

  function updateUserProfile(user, data) {
    return updateProfile(user, data);
  }

  function updateUserPassword(user, newPassword) {
    return updatePassword(user, newPassword);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          let role = "user";

          // Secure Role Check: Always verify role via Firestore database, never hardcode based on email
          const userDocRef = doc(db, "users", user.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            role = data.role || "user";
            // Extract only safe custom fields from Firestore (never overwrite Firebase Auth internals)
            var { uid: _uid, email: _email, role: _role, ...safeUserData } = data;
            Object.assign(user, safeUserData);
          } else {
            // Auto-create standard user document for new signups
            await setDoc(userDocRef, {
              uid: user.uid,
              email: user.email,
              role: "user",
              displayName: user.displayName || "Boarding House App User",
              createdAt: new Date()
            });
          }

          // Attach role to user object
          const userWithRole = { ...user, role: role };
          setCurrentUser(userWithRole);

        } catch (error) {
          console.error("Error fetching user data/role:", error);
          // Safe fallback
          setCurrentUser({ ...user, role: "user" });
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    signup,
    login,
    logout,
    resetPassword,
    updateUserProfile,
    updateUserPassword
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
          <svg className="animate-spin h-10 w-10 text-primary mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-500 font-medium animate-pulse">Đang kết nối...</p>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}