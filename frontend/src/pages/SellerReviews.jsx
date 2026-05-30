import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, MessageSquare, Package, User, Loader2, ArrowLeft } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function SellerReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  const { showAlert } = useModal();

  useEffect(() => {
    if (!token || user?.role !== 'seller') {
        navigate('/login');
        return;
    }

    const fetchMyReviews = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/reviews/seller/my-reviews`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Không thể tải đánh giá');
            const data = await res.json();
            setReviews(data);
        } catch (err) {
            console.error(err);
            showAlert('Lỗi khi tải danh sách đánh giá', 'Thất bại', 'warning');
        } finally {
            setLoading(false);
        }
    };
    
    fetchMyReviews();
  }, [token, navigate, user]);

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
          <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
             <div className="flex items-center gap-4 mb-8">
                 <button onClick={() => navigate('/seller-dashboard')} className="p-2 hover:bg-white rounded-full transition text-gray-400 hover:text-indigo-600">
                     <ArrowLeft className="w-6 h-6" />
                 </button>
                 <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center">
                     <MessageSquare className="w-8 h-8 mr-3 text-indigo-600" /> Phản Hồi Từ Khách Hàng
                 </h1>
             </div>

             {loading ? (
                 <div className="text-center py-20"><Loader2 className="animate-spin text-indigo-600 w-10 h-10 mx-auto" /></div>
             ) : reviews.length === 0 ? (
                 <div className="bg-white rounded-2xl p-20 text-center border border-gray-100 shadow-sm">
                     <div className="text-6xl mb-6 opacity-30">⭐</div>
                     <h2 className="text-xl font-bold text-gray-800 mb-2">Chưa có đánh giá nào</h2>
                     <p className="text-gray-400">Hãy tiếp tục bán hàng tốt để nhận được những phản hồi đầu tiên nhé!</p>
                 </div>
             ) : (
                 <div className="grid grid-cols-1 gap-6">
                     {reviews.map(r => (
                         <div key={r._id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition flex flex-col md:flex-row gap-6">
                             {/* Product Info */}
                             <div className="w-full md:w-1/4 shrink-0 flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                                 <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden border border-gray-200 shrink-0">
                                     <img src={r.product?.images?.[0] || 'https://placehold.co/100/e0e7ff/4f46e5?text=SP'} className="w-full h-full object-cover" alt="" />
                                 </div>
                                 <div className="overflow-hidden">
                                     <p className="text-[10px] font-black text-indigo-400 uppercase mb-1">Sản phẩm</p>
                                     <p className="font-bold text-gray-800 text-sm line-clamp-2 leading-snug">{r.product?.name}</p>
                                 </div>
                             </div>

                             {/* Review Content */}
                             <div className="flex-1 flex flex-col">
                                 <div className="flex items-center justify-between mb-4">
                                     <div className="flex items-center gap-3">
                                         <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-black">
                                             {r.user?.name?.charAt(0).toUpperCase() || 'U'}
                                         </div>
                                         <div>
                                             <p className="font-bold text-gray-900">{r.user?.name || 'Khách ẩn danh'}</p>
                                             <div className="flex gap-0.5 mt-0.5">
                                                 {[...Array(5)].map((_, i) => (
                                                     <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'text-yellow-400 fill-current' : 'text-gray-200'}`} />
                                                 ))}
                                             </div>
                                         </div>
                                     </div>
                                     <span className="text-xs text-gray-400 font-bold">{new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                                 </div>
                                 <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-50 italic text-gray-700 leading-relaxed font-medium">
                                     "{r.comment}"
                                 </div>
                             </div>
                         </div>
                     ))}
                 </div>
             )}
          </main>
      </div>
  )
}

export default SellerReviews;
