import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, ChevronRight, Loader2, User, MapPin, Calendar, Tag } from 'lucide-react';
import { useModal } from '../context/ModalContext';
import { formatPrice } from '../utils/formatPrice';

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  const { showAlert } = useModal();

  useEffect(() => {
    if (!token || user?.role !== 'admin') {
        navigate('/login');
        return;
    }

    const fetchAllOrders = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/orders/all`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Không thể tải dữ liệu đơn hàng');
            const data = await res.json();
            setOrders(data);
        } catch (err) {
            showAlert(err.message, 'Lỗi', 'warning');
        } finally {
            setLoading(false);
        }
    };
    
    fetchAllOrders();
  }, [token, navigate, user, showAlert]);

  const getStatusStyle = (status) => {
    const s = status.toLowerCase();
    if (s === 'delivered') return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    if (s === 'pending') return 'bg-amber-50 text-amber-600 border-amber-100';
    if (s === 'cancelled') return 'bg-red-50 text-red-600 border-red-100';
    return 'bg-blue-50 text-blue-600 border-blue-100';
  };

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
          <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
              <div className="flex items-center justify-between mb-8">
                  <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center">
                      <ShoppingBag className="w-8 h-8 mr-3 text-indigo-600" /> Quản Lý Đơn Hàng Hệ Thống
                  </h1>
                  <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 text-sm font-bold text-gray-500">
                      Tổng số: {orders.length} đơn
                  </div>
              </div>

              {loading ? (
                  <div className="text-center py-20"><Loader2 className="animate-spin text-indigo-600 w-10 h-10 mx-auto" /></div>
              ) : orders.length === 0 ? (
                  <div className="bg-white rounded-3xl p-20 text-center border-2 border-dashed border-gray-100">
                      <ShoppingBag className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                      <p className="text-gray-500 font-bold">Chưa có đơn hàng nào được ghi nhận.</p>
                  </div>
              ) : (
                  <div className="space-y-4">
                      {orders.map(order => (
                          <div key={order._id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition group overflow-hidden relative">
                              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                  <div className="flex-1">
                                      <div className="flex items-center gap-3 mb-3">
                                          <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-lg text-xs font-mono font-bold tracking-wider uppercase">#{order._id.slice(-8)}</span>
                                          <span className={`px-3 py-1 rounded-lg text-xs font-bold border uppercase tracking-wider ${getStatusStyle(order.status)}`}>
                                              {order.status}
                                          </span>
                                      </div>
                                      
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-3 gap-x-8">
                                          <div className="flex items-center text-sm text-gray-600">
                                              <User className="w-4 h-4 mr-2 text-gray-400" />
                                              <span className="font-semibold text-gray-800 mr-2">{order.customer?.name}</span>
                                              <span className="text-gray-400 text-xs">({order.customer?.email})</span>
                                          </div>
                                          <div className="flex items-center text-sm text-gray-600">
                                              <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                                              {new Date(order.createdAt).toLocaleString('vi-VN')}
                                          </div>
                                          <div className="flex items-center text-sm text-gray-600 lg:col-span-1">
                                              <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                                              <span className="line-clamp-1">{order.shippingAddress}</span>
                                          </div>
                                      </div>
                                  </div>

                                  <div className="flex items-center justify-between lg:justify-end gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-gray-50">
                                      <div className="text-right">
                                          <p className="text-xs text-gray-400 font-bold uppercase mb-1">Tổng cộng</p>
                                          <p className="text-xl font-black text-indigo-600">{formatPrice(order.totalAmount)}</p>
                                      </div>
                                      <button className="w-10 h-10 rounded-full bg-gray-50 text-gray-400 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition shadow-sm">
                                          <ChevronRight className="w-5 h-5" />
                                      </button>
                                  </div>
                              </div>

                              {/* Mini Product List Overlay (on hover) */}
                              <div className="mt-4 pt-4 border-t border-gray-50 hidden group-hover:block animate-fade-in">
                                 <div className="flex flex-wrap gap-4">
                                    {order.items?.map((item, idx) => (
                                       <div key={idx} className="flex items-center gap-2 bg-gray-50 pr-3 rounded-lg overflow-hidden border border-gray-100">
                                          <div className="w-8 h-8 bg-gray-200">
                                             <img src={item.product?.images?.[0]} className="w-full h-full object-cover" alt="" />
                                          </div>
                                          <span className="text-xs font-bold text-gray-700">{item.product?.name}</span>
                                          <span className="text-[10px] text-indigo-500 font-black">x{item.quantity}</span>
                                       </div>
                                    ))}
                                 </div>
                              </div>
                          </div>
                      ))}
                  </div>
              )}
          </main>
      </div>
  );
}

export default AdminOrders;
