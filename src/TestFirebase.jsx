// src/TestFirebase.jsx
import { useEffect } from "react";
import { collection, addDoc } from "firebase/firestore";
import db from "./firebaseConfig";

function TestFirebase() {
  useEffect(() => {
    const sendTest = async () => {
      await addDoc(collection(db, "testData"), {
        message: "Xin chào từ app nhà trọ!",
        createdAt: new Date(),
      });
      alert("Đã ghi dữ liệu test lên Firebase!");
    };
    sendTest();
  }, []);

  return <p>Đang gửi dữ liệu test...</p>;
}

export default TestFirebase;
