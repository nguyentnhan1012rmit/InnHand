// Import các chức năng Firebase cần dùng
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // <-- THÊM DÒNG NÀY

// Cấu hình Firebase từ Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyA-SlrDwBAK0jPlWg0jakTVwyQmYPBDI_M",
  authDomain: "nha-tro-ae3cb.firebaseapp.com",
  projectId: "nha-tro-ae3cb",
  storageBucket: "nha-tro-ae3cb.firebasestorage.app",
  messagingSenderId: "696652091763",
  appId: "1:696652091763:web:b2dd33b59fc9d28682f506"
};

// Khởi tạo Firebase
const app = initializeApp(firebaseConfig);

// Khởi tạo Firestore DB
const db = getFirestore(app);

// Xuất db để sử dụng ở các file khác
export default db;
