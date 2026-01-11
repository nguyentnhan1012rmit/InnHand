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
import { doc, getDoc, setDoc } from "firebase/firestore"; // Import setDoc để tự động fix data nếu thiếu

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

  function updateUserProfile(user, displayName) {
    return updateProfile(user, { displayName });
  }

  function updateUserPassword(user, newPassword) {
    return updatePassword(user, newPassword);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // --- LOGIC MỚI ĐÃ SỬA: Hardcode quyền cho admin@admin.com ---
          let role = "user";

          // 1. Nếu là admin tổng -> Luôn luôn là ADMIN
          if (user.email === 'admin@admin.com') {
            role = "admin";
            // 2. Các user khác thì check DB
            const userDocRef = doc(db, "users", user.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
              const data = userDocSnap.data();
              role = data.role || "user";
              // Merge thêm thông tin bank, qrCodeUrl nếu có
              Object.assign(user, data);
            }
          }

          // Gắn role vào object user
          const userWithRole = { ...user, role: role };
          setCurrentUser(userWithRole);

          // Tự động tạo data trong Firestore cho admin nếu chưa có (Để hiện trong danh sách quản lý)
          if (user.email === 'admin@admin.com') {
            const adminRef = doc(db, "users", user.uid);
            const adminSnap = await getDoc(adminRef);
            if (!adminSnap.exists()) {
              await setDoc(adminRef, {
                uid: user.uid,
                email: user.email,
                role: "admin",
                displayName: "Super Admin",
                createdAt: new Date()
              });
            }
          }

        } catch (error) {
          console.error("Lỗi lấy thông tin user:", error);
          // Fallback an toàn
          setCurrentUser({ ...user, role: user.email === 'admin@admin.com' ? 'admin' : 'user' });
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
      {!loading && children}
    </AuthContext.Provider>
  );
}