import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Search, ShieldBan, CheckSquare, XSquare, Loader2 } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lockModal, setLockModal] = useState({ isOpen: false, productId: null, duration: 7 });
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  const { showAlert, showConfirm } = useModal();

  useEffect(() => {
    if (!token || user?.role !== 'admin') {
        navigate('/login');
        return;
    }

    const fetchAllProducts = async () => {
        try {
            // Lấy tất cả thông qua route manage của Admin
            const res = await fetch(`http://localhost:5000/api/products/manage`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Cần xác thực Admin');
            const data = await res.json();
            setProducts(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    fetchAllProducts();
  }, [token, navigate, user]);

  const approveProduct = async (id) => {
    const isConf = await showConfirm('Chấp thuận cho phép sản phẩm này xuất hiện trên trang chủ?', 'Duyệt Sản Phẩm');
    if(!isConf) return;
    try {
        const res = await fetch(`http://localhost:5000/api/products/${id}/approve`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if(!res.ok) throw new Error('Duyệt thất bại');
        setProducts(prev => prev.map(p => p._id === id ? { ...p, status: 'approved' } : p));
        showAlert('Duyệt sản phẩm thành công!', 'Thành công', 'success');
    } catch(err) {
        showAlert(err.message, 'Có lỗi xảy ra', 'warning');
    }
  };

  const rejectProduct = async (id) => {
    const reason = prompt('Vui lòng nhập lý do từ chối sản phẩm này:', 'Nội dung không phù hợp');
    if(reason === null) return; // Clicked cancel
    
    try {
        const res = await fetch(`http://localhost:5000/api/products/${id}/reject`, {
            method: 'PATCH',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason: reason || 'Không có lý do cụ thể' })
        });
        if(!res.ok) throw new Error('Thao tác thất bại');
        setProducts(prev => prev.map(p => p._id === id ? { ...p, status: 'rejected', rejectionReason: reason } : p));
        showAlert('Đã từ chối sản phẩm!', 'Đã xử lý', 'info');
    } catch(err) {
        showAlert(err.message, 'Có lỗi xảy ra', 'warning');
    }
  };

  const removeProduct = async (id) => {
    const isConf = await showConfirm('Xác nhận xóa cứng sản phẩm này khỏi hệ thống?', 'Cảnh báo xóa');
    if(!isConf) return;
    try {
        const res = await fetch(`http://localhost:5000/api/products/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` } 
        });
        if(!res.ok) throw new Error('Xóa thất bại');
        setProducts(prev => prev.filter(p => p._id !== id));
        showAlert('Gỡ sản phẩm vĩnh viễn thành công!', 'Đã gỡ', 'success');
    } catch(err) {
        showAlert(err.message, 'Thất bại', 'warning');
    }
  };

  const toggleLock = async (id, duration = null) => {
      try {
          const res = await fetch(`http://localhost:5000/api/products/${id}/lock`, {
              method: 'PATCH',
              headers: { 
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}` 
              },
              body: JSON.stringify({ duration })
          });
          if(!res.ok) throw new Error('Thao tác thất bại');
          const data = await res.json();
          const updatedProduct = data.product;
          
          setProducts(prev => prev.map(p => p._id === id ? { ...p, isLocked: updatedProduct.isLocked, lockedUntil: updatedProduct.lockedUntil } : p));
          showAlert(data.message || 'Thành công', 'Đã xử lý', 'success');
          setLockModal({ isOpen: false, productId: null, duration: 7 });
      } catch(err) {
          showAlert(err.message, 'Có lỗi xảy ra', 'warning');
      }
  };

  const openLockModal = (id, isLocked) => {
      if (isLocked) {
          showConfirm('Bạn muốn mở khóa (hiển thị lại) sản phẩm này?', 'Mở khóa').then(isConf => {
              if (isConf) toggleLock(id);
          });
      } else {
          setLockModal({ isOpen: true, productId: id, duration: 7 });
      }
  };

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-8 flex items-center">
                <Package className="w-8 h-8 mr-3 text-indigo-600" /> Giám Sát Cửa Hàng
            </h1>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center gap-2">
                   <Search className="w-5 h-5 text-gray-400" />
                   <input type="text" placeholder="Tìm kiếm sản phẩm trên hệ thống..." className="w-full focus:outline-none text-sm placeholder-gray-400" />
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-500 text-[11px] uppercase tracking-wider">
                                <th className="p-4 font-bold border-b border-gray-100 w-16">ID</th>
                                <th className="p-4 font-bold border-b border-gray-100 min-w-[200px]">Tên SP</th>
                                <th className="p-4 font-bold border-b border-gray-100">Người Bán</th>
                                <th className="p-4 font-bold border-b border-gray-100 text-right">Lượt Báo Dịch</th>
                                <th className="p-4 font-bold border-b border-gray-100 text-right">Hành Động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan="5" className="p-10 text-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" /></td></tr>
                            ) : products.length === 0 ? (
                                <tr><td colSpan="5" className="p-10 text-center text-gray-500">Chưa có dữ liệu</td></tr>
                            ) : (
                                products.map(p => (
                                    <tr key={p._id} className="hover:bg-gray-50/50">
                                        <td className="p-4 text-xs font-mono text-gray-400">{p._id.substring(p._id.length-6)}</td>
                                        <td className="p-4">
                                           <div className="flex items-center gap-3">
                                              <div className="w-10 h-10 border border-gray-200 rounded overflow-hidden shrink-0">
                                                 <img src={p.images?.[0] || 'https://placehold.co/100/eeeeee/aaaaaa'} className="w-full h-full object-cover" alt="" />
                                              </div>
                                              <span className="font-bold text-gray-800 text-sm line-clamp-1" title={p.name}>{p.name}</span>
                                           </div>
                                        </td>
                                        <td className="p-4 text-sm font-medium">{p.seller?.name || p.seller || 'N/A'}</td>
                                        <td className="p-4 text-center">
                                            {p.isLocked ? (
                                                <span className="px-2 py-1 rounded text-[10px] uppercase font-black tracking-wider border shadow-sm bg-rose-50 text-rose-600 border-rose-100">
                                                    BỊ KHÓA {p.lockedUntil ? ` ĐẾN ${new Date(p.lockedUntil).toLocaleDateString('vi-VN')}` : ''}
                                                </span>
                                            ) : (
                                                <span className={`px-2 py-1 rounded text-[10px] uppercase font-black tracking-wider border shadow-sm ${
                                                    p.status === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                                    p.status === 'rejected' ? 'bg-rose-50 text-rose-600 border-rose-100' : 
                                                    'bg-amber-50 text-amber-600 border-amber-100'
                                                }`}>
                                                    {p.status === 'approved' ? 'Đã Duyệt' : p.status === 'rejected' ? 'Từ Chối' : 'Chờ Duyệt'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                           <div className="flex items-center justify-end gap-2">
                                              {p.status === 'pending' && (
                                                  <>
                                                    <button onClick={() => approveProduct(p._id)} className="px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white font-bold rounded transition shadow-sm text-xs flex items-center" title="Duyệt bài đăng">
                                                        <CheckSquare className="w-4 h-4 mr-1" /> Duyệt
                                                    </button>
                                                    <button onClick={() => rejectProduct(p._id)} className="px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold rounded transition shadow-sm text-xs flex items-center" title="Từ chối bài đăng">
                                                        <XSquare className="w-4 h-4 mr-1" /> Từ Chối
                                                    </button>
                                                  </>
                                              )}
                                              <button 
                                                  onClick={() => openLockModal(p._id, p.isLocked)} 
                                                  className={`px-3 py-1.5 rounded font-bold shadow-sm text-xs flex items-center transition ${p.isLocked ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white' : 'bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white'}`}
                                                  title={p.isLocked ? "Mở khóa sản phẩm" : "Khóa hiển thị"}
                                              >
                                                  {p.isLocked ? 'Mở Khóa' : 'Khóa'}
                                              </button>
                                              <button onClick={() => removeProduct(p._id)} className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white font-bold rounded transition shadow-sm text-xs flex items-center" title="Xóa vĩnh viễn">
                                                  Xóa
                                              </button>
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
                     <h3 className="text-xl font-bold text-gray-900 mb-2">Tùy Chọn Khóa Sản Phẩm</h3>
                     <p className="text-sm text-gray-500 mb-6">Chọn thời gian khóa sản phẩm này. Sản phẩm bị khóa sẽ bị ẩn hoàn toàn đối với người mua.</p>
                     
                     <div className="mb-6">
                         <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Thời gian khóa</label>
                         <select 
                             value={lockModal.duration} 
                             onChange={e => setLockModal({...lockModal, duration: e.target.value === 'permanent' ? 'permanent' : Number(e.target.value)})}
                             className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                         >
                             <option value={7}>Khóa 7 Ngày</option>
                             <option value={30}>Khóa 30 Ngày</option>
                             <option value="permanent">Khóa Vĩnh Viễn</option>
                         </select>
                     </div>
                     
                     <div className="flex gap-3 justify-end">
                         <button 
                             onClick={() => setLockModal({ isOpen: false, productId: null, duration: 7 })}
                             className="px-5 py-2.5 rounded-xl font-bold text-sm text-gray-500 hover:bg-gray-100 transition"
                         >
                             Hủy Bỏ
                         </button>
                         <button 
                             onClick={() => toggleLock(lockModal.productId, lockModal.duration)}
                             className="px-5 py-2.5 rounded-xl font-bold text-sm bg-orange-600 text-white hover:bg-orange-700 transition shadow-lg shadow-orange-200"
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
export default AdminProducts;
