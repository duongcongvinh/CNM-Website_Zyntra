import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Package, Check, X, Clock } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function SellerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const { showAlert, showConfirm } = useModal();
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (!token || user?.role !== 'seller') {
        navigate('/login');
        return;
    }

    const fetchOrders = async () => {
        try {
            // Seller fetch orders
            const res = await fetch(`http://localhost:5000/api/orders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed');
            const data = await res.json();
            
            // Đảo ngược mảng để đơn hàng mới nhất lên đầu
            setOrders(Array.isArray(data) ? [...data].reverse() : []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    fetchOrders();
  }, [token, navigate, user]);

  const updateStatus = async (orderId, newStatus) => {
    const isConf = await showConfirm('Bạn có chắc chắn muốn cập nhật trạng thái đơn này?', 'Xác nhận trạng thái');
    if(!isConf) return;
    try {
        const res = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });
        if (!res.ok) throw new Error('Cập nhật thất bại');
        setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
        showAlert('Cập nhật đơn hàng thành công', 'Thành công', 'success');
    } catch (err) {
        showAlert(err.message, 'Lỗi', 'warning');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
        case 'pending': return <span className="flex items-center text-amber-600 bg-amber-50 px-2 py-1 rounded text-xs font-bold"><Clock className="w-3 h-3 mr-1" /> Chờ xác nhận</span>;
        case 'confirmed': return <span className="flex items-center text-blue-600 bg-blue-50 px-2 py-1 rounded text-xs font-bold"><Package className="w-3 h-3 mr-1" /> Đã xác nhận</span>;
        case 'shipped': return <span className="flex items-center text-indigo-600 bg-indigo-50 px-2 py-1 rounded text-xs font-bold"><Package className="w-3 h-3 mr-1" /> Đã giao ĐVVC</span>;
        case 'delivered': return <span className="flex items-center text-emerald-600 bg-emerald-50 px-2 py-1 rounded text-xs font-bold"><Check className="w-3 h-3 mr-1" /> Giao thành công</span>;
        case 'cancelled': return <span className="flex items-center text-red-600 bg-red-50 px-2 py-1 rounded text-xs font-bold"><X className="w-3 h-3 mr-1" /> Đã hủy</span>;
        default: return <span className="text-gray-500 font-bold text-xs">{status}</span>;
    }
  };

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center">
                    <FileText className="w-8 h-8 mr-3 text-indigo-600" /> Đơn Hàng Của Khách
                </h1>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
               {loading ? (
                   <div className="text-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div></div>
               ) : orders.length === 0 ? (
                   <div className="text-center text-gray-500 py-10">Bạn chưa có đơn đặt hàng nào.</div>
               ) : (
                   <div className="space-y-6">
                       {orders.map(order => (
                           <div key={order._id} className="border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                               <div>
                                   <div className="flex items-center gap-2 mb-2">
                                      <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">#{order._id.substring(order._id.length - 8).toUpperCase()}</span>
                                      {getStatusBadge(order.status)}
                                   </div>
                                   <p className="text-sm"><strong>Giao đến:</strong> {order.shippingAddress}</p>
                                   <p className="text-sm"><strong>Tổng tiền:</strong> <span className="text-indigo-600 font-bold">{order.totalAmount?.toLocaleString('vi-VN')}₫</span></p>
                               </div>
                               
                               <div className="flex flex-wrap gap-2 md:w-1/3 shrink-0">
                                  {order.status === 'pending' && (
                                     <button onClick={() => updateStatus(order._id, 'confirmed')} className="flex-1 bg-blue-600 text-white px-3 py-2 text-sm font-bold rounded-lg hover:bg-blue-700">Duyệt & Đóng gói</button>
                                  )}
                                  {order.status === 'confirmed' && (
                                     <button onClick={() => updateStatus(order._id, 'shipped')} className="flex-1 bg-indigo-600 text-white px-3 py-2 text-sm font-bold rounded-lg hover:bg-indigo-700">Giao ĐVVC</button>
                                  )}
                               </div>
                           </div>
                       ))}
                   </div>
               )}
            </div>
         </main>
      </div>
  )
}
export default SellerOrders;
