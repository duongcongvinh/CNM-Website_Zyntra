import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Star, Trash2, Loader2, ArrowLeft, Search, User, Package } from 'lucide-react';
import api from '../api';
import { useModal } from '../context/ModalContext';

function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useModal();
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (user?.role !== 'admin') {
        navigate('/login');
        return;
    }

    fetchReviews();
  }, [navigate]);

  const fetchReviews = async () => {
    try {
        setLoading(true);
        const res = await api.get('/reviews');
        setReviews(res.data);
    } catch (err) {
        console.error(err);
        showAlert('Lỗi khi tải danh sách đánh giá', 'Thất bại', 'warning');
    } finally {
        setLoading(false);
    }
  };

  const deleteReview = async (id) => {
    const isConf = await showConfirm('Bạn có chắc chắn muốn xóa đánh giá này? Hành động này không thể hoàn tác.', 'Xóa Đánh Giá');
    if (!isConf) return;

    try {
        await api.delete(`/reviews/${id}`);
        setReviews(prev => prev.filter(r => r._id !== id));
        showAlert('Đã xóa đánh giá thành công', 'Thành công', 'success');
    } catch (err) {
        console.error(err);
        showAlert('Xóa đánh giá thất bại', 'Lỗi', 'warning');
    }
  };

  const filteredReviews = reviews.filter(r => 
    r.comment.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.product?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-gray-50 min-h-screen pb-12">
      <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
        <div className="flex items-center gap-4 mb-8">
            <button onClick={() => navigate('/admin-dashboard')} className="p-2 hover:bg-white rounded-full transition text-gray-400 hover:text-indigo-600">
                <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center">
                <MessageSquare className="w-8 h-8 mr-3 text-indigo-600" /> Quản Lý Đánh Giá Toàn Sàn
            </h1>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
            <div className="p-4 border-b border-gray-100 flex items-center gap-2">
                <Search className="w-5 h-5 text-gray-400" />
                <input 
                    type="text" 
                    placeholder="Tìm kiếm theo nội dung, người dùng hoặc sản phẩm..." 
                    className="w-full focus:outline-none text-sm placeholder-gray-400" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 text-gray-500 text-[11px] uppercase tracking-wider">
                            <th className="p-4 font-bold border-b border-gray-100">Khách Hàng</th>
                            <th className="p-4 font-bold border-b border-gray-100">Sản Phẩm</th>
                            <th className="p-4 font-bold border-b border-gray-100">Đánh Giá</th>
                            <th className="p-4 font-bold border-b border-gray-100">Nội Dung</th>
                            <th className="p-4 font-bold border-b border-gray-100 text-right">Hành Động</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan="5" className="p-10 text-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" /></td></tr>
                        ) : filteredReviews.length === 0 ? (
                            <tr><td colSpan="5" className="p-10 text-center text-gray-500 font-medium">Không tìm thấy đánh giá nào.</td></tr>
                        ) : (
                            filteredReviews.map(r => (
                                <tr key={r._id} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs border border-indigo-100">
                                                {r.user?.name?.charAt(0).toUpperCase() || 'U'}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-800 text-sm">{r.user?.name || 'Ẩn danh'}</p>
                                                <p className="text-[10px] text-gray-400 font-medium">{new Date(r.createdAt).toLocaleDateString('vi-VN')}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2 max-w-[200px]">
                                            <div className="w-8 h-8 rounded bg-gray-100 overflow-hidden shrink-0 border border-gray-200">
                                                <img src={r.product?.images?.[0] || 'https://placehold.co/100'} className="w-full h-full object-cover" alt="" />
                                            </div>
                                            <span className="text-sm font-medium text-gray-700 truncate" title={r.product?.name}>{r.product?.name}</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-0.5">
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'text-yellow-400 fill-current' : 'text-gray-200'}`} />
                                            ))}
                                            <span className="ml-1 text-xs font-black text-gray-500">({r.rating})</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <p className="text-sm text-gray-600 line-clamp-2 italic" title={r.comment}>"{r.comment}"</p>
                                    </td>
                                    <td className="p-4 text-right">
                                        <button 
                                            onClick={() => deleteReview(r._id)} 
                                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                            title="Xóa đánh giá này"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>

        {filteredReviews.length > 0 && (
            <div className="text-center text-gray-400 text-xs font-bold uppercase tracking-widest">
                Tổng cộng {filteredReviews.length} đánh giá được tìm thấy
            </div>
        )}
      </main>
    </div>
  );
}

export default AdminReviews;
