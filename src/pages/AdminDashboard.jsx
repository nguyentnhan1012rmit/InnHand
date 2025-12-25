import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { Navigate } from "react-router-dom";
import { toast } from "react-toastify";

function AdminDashboard() {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Hàm lấy danh sách user
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "users"));
      const userData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsers(userData);
    } catch (error) {
      console.error("Lỗi lấy danh sách user:", error);
      toast.error("Không thể tải danh sách người dùng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Hàm cập nhật vai trò
  const handleUpdateRole = async (userId, newRole) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.email === 'admin@admin.com') {
      return toast.warning("Bạn không thể thay đổi quyền của Super Admin!");
    }

    try {
      await updateDoc(doc(db, "users", userId), { role: newRole });
      
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ));
      
      toast.success(`Đã cập nhật quyền thành: ${newRole === 'admin' ? 'Quản trị viên' : 'Người dùng'}`);
    } catch (error) {
      console.error("Lỗi cập nhật role:", error);
      toast.error("Lỗi khi thay đổi quyền hạn");
    }
  };

  // Hàm xóa user
  const handleDeleteUser = async (userId) => {
    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.email === 'admin@admin.com') {
      return toast.error("Không thể xóa tài khoản Super Admin!");
    }

    if (!window.confirm("Bạn có chắc muốn xóa thông tin người dùng này khỏi cơ sở dữ liệu?")) return;
    
    try {
      await deleteDoc(doc(db, "users", userId));
      setUsers(users.filter(user => user.id !== userId));
      toast.success("Đã xóa thông tin người dùng");
    } catch (error) {
      console.error("Lỗi xóa user:", error);
      toast.error("Lỗi khi xóa người dùng");
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
            </svg>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Quản lý người dùng</h2>
          <p className="text-sm text-gray-500">Danh sách tất cả tài khoản trong hệ thống</p>
        </div>
      </div>

      {/* Danh sách Users */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Người dùng</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Vai trò</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Ngày tham gia</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Hành động</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                 <tr><td colSpan="4" className="text-center py-8 text-gray-500">Đang tải dữ liệu...</td></tr>
              ) : users.length === 0 ? (
                 <tr>
                    <td colSpan="4" className="text-center py-12">
                      <p className="text-gray-500">Chưa có dữ liệu người dùng.</p>
                    </td>
                 </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold border border-indigo-200 uppercase">
                             {user.email ? user.email.charAt(0) : "U"}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{user.displayName || "Chưa đặt tên"}</div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    
                    {/* Cột Vai trò (Đã sửa CSS để canh giữa chuẩn) */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="relative inline-block w-24">
                        <select
                          value={user.role || 'user'}
                          onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                          className={`w-full text-xs font-bold rounded-full py-1.5 border focus:outline-none cursor-pointer appearance-none text-center transition-colors shadow-sm ${
                            user.role === 'admin' 
                              ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100' 
                              : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                          }`}
                          style={{ textAlignLast: 'center' }}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                      {user.createdAt?.toDate ? new Date(user.createdAt.toDate()).toLocaleDateString('vi-VN') : "N/A"}
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button 
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded transition font-semibold"
                        title="Xóa khỏi danh sách quản lý"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;