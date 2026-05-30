import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, X, Loader2, Video, Package } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function SellerLivestreamForm() {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    const { showAlert } = useModal();
    
    const [loading, setLoading] = useState(false);
    const [myProducts, setMyProducts] = useState([]);
    
    const [form, setForm] = useState({
        title: '',
        description: '',
        products: []
    });

    useEffect(() => {
        if (!token || user?.role !== 'seller') {
            navigate('/login');
            return;
        }

        const fetchInitialData = async () => {
            try {
                // Check if already has active stream
                const streamRes = await fetch(`http://localhost:5000/api/livestreams?all=true`);
                if (streamRes.ok) {
                    const streams = await streamRes.json();
                    const hasActive = streams.some(s => {
                        const sId = s.seller?._id || s.seller;
                        return (sId === user._id || sId === user.id) && s.isActive;
                    });
                    if (hasActive) {
                        showAlert('Bạn đã có một phiên livestream đang diễn ra. Vui lòng kết thúc phiên cũ trước khi tạo mới.', 'Thông báo', 'warning');
                        navigate('/seller-livestreams');
                        return;
                    }
                }

                const res = await fetch(`http://localhost:5000/api/products`);
                if (!res.ok) throw new Error('Failed to fetch');
                const data = await res.json();
                
                const sellerProducts = data.filter(p => {
                    const sId = p.seller?._id || p.seller;
                    return sId === user._id || sId === user.id;
                });
                setMyProducts(sellerProducts);
            } catch (err) {
                console.error(err);
                showAlert(err.message, 'Lỗi', 'warning');
            }
        };
        fetchInitialData();
    }, [token, navigate, user, showAlert]);

    const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleProductSelect = (productId) => {
        setForm(prev => {
            const isSelected = prev.products.includes(productId);
            if (isSelected) {
                return { ...prev, products: prev.products.filter(id => id !== productId) };
            } else {
                return { ...prev, products: [...prev.products, productId] };
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.title.trim()) {
            showAlert('Vui lòng nhập chủ đề phiên Live', 'Lỗi', 'warning');
            return;
        }
        setLoading(true);

        try {
            const res = await fetch('http://localhost:5000/api/livestreams', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: form.title,
                    description: form.description,
                    products: form.products
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || 'Lỗi tạo phòng Live');
            
            showAlert('Tạo phòng Live thành công!', 'Thành công', 'success');
            navigate('/seller-livestreams');
        } catch (err) {
            showAlert(err.message, 'Lỗi', 'warning');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-gray-50 min-h-screen py-10 font-sans">
            <div className="container mx-auto px-4 max-w-4xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                    <h1 className="text-2xl lg:text-3xl font-black text-gray-900 flex items-center">
                        <Video className="w-8 h-8 mr-3 text-red-500" /> Tạo Phòng Livestream
                    </h1>
                    <button onClick={() => navigate('/seller-livestreams')} className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 font-bold transition flex items-center shadow-sm">
                        <X className="w-5 h-5 mr-2" /> Hủy bỏ
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-6 md:p-8 space-y-8">
                        {/* Basic Info */}
                        <div className="space-y-5">
                            <h2 className="text-lg font-bold text-gray-800 border-b border-gray-100 pb-2">Thông Tin Phiên Live</h2>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Chủ đề <span className="text-red-500">*</span></label>
                                <input required type="text" name="title" value={form.title} onChange={handleChange} placeholder="Ví dụ: Sale khủng siêu to khổng lồ cuối tuần..." className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition" />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Lời giới thiệu ngắn</label>
                                <textarea rows="3" name="description" value={form.description} onChange={handleChange} placeholder="Mô tả nội dung phiên live để thu hút người xem..." className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"></textarea>
                            </div>
                        </div>

                        {/* Product Selection */}
                        <div className="space-y-5">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                                <h2 className="text-lg font-bold text-gray-800 flex items-center"><Package className="w-5 h-5 mr-2 text-indigo-500" /> Chọn Sản Phẩm Mở Bán</h2>
                                <span className="text-sm font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">Đã chọn: {form.products.length} / {myProducts.length}</span>
                            </div>
                            
                            {myProducts.length === 0 ? (
                                <div className="text-center p-8 bg-gray-50 border border-dashed border-gray-200 rounded-xl text-gray-500">
                                    Bạn chưa có sản phẩm nào để đính kèm vào Livestream. Vui lòng thêm sản phẩm trước.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto p-1 custom-scrollbar">
                                    {myProducts.map(p => {
                                        const isSelected = form.products.includes(p._id);
                                        return (
                                            <div 
                                                key={p._id} 
                                                onClick={() => handleProductSelect(p._id)}
                                                className={`cursor-pointer border-2 rounded-xl p-3 flex items-start gap-3 transition ${isSelected ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300 bg-white'}`}
                                            >
                                                <input 
                                                    type="checkbox" 
                                                    checked={isSelected}
                                                    readOnly
                                                    className="mt-1 w-4 h-4 text-red-600 rounded border-gray-300 focus:ring-red-500 cursor-pointer"
                                                />
                                                <div className="flex-1">
                                                    <p className="font-bold text-sm text-gray-800 line-clamp-2">{p.name}</p>
                                                    <p className="font-bold text-red-500 text-sm mt-1">{p.price?.toLocaleString('vi-VN')}₫</p>
                                                    <p className="text-xs text-gray-500 mt-1">Kho: {p.stock}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-gray-50 px-6 py-5 border-t border-gray-200 flex justify-end gap-4">
                        <button type="submit" disabled={loading} className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-xl font-bold transition shadow-lg shadow-red-200 flex items-center justify-center disabled:opacity-50">
                            {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Video className="w-5 h-5 mr-2" />} 
                            Bắt Đầu Livestream
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default SellerLivestreamForm;
