import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useConfirm } from "../hooks/useConfirm";

function AdminDashboard() {
  const { currentUser } = useAuth();
  const { confirmState, showConfirm, hideConfirm } = useConfirm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- LẤY DANH SÁCH USER ---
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

  // --- CẬP NHẬT VAI TRÒ ---
  const handleUpdateRole = async (userId, newRole) => {
    if (userId === currentUser?.uid) {
      return toast.warning("Bạn không thể tự thay đổi quyền của chính mình!");
    }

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

  // --- XÓA USER ---
  const handleDeleteUser = (userId) => {
    if (userId === currentUser?.uid) {
      return toast.error("Bạn không thể tự xóa tài khoản của chính mình!");
    }

    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.email === 'admin@admin.com') {
      return toast.error("Không thể xóa tài khoản Super Admin!");
    }

    showConfirm({
      title: "Xóa người dùng",
      message: "CẢNH BÁO: Xóa người dùng này sẽ xóa vĩnh viễn quyền truy cập của họ.\nBạn có chắc chắn không?",
      confirmText: "Xóa người dùng",
      variant: "danger",
      onConfirm: async () => {
        hideConfirm();
        try {
          await deleteDoc(doc(db, "users", userId));
          setUsers(users.filter(user => user.id !== userId));
          toast.success("Đã xóa người dùng khỏi hệ thống");
        } catch (error) {
          console.error("Lỗi xóa user:", error);
          toast.error("Lỗi khi xóa người dùng");
        }
      }
    });
  };

  return (
    <div>
      {/* HEADER ĐỒNG BỘ */}
      <div className="relative flex flex-col md:flex-row items-center justify-center mb-6">
        <h2 className="page-title border-none mb-0">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-primary inline-block mr-2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
          </svg>
          Quản trị hệ thống
        </h2>
        <div className="mt-4 md:mt-0 md:absolute md:right-0 text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
          Tổng số: <b className="text-primary">{users.length}</b> tài khoản
        </div>
      </div>

      {/* DANH SÁCH USERS */}
      <div className="section-card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Thông tin người dùng</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Phân quyền</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Ngày tham gia</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider w-24">Tác vụ</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="4" className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-primary mb-2"></div>
                    <p className="text-gray-500 text-sm">Đang tải dữ liệu...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-12 text-gray-500 italic">
                    Chưa có dữ liệu người dùng.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors group">
                    {/* INFO USER */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm overflow-hidden
                            ${user.role === 'admin' ? 'bg-gradient-to-br from-purple-500 to-primary' : 'bg-gradient-to-br from-emerald-400 to-teal-500'}
                          `}>
                            {user.photoURL ? (
                              <img src={user.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                              user.email ? user.email.charAt(0).toUpperCase() : "U"
                            )}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-bold text-gray-900">{user.displayName || "Chưa đặt tên"}</div>
                          <div className="text-xs text-gray-500 font-medium">{user.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* ROLE SELECTOR (STYLE BADGE) */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="relative inline-block group-hover:scale-105 transition-transform duration-200">
                        <select
                          aria-label={`Phân quyền cho ${user.email}`}
                          value={user.role || 'user'}
                          onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                          className={`appearance-none cursor-pointer pl-4 pr-8 py-1.5 rounded-full text-xs font-bold border focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all shadow-sm
                            ${user.role === 'admin'
                              ? 'bg-purple-50 text-purple-700 border-purple-200 focus:ring-purple-500'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-500'
                            }`}
                        >
                          <option value="user">Người dùng (User)</option>
                          <option value="admin">Quản trị viên (Admin)</option>
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                          <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                        </div>
                      </div>
                    </td>

                    {/* DATE */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-center font-medium">
                      {user.createdAt?.toDate ? new Date(user.createdAt.toDate()).toLocaleDateString('vi-VN') : "N/A"}
                    </td>

                    {/* ACTION DELETE */}
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user.id)}
                        aria-label={`Xóa người dùng ${user.email}`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-red-600 bg-red-50 hover:bg-red-100 hover:text-red-700 p-2 rounded-xl transition-colors cursor-pointer"
                        title="Xóa người dùng này"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default AdminDashboard;