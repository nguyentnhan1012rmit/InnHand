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

function buildUserObject(firebaseUser, firestoreData = {}) {
  if (!firebaseUser) return null;
  const { uid: _uid, email: _email, role, displayName, photoURL, ...safeUserData } = firestoreData;
  return Object.assign(
    Object.create(Object.getPrototypeOf(firebaseUser)),
    firebaseUser,
    safeUserData,
    {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      role: role || "user",
      displayName: displayName || firebaseUser.displayName || "",
      photoURL: photoURL || firebaseUser.photoURL || "",
    }
  );
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function signup(email, password) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    const defaultDisplayName = user.displayName || email.split("@")[0] || "Người dùng";

    await setDoc(
      doc(db, "users", user.uid),
      {
        uid: user.uid,
        email: user.email,
        role: "user",
        displayName: defaultDisplayName,
        createdAt: new Date(),
      },
      { merge: true }
    );

    return userCredential;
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

  async function updateUserProfile(user, data) {
    const targetUser = auth.currentUser || user;
    const firestoreUpdates = {};

    if (data.displayName !== undefined) {
      firestoreUpdates.displayName = data.displayName;
    }
    if (data.photoURL !== undefined) {
      firestoreUpdates.photoURL = data.photoURL;
    }

    // Firebase Auth photoURL has a 2048-char limit; do not pass Base64 strings to Auth
    const authUpdates = {};
    if (data.displayName !== undefined) {
      authUpdates.displayName = data.displayName;
    }
    if (data.photoURL && !data.photoURL.startsWith("data:") && data.photoURL.length <= 2000) {
      authUpdates.photoURL = data.photoURL;
    }

    if (targetUser && Object.keys(authUpdates).length > 0) {
      await updateProfile(targetUser, authUpdates);
    }

    if (targetUser?.uid && Object.keys(firestoreUpdates).length > 0) {
      await setDoc(doc(db, "users", targetUser.uid), firestoreUpdates, { merge: true });
    }

    setCurrentUser((prev) => {
      const baseUser = targetUser || prev;
      if (!baseUser) return prev;
      return buildUserObject(baseUser, {
        ...(prev || {}),
        ...firestoreUpdates,
      });
    });
  }

  function updateUserPassword(user, newPassword) {
    const targetUser = auth.currentUser || user;
    return updatePassword(targetUser, newPassword);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Secure Role Check: Always verify role via Firestore database, never hardcode based on email
          const userDocRef = doc(db, "users", user.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            setCurrentUser(buildUserObject(user, data));
          } else {
            // Auto-create standard user document for new signups
            const defaultProfile = {
              uid: user.uid,
              email: user.email,
              role: "user",
              displayName: user.displayName || user.email?.split("@")[0] || "Người dùng",
              createdAt: new Date(),
            };
            await setDoc(userDocRef, defaultProfile, { merge: true });
            setCurrentUser(buildUserObject(user, defaultProfile));
          }

        } catch (error) {
          console.error("Error fetching user data/role:", error);
          // Safe fallback
          setCurrentUser(buildUserObject(user, { role: "user" }));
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