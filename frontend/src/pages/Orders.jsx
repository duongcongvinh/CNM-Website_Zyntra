import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { formatPrice } from '../utils/formatPrice';
import { useModal } from '../context/ModalContext';

export default function Orders() {
    const { showAlert, showConfirm } = useModal();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reviewModal, setReviewModal] = useState({ isOpen: false, productId: null, orderId: null });
    const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

    useEffect(() => {
        const checkPaymentStatus = async () => {
            const params = new URLSearchParams(window.location.search);
            const orderCode = params.get('orderCode');
            const status = params.get('status');

            if (orderCode && status === 'PAID') {
                try {
                    const res = await api.get(`/orders/${orderCode}/payment-status`);
                    if (res.data.paid) {
                        showAlert('🎉 Chúc mừng! Thanh toán qua mã QR đã thành công.', 'Thanh toán thành công', 'success');
                    }
                } catch (err) {
                    console.error('Verify payment error:', err);
                }
                // Dọn URL
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        };

        const fetchOrders = async () => {
            try {
                const res = await api.get('/orders/my-orders');
                setOrders(Array.isArray(res.data) ? [...res.data].reverse() : []);
            } catch (err) {
                console.error('Lỗi tải đơn hàng', err);
                showAlert('Không thể tải danh sách đơn hàng', 'Lỗi', 'warning');
            } finally {
                setLoading(false);
            }
        };
        
        checkPaymentStatus().then(fetchOrders);
    }, []);

    const updateStatus = async (orderId, newStatus) => {
        const confirmMsg =
            newStatus === 'cancelled'
                ? 'Bạn có chắc muốn hủy đơn hàng này?'
                : 'Xác nhận đã nhận hàng?';
        const confirmed = await showConfirm(confirmMsg);
        if (!confirmed) return;

        try {
            if (newStatus === 'cancelled') {
                await api.patch(`/orders/${orderId}/cancel`);
            } else {
                await api.patch(`/orders/${orderId}/status`, { status: newStatus });
            }
            // Cập nhật local state
            setOrders((prev) =>
                prev.map((order) =>
                    order._id === orderId ? { ...order, status: newStatus } : order
                )
            );
            showAlert(
                newStatus === 'cancelled'
                    ? 'Đã hủy đơn hàng'
                    : 'Cảm ơn bạn! Đơn hàng đã hoàn tất.',
                'Thành công',
                'success'
            );
        } catch (err) {
            console.error(err);
            showAlert('Cập nhật thất bại, vui lòng thử lại', 'Lỗi', 'warning');
        }
    };

    const submitReview = async (e) => {
        e.preventDefault();
        try {
            await api.post('/reviews', {
                product: reviewModal.productId,
                rating: reviewForm.rating,
                comment: reviewForm.comment
            });
            showAlert('Cảm ơn bạn đã đánh giá sản phẩm!', 'Thành công', 'success');
            setReviewModal({ isOpen: false, productId: null, orderId: null });
            setReviewForm({ rating: 5, comment: '' });
        } catch (err) {
            console.error(err);
            showAlert('Gửi đánh giá thất bại', 'Lỗi', 'warning');
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            pending: { text: 'Chờ xác nhận', color: 'text-amber-600 bg-amber-50 border-amber-200', icon: '⏳' },
            confirmed: { text: 'Đã xác nhận', color: 'text-blue-600 bg-blue-50 border-blue-200', icon: '✅' },
            shipped: { text: 'Đang giao hàng', color: 'text-indigo-600 bg-indigo-50 border-indigo-200', icon: '🚚' },
            delivered: { text: 'Đã giao thành công', color: 'text-emerald-600 bg-emerald-50 border-emerald-200', icon: '✔️' },
            cancelled: { text: 'Đã hủy', color: 'text-red-600 bg-red-50 border-red-200', icon: '❌' },
        };
        const s = statusMap[status] || { text: status, color: 'text-gray-600 bg-gray-50', icon: '📦' };
        return (
            <span className={`flex items-center px-2 py-1 rounded-md border text-sm font-bold ${s.color}`}>
                <span className="mr-1.5">{s.icon}</span> {s.text}
            </span>
        );
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (orders.length === 0) {
        return (
            <div className="text-center py-12">
                <div className="text-6xl mb-4">📦</div>
                <h2 className="text-xl font-bold text-gray-700 mb-2">Chưa có đơn hàng nào</h2>
                <p className="text-gray-500 mb-6">Hãy khám phá và đặt mua sản phẩm đầu tiên!</p>
                <Link to="/" className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700">
                    Tiếp tục mua sắm
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen pb-12">
            <main className="container mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold text-gray-800 mb-6">📋 Quản lý đơn hàng</h1>
                <div className="space-y-6">
                    {orders.map((order) => (
                        <div key={order._id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            {/* Header */}
                            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-3">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        Mã đơn: <span className="font-mono font-bold text-gray-800">#{order._id.slice(-8).toUpperCase()}</span>
                                    </p>
                                    <p className="text-xs text-gray-400">
                                        {new Date(order.createdAt).toLocaleString('vi-VN')}
                                    </p>
                                </div>
                                {getStatusBadge(order.status)}
                            </div>

                            {/* Timeline Theo Dõi Đơn Hàng */}
                            <div className="px-6 py-6 border-b border-gray-50">
                                <div className="relative flex justify-between items-center max-w-2xl mx-auto">
                                    {/* Line Background */}
                                    <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -translate-y-1/2"></div>
                                    
                                    {/* Progress Line */}
                                    <div 
                                        className="absolute top-1/2 left-0 h-1 transition-all duration-700 -translate-y-1/2"
                                        style={{ 
                                            backgroundColor: order.status === 'cancelled' ? '#ef4444' : '#10b981',
                                            width: order.status === 'cancelled' ? '100%' : order.status === 'delivered' ? '100%' : order.status === 'shipped' ? '66%' : order.status === 'confirmed' ? '33%' : '0%'
                                        }}
                                    ></div>

                                    {/* Stages */}
                                    {[
                                        { s: 'pending', label: 'Đặt hàng', icon: '📝' },
                                        { s: 'confirmed', label: 'Xác nhận', icon: '📞' },
                                        { s: 'shipped', label: 'Giao hàng', icon: '🚚' },
                                        { s: 'delivered', label: 'Hoàn tất', icon: '⭐' }
                                    ].map((stage, i, arr) => {
                                        const statusOrder = ['pending', 'confirmed', 'shipped', 'delivered'];
                                        const currentIndex = statusOrder.indexOf(order.status);
                                        const stageIndex = statusOrder.indexOf(stage.s);
                                        const isActive = order.status !== 'cancelled' && stageIndex <= currentIndex;
                                        const isCancelled = order.status === 'cancelled';

                                        return (
                                            <div key={stage.s} className="relative z-10 flex flex-col items-center">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 bg-white ${isCancelled ? 'border-red-500 text-red-500' : isActive ? 'border-emerald-500 text-emerald-500 scale-110 shadow-lg shadow-emerald-100' : 'border-gray-200 text-gray-400'}`}>
                                                    <span className="text-lg">{isCancelled ? '❌' : stage.icon}</span>
                                                </div>
                                                <span className={`absolute -bottom-7 text-[10px] font-black uppercase tracking-tighter whitespace-nowrap ${isCancelled ? 'text-red-500' : isActive ? 'text-emerald-600' : 'text-gray-400'}`}>
                                                    {isCancelled && stageIndex === currentIndex ? 'Đã hủy' : stage.label}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Danh sách sản phẩm */}
                            <div className="p-6 space-y-4">
                                {order.items?.map((item, idx) => (
                                    <div key={idx} className="flex gap-4 border-b border-gray-100 pb-3 last:border-0">
                                        <img
                                            src={item.product?.images?.[0] || 'https://placehold.co/80/e2e8f0/64748b'}
                                            alt={item.product?.name}
                                            className="w-16 h-16 object-cover rounded-lg bg-gray-100"
                                        />
                                        <div className="flex-1">
                                            <Link
                                                to={`/product-detail?id=${item.product?._id}`}
                                                className="font-bold text-gray-800 hover:text-indigo-600"
                                            >
                                                {item.product?.name || 'Sản phẩm không còn kinh doanh'}
                                            </Link>
                                            <div className="flex justify-between items-center mt-1">
                                                <span className="text-sm text-gray-500">Số lượng: {item.quantity}</span>
                                                <span className="font-bold text-indigo-600">
                                                    {formatPrice(item.price * item.quantity)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Footer */}
                            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex flex-wrap justify-between items-center gap-4">
                                <div>
                                    <p className="text-sm text-gray-600">
                                        <span className="font-medium">Địa chỉ:</span> {order.shippingAddress}
                                    </p>
                                    <p className="text-lg font-bold text-gray-800">
                                        Tổng cộng: {formatPrice(order.totalAmount)}
                                    </p>
                                </div>
                                <div className="flex gap-3">
                                    {order.status === 'shipped' && (
                                        <button
                                            onClick={() => updateStatus(order._id, 'delivered')}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg font-semibold transition"
                                        >
                                            Đã nhận hàng
                                        </button>
                                    )}
                                    {(order.status === 'delivered') && (
                                        <div className="flex flex-wrap gap-2">
                                            {order.items?.map((item, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => setReviewModal({ isOpen: true, productId: item.product?._id, orderId: order._id })}
                                                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center"
                                                >
                                                    ⭐ Đánh giá {item.product?.name?.slice(0, 15)}...
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {(order.status === 'pending' || order.status === 'confirmed') && (
                                        <button
                                            onClick={() => updateStatus(order._id, 'cancelled')}
                                            className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-5 py-2 rounded-lg font-semibold transition"
                                        >
                                            Hủy đơn
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Review Modal */}
                {reviewModal.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setReviewModal({ isOpen: false })}></div>
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 p-6">
                            <h2 className="text-xl font-black text-gray-900 mb-4">Đánh giá sản phẩm</h2>
                            <form onSubmit={submitReview}>
                                <div className="mb-4">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Số sao (1-5)</label>
                                    <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map(star => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                                                className={`text-2xl ${star <= reviewForm.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                                            >
                                                ★
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="mb-6">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Nhận xét của bạn</label>
                                    <textarea
                                        required
                                        rows="4"
                                        className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500"
                                        placeholder="Sản phẩm rất tốt, giao hàng nhanh..."
                                        value={reviewForm.comment}
                                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                                    ></textarea>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setReviewModal({ isOpen: false })}
                                        className="flex-1 px-4 py-2 border border-gray-200 rounded-xl font-bold text-gray-600 hover:bg-gray-50"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100"
                                    >
                                        Gửi đánh giá
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}