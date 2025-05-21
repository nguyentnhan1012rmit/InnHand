// firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA-SlrDwBAK0jPlWg0jakTVwyQmYPBDI_M",
  authDomain: "nha-tro-ae3cb.firebaseapp.com",
  projectId: "nha-tro-ae3cb",
  storageBucket: "nha-tro-ae3cb.firebasestorage.app",
  messagingSenderId: "696652091763",
  appId: "1:696652091763:web:b2dd33b59fc9d28682f506"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ✅ Sửa dòng này để dùng với: import { db } from './firebaseConfig';
export { db };
