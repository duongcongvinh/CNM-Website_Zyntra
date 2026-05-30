import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserCheck, Shield, ChevronDown, CheckCircle, ShieldAlert, Package } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function AdminUsers() {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lockModal, setLockModal] = useState({ isOpen: false, userId: null, duration: 7 });
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  const { showAlert, showConfirm } = useModal();

  useEffect(() => {
    if (!token || user?.role !== 'admin') {
        navigate('/login');
        return;
    }

    const fetchUsers = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/admin/users`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Lỗi truy xuất hệ thống');
            const data = await res.json();
            setUsersList(data);
        } catch (err) {
            showAlert(err.message, 'Lỗi kết nối', 'warning');
        } finally {
            setLoading(false);
        }
    };
    
    fetchUsers();
  }, [token, navigate, user]);

  const toggleLock = async (id, duration = null) => {
    try {
        const res = await fetch(`http://localhost:5000/api/admin/users/${id}/lock`, {
            method: 'PATCH',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ duration })
        });
        if(!res.ok) throw new Error('Cập nhật trạng thái thất bại');
        
        const data = await res.json();
        const updatedUser = data.user;
        
        setUsersList(prev => prev.map(u => u._id === id ? { ...u, isLocked: updatedUser.isLocked, lockedUntil: updatedUser.lockedUntil } : u));
        showAlert(data.message || 'Cập nhật trạng thái thành công', 'Đã xử lý', 'success');
        setLockModal({ isOpen: false, userId: null, duration: 7 });
    } catch(err) {
        showAlert(err.message, 'Lỗi thao tác', 'warning');
    }
  };

  const openLockModal = (id, isLocked) => {
      if (isLocked) {
          // Nếu đang khóa thì confirm để mở khóa luôn
          showConfirm('Bạn muốn mở khóa cho tài khoản này?', 'Mở Khóa Người Dùng').then(isConf => {
              if (isConf) toggleLock(id);
          });
      } else {
          // Mở modal chọn thời gian khóa
          setLockModal({ isOpen: true, userId: id, duration: 7 });
      }
  };

  const changeRole = async (id, newRole, newSellerType) => {
     const isConf = await showConfirm(`Bạn muốn cập nhật thông tin người dùng này?`, 'Xác nhận thay đổi');
     if(!isConf) return;
     try {
         const res = await fetch(`http://localhost:5000/api/admin/users/${id}/role`, {
             method: 'PATCH',
             headers: { 
                 'Content-Type': 'application/json',
                 'Authorization': `Bearer ${token}` 
             },
             body: JSON.stringify({ role: newRole, sellerType: newSellerType })
         });
         if(!res.ok) throw new Error('Cập nhật thất bại');
         setUsersList(prev => prev.map(u => u._id === id ? { ...u, role: newRole || u.role, sellerType: newSellerType || u.sellerType } : u));
         showAlert(`Đã cập nhật thông tin người dùng thành công`, 'Hoàn tất', 'success');
     } catch(err) {
         showAlert(err.message, 'Từ chối hành động', 'warning');
     }
  };

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-8 flex items-center">
                <Users className="w-8 h-8 mr-3 text-indigo-600" /> Quản Lý Hệ Thống & Phân Quyền
            </h1>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-500 text-[11px] uppercase tracking-wider">
                                <th className="p-4 font-bold border-b border-gray-100 min-w-[200px]">Thông tin người dùng</th>
                                <th className="p-4 font-bold border-b border-gray-100">Cửa hàng / Phân loại</th>
                                <th className="p-4 font-bold border-b border-gray-100">Quyền truy cập</th>
                                <th className="p-4 font-bold border-b border-gray-100">Tình trạng</th>
                                <th className="p-4 font-bold border-b border-gray-100 text-right">Thao tác quản trị</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan="5" className="p-12 text-center text-gray-500"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div></td></tr>
                            ) : usersList.length === 0 ? (
                                <tr><td colSpan="5" className="p-8 text-center text-gray-500">Hệ thống chưa có người dùng nào ghi nhận.</td></tr>
                            ) : (
                                usersList.map(u => (
                                    <tr key={u._id} className="hover:bg-gray-50/50 transition">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="relative">
                                                    <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-black border border-indigo-100 shadow-sm">{u.name?.charAt(0) || 'U'}</div>
                                                    {u.sellerType === 'business' && (
                                                        <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[8px] font-black px-1 rounded-sm shadow-sm">MALL</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <b className="text-sm text-gray-800 font-black block">{u.name}</b>
                                                    <span className="text-[10px] text-gray-400 font-medium">{u.email}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            {u.role === 'seller' ? (
                                                <select 
                                                    value={u.sellerType || 'individual'}
                                                    onChange={(e) => changeRole(u._id, u.role, e.target.value)}
                                                    className={`text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border focus:ring-2 focus:ring-pink-200 transition ${u.sellerType === 'business' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}
                                                >
                                                    <option value="individual">Cá nhân (C2C)</option>
                                                    <option value="business">Doanh nghiệp (B2C)</option>
                                                </select>
                                            ) : (
                                                <span className="text-xs text-gray-300 italic">N/A</span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                <select 
                                                   value={u.role}
                                                   onChange={(e) => changeRole(u._id, e.target.value, u.sellerType)}
                                                   disabled={u.role === 'admin' && user.id !== u._id}
                                                   className={`text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border transition-all cursor-pointer outline-none focus:ring-2 focus:ring-indigo-200 ${u.role === 'admin' ? 'bg-purple-100 text-purple-700 border-purple-200' : u.role === 'seller' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}
                                                >
                                                   <option value="customer">Customer</option>
                                                   <option value="seller">Seller</option>
                                                   <option value="admin">Admin</option>
                                                </select>
                                                {u.role === 'admin' && <Shield className="w-3.5 h-3.5 text-purple-600" />}
                                            </div>
                                        </td>
                                         <td className="p-4">
                                             {u.isLocked ? (
                                                <div className="flex flex-col gap-1">
                                                    <span className="bg-red-50 text-red-600 text-[10px] font-black uppercase px-2 py-1 rounded border border-red-100 w-max"><ShieldAlert className="w-3.5 h-3.5 inline mr-1" /> Đã khóa</span>
                                                    {u.lockedUntil && <span className="text-[9px] text-red-500 font-bold">Đến: {new Date(u.lockedUntil).toLocaleDateString('vi-VN')}</span>}
                                                </div>
                                             ) : (
                                                <span className="bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase px-2 py-1 rounded border border-emerald-100 w-max"><CheckCircle className="w-3.5 h-3.5 inline mr-1" /> Hoạt động</span>
                                             )}
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                {u.role !== 'admin' && (
                                                    <button 
                                                        onClick={() => openLockModal(u._id, u.isLocked)} 
                                                        className={`text-[10px] font-black uppercase px-4 py-2 rounded-xl transition duration-300 shadow-sm border ${u.isLocked ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700' : 'bg-white text-rose-600 border-rose-200 hover:bg-rose-50'}`}
                                                    >
                                                        {u.isLocked ? 'Mở Khóa CP' : 'Khóa Tài Khoản'}
                                                    </button>
                                                )}
                                                {u.role === 'admin' && <span className="text-[10px] text-gray-300 italic font-medium px-4 py-2">Hạn chế quyền</span>}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
             </div>
         </main>
         
         {/* Lock Modal */}
         {lockModal.isOpen && (
             <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                 <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-fade-in-up">
                     <h3 className="text-xl font-bold text-gray-900 mb-2">Tùy Chọn Khóa</h3>
                     <p className="text-sm text-gray-500 mb-6">Chọn thời gian khóa tài khoản này. Người dùng sẽ không thể đăng nhập trong thời gian bị khóa.</p>
                     
                     <div className="mb-6">
                         <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Thời gian khóa</label>
                         <select 
                             value={lockModal.duration} 
                             onChange={e => setLockModal({...lockModal, duration: e.target.value === 'permanent' ? 'permanent' : Number(e.target.value)})}
                             className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                         >
                             <option value={7}>Khóa 7 Ngày</option>
                             <option value={30}>Khóa 30 Ngày</option>
                             <option value="permanent">Khóa Vĩnh Viễn</option>
                         </select>
                     </div>
                     
                     <div className="flex gap-3 justify-end">
                         <button 
                             onClick={() => setLockModal({ isOpen: false, userId: null, duration: 7 })}
                             className="px-5 py-2.5 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 transition"
                         >
                             Hủy Bỏ
                         </button>
                         <button 
                             onClick={() => toggleLock(lockModal.userId, lockModal.duration)}
                             className="px-5 py-2.5 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-700 transition shadow-lg shadow-rose-200"
                         >
                             Xác Nhận Khóa
                         </button>
                     </div>
                 </div>
             </div>
         )}
      </div>
  )
}
export default AdminUsers;
