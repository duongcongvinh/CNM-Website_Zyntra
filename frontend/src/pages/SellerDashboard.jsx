import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChartBar, Package, LayoutList, Loader2, DollarSign, Clock, Video, Tag, Star } from 'lucide-react';
import { useModal } from '../context/ModalContext';
import io from 'socket.io-client';
import socket from '../socket';

function SellerDashboard() {
  const { showAlert, showConfirm } = useModal();
  const [stats, setStats] = useState(null);
  const [activeStream, setActiveStream] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [chartPeriod, setChartPeriod] = useState('week'); // 'week' or 'year'
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  const fetchSellerData = async () => {
    try {
        const [prodRes, ordRes, streamRes, reviewRes] = await Promise.all([
            fetch('http://localhost:5000/api/products/manage', { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch('http://localhost:5000/api/orders', { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch('http://localhost:5000/api/livestreams?all=true'),
            fetch('http://localhost:5000/api/reviews/seller/my-reviews', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        // Parse each response safely - if one fails, default to empty array
        let products = [];
        let orders = [];
        let streams = [];
        let reviews = [];

        try { products = await prodRes.json(); } catch(e) { console.error('Products parse error', e); }
        try { orders = await ordRes.json(); } catch(e) { console.error('Orders parse error', e); }
        try { streams = await streamRes.json(); } catch(e) { console.error('Streams parse error', e); }
        try { reviews = await reviewRes.json(); } catch(e) { console.error('Reviews parse error', e); }

        // Ensure arrays
        if (!Array.isArray(products)) { console.warn('Products is not array:', products); products = []; }
        if (!Array.isArray(orders)) { console.warn('Orders is not array:', orders); orders = []; }
        if (!Array.isArray(streams)) { console.warn('Streams is not array:', streams); streams = []; }
        if (!Array.isArray(reviews)) { console.warn('Reviews is not array:', reviews); reviews = []; }
        
        console.log('Dashboard data:', { products: products.length, orders: orders.length, streams: streams.length, reviews: reviews.length });
        console.log('Orders detail:', orders.map(o => ({ id: o._id, status: o.status, total: o.totalAmount })));

        // Ensure we have a valid seller ID
        const sellerId = user?._id || user?.id || user?.uid;
        
        // Filter seller's streams (streams list is public, so we still filter here)
        const sellerStreams = streams.filter(s => {
            const sId = s.seller?._id || s.seller;
            return sId && sellerId && sId.toString() === sellerId.toString();
        });
        
        const myActiveStream = sellerStreams.find(s => s.isActive);
        if (myActiveStream) setActiveStream(myActiveStream);
        
        let totalRevenue = 0;
        let pendingOrders = 0;
        const validOrders = [];
        
        // The backend /api/orders already filters orders for this seller.
        // We just need to aggregate the totals.
        orders.forEach(order => {
            if(order.status === 'pending') pendingOrders++;
            
            if(order.status === 'delivered') {
                let orderRevenueForSeller = 0;
                // For revenue, we sum up only the price of products belonging to this seller in the order
                order.items.forEach(item => {
                    const itemSellerId = item.product?.seller?._id || item.product?.seller;
                    if(itemSellerId && sellerId && itemSellerId.toString() === sellerId.toString()) {
                        orderRevenueForSeller += (item.price * item.quantity);
                    } else if (!itemSellerId) {
                        // Fallback if seller is not populated, but products should be filtered anyway
                        orderRevenueForSeller += (item.price * item.quantity);
                    }
                });
                
                if (orderRevenueForSeller > 0) {
                    totalRevenue += orderRevenueForSeller;
                    validOrders.push({
                       date: new Date(order.createdAt),
                       revenue: orderRevenueForSeller
                    });
                }
            }
        });

        setDeliveredOrders(validOrders);

        // Livestream Stats (Sum of actual views)
        const totalStreamViews = sellerStreams.reduce((acc, s) => acc + (s.views || 0), 0);

        // Calculate actual average rating from reviews
        // my-reviews endpoint already returns only seller's product reviews
        const avgRating = reviews.length > 0 
            ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) 
            : "5.0";

        setStats({
            totalProducts: products.length,
            totalRevenue,
            pendingOrders,
            totalStreams: sellerStreams.length,
            totalStreamViews,
            avgRating
        });
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || user?.role !== 'seller') {
        navigate('/login');
        return;
    }

    fetchSellerData();

    // Socket Setup for Real-time Notifications
    const sellerId = user?._id || user?.id;
    if (sellerId) {
        // Connect if not connected
        if (!socket.connected) {
            socket.connect();
        }
        
        // Function to register seller (defined here to have access to sellerId)
        const register = () => {
            console.log('Registering seller on socket:', socket.id);
            socket.emit('register-seller', sellerId);
        };

        // If already connected, register now. Otherwise, the 'connect' listener will handle it.
        if (socket.connected) {
            register();
        }

        // Thông báo khi có đơn hàng mới
        const handleNewOrder = (data) => {
            showAlert(`Chúc mừng! Bạn có đơn hàng mới trị giá ${data.totalAmount?.toLocaleString()} ₫`, 'Đơn hàng mới', 'success');
            fetchSellerData(); // Refresh stats
        };

        // Cập nhật lượt xem live realtime
        const handleViewUpdate = () => {
            fetchSellerData(); // Refresh stats to get new view count
        };

        socket.on('connect', register);
        socket.on('new-order', handleNewOrder);
        socket.on('stream-view-update', handleViewUpdate);

        return () => {
            socket.off('connect', register);
            socket.off('new-order', handleNewOrder);
            socket.off('stream-view-update', handleViewUpdate);
        };
    }
  }, [token, navigate]);

  // Calculate Chart Data
  const chartData = React.useMemo(() => {
     const data = [];
     const now = new Date();
     
     if (chartPeriod === 'week') {
         // Last 7 days
         for (let i = 6; i >= 0; i--) {
             const d = new Date(now);
             d.setDate(d.getDate() - i);
             const label = `${d.getDate()}/${d.getMonth()+1}`;
             
             // Sum revenue for this day
             const revenue = deliveredOrders.reduce((sum, order) => {
                 if (order.date.getDate() === d.getDate() && order.date.getMonth() === d.getMonth() && order.date.getFullYear() === d.getFullYear()) {
                     return sum + order.revenue;
                 }
                 return sum;
             }, 0);
             
             data.push({ label, revenue });
         }
     } else {
         // 12 Months of current year
         for (let i = 0; i < 12; i++) {
             const label = `T${i + 1}`;
             const revenue = deliveredOrders.reduce((sum, order) => {
                 if (order.date.getMonth() === i && order.date.getFullYear() === now.getFullYear()) {
                     return sum + order.revenue;
                 }
                 return sum;
             }, 0);
             data.push({ label, revenue });
         }
     }
     
     const maxRev = Math.max(...data.map(d => d.revenue), 1000); // minimum scale
     return data.map(d => ({
         ...d,
         height: Math.max((d.revenue / maxRev) * 100, 5) // At least 5% height to show a small bar
     }));
  }, [deliveredOrders, chartPeriod]);

  return (
      <div className="bg-gray-50 min-h-screen pb-12 text-left">
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center mb-1">
                        <ChartBar className="w-8 h-8 mr-3 text-indigo-600" /> Báo Cáo Kinh Doanh
                    </h1>
                    <p className="text-gray-500 text-sm font-medium">Chào mừng trở lại, <span className="text-indigo-600">{user?.name}</span>. Đây là kết quả kinh doanh của bạn.</p>
                </div>
                {activeStream && (
                    <Link to={`/livestream?id=${activeStream._id}`} className="bg-red-500 text-white px-4 py-2 rounded-xl text-xs font-black animate-pulse flex items-center shadow-lg shadow-red-200">
                        <span className="w-2 h-2 bg-white rounded-full mr-2"></span> ĐANG LIVE: {activeStream.title}
                    </Link>
                )}
            </div>

            {loading ? (
                <div className="text-center py-20"><Loader2 className="animate-spin text-indigo-600 w-10 h-10 mx-auto" /></div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl p-6 shadow-lg shadow-indigo-100 text-white flex items-center justify-between col-span-1 md:col-span-2 lg:col-span-1">
                             <div>
                                 <p className="text-indigo-100 text-[10px] font-black uppercase mb-1 tracking-wider">Doanh thu thực nhận</p>
                                 <p className="text-3xl font-black">{stats?.totalRevenue?.toLocaleString('vi-VN') || 0} ₫</p>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                                 <DollarSign className="w-6 h-6" />
                             </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center justify-between">
                             <div>
                                 <p className="text-gray-400 text-[10px] font-black uppercase mb-1 tracking-wider">Đơn hàng mới</p>
                                 <p className="text-3xl font-black text-amber-600">{stats?.pendingOrders || 0}</p>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                 <Clock className="w-6 h-6" />
                             </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center justify-between">
                             <div>
                                 <p className="text-gray-400 text-[10px] font-black uppercase mb-1 tracking-wider">Tổng lượt xem Live</p>
                                 <p className="text-3xl font-black text-rose-600">{stats?.totalStreamViews?.toLocaleString('vi-VN') || 0}</p>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                                 <Video className="w-6 h-6" />
                             </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center justify-between">
                             <div>
                                 <p className="text-gray-400 text-[10px] font-black uppercase mb-1 tracking-wider">Đánh giá Shop</p>
                                 <div className="flex items-center gap-1.5">
                                    <p className="text-3xl font-black text-indigo-900">{stats?.avgRating || "5.0"}</p>
                                    <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                                 </div>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                 <Star className="w-6 h-6" />
                             </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Link to="/seller-products" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition group flex items-start gap-4">
                             <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <LayoutList className="w-6 h-6" />
                             </div>
                             <div className="text-left">
                                 <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-indigo-600 transition tracking-tighter">Kho Hàng & Khuyến Mãi</h3>
                                 <p className="text-gray-500 text-sm font-medium">Cập nhật nhanh tồn kho, giá bán và thiết lập giảm giá sản phẩm hàng loạt.</p>
                             </div>
                        </Link>
                        
                        <Link to="/seller-orders" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition group flex items-start gap-4 relative overflow-hidden">
                             {stats?.pendingOrders > 0 && (
                                 <div className="absolute top-0 right-0">
                                     <div className="bg-rose-600 text-white text-[10px] font-black px-3 py-1.5 rounded-bl-xl flex items-center gap-1 shadow-lg animate-pulse">
                                         <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                                         {stats.pendingOrders} ĐƠN CẦN DUYỆT
                                     </div>
                                 </div>
                             )}
                             <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <Package className="w-6 h-6" />
                             </div>
                             <div className="text-left">
                                 <div className="flex items-center gap-2 mb-2">
                                     <h3 className="font-bold text-gray-900 text-xl group-hover:text-emerald-600 transition tracking-tighter">Đơn Hàng & Vận Chuyển</h3>
                                     {stats?.pendingOrders > 0 && (
                                         <div className="bg-rose-100 text-rose-600 w-6 h-6 rounded-full flex items-center justify-center animate-bounce shadow-sm">
                                             <span className="font-black text-sm">!</span>
                                         </div>
                                     )}
                                 </div>
                                 <p className="text-gray-500 text-sm font-medium">Xử lý ngay các đơn hàng mới, cập nhật tình trạng giao hàng tới người mua.</p>
                             </div>
                        </Link>

                        <Link to="/seller-livestreams" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-red-200 transition group flex items-start gap-4">
                             <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <Video className="w-6 h-6" />
                             </div>
                             <div className="text-left">
                                 <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-red-600 transition tracking-tighter">Kênh Livestream</h3>
                                 <p className="text-gray-500 text-sm font-medium">Bắt đầu phiên Live để bùng nổ doanh số và tương tác trực tiếp với khách hàng.</p>
                             </div>
                        </Link>

                        <Link to="/seller-reviews" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-yellow-300 transition group flex items-start gap-4">
                             <div className="w-12 h-12 rounded-xl bg-yellow-50 text-yellow-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <Star className="w-6 h-6" />
                             </div>
                             <div className="text-left">
                                 <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-yellow-600 transition tracking-tighter">Đánh Giá Từ Khách</h3>
                                 <p className="text-gray-500 text-sm font-medium">Lắng nghe phản hồi từ người mua để cải thiện dịch vụ và sản phẩm của bạn.</p>
                             </div>
                        </Link>
                    </div>

                    <div className="mt-8 bg-white rounded-2xl p-8 border border-gray-100 shadow-sm overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                            <Tag className="w-24 h-24 text-indigo-900" />
                        </div>
                        <div className="flex items-center justify-between mb-8">
                            <div className="text-left">
                                <h3 className="font-bold text-gray-900 text-xl">Thống kê Doanh thu</h3>
                                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">
                                    {chartPeriod === 'week' ? 'Chu kỳ 7 ngày gần nhất' : `Trong năm ${new Date().getFullYear()}`}
                                </p>
                            </div>
                            <select 
                                value={chartPeriod} 
                                onChange={(e) => setChartPeriod(e.target.value)}
                                className="bg-gray-50 border-none rounded-lg text-xs font-bold text-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                            >
                                <option value="week">Theo 7 ngày</option>
                                <option value="year">Theo 12 tháng</option>
                            </select>
                        </div>
                        <div className="flex items-end justify-between h-56 gap-2 sm:gap-4 px-2 sm:px-4 overflow-hidden pt-10">
                            {chartData.map((item, i) => (
                                <div key={i} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                                    <div 
                                        className={`w-full rounded-t-xl transition-all duration-700 relative flex items-end justify-center ${
                                            item.revenue > 0 
                                            ? 'bg-gradient-to-t from-indigo-500 to-indigo-400 shadow-sm shadow-indigo-200 group-hover:from-indigo-600 group-hover:to-indigo-500' 
                                            : 'bg-slate-100 group-hover:bg-slate-200'
                                        }`} 
                                        style={{ height: `${item.height}%` }}
                                    >
                                        <div className="absolute -top-10 bg-gray-900 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-xl whitespace-nowrap z-20">
                                            {item.revenue.toLocaleString('vi-VN')} ₫
                                        </div>
                                        <div className="w-2 h-2 bg-white rounded-full mb-2 opacity-20 group-hover:opacity-100 transition"></div>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-black mt-4 uppercase tracking-widest">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
         </main>
      </div>
  )
}
export default SellerDashboard;
