import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ChartBar, Users, Package, Activity, Loader2, MessageSquare } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function AdminDashboard() {
  const [stats, setStats] = useState(null);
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

    const fetchStats = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/admin/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to fetch admin stats');
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    fetchStats();
  }, [token, navigate, user]);

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-8 flex items-center">
                <Activity className="w-8 h-8 mr-3 text-indigo-600" /> Bảng Điều Khiển Quản Trị
            </h1>

            {loading ? (
                <div className="text-center py-20"><Loader2 className="animate-spin text-indigo-600 w-10 h-10 mx-auto" /></div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        {/* Users Stats */}
                        <Link to="/admin-users" className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md hover:border-blue-200 transition group cursor-pointer">
                             <div>
                                 <p className="text-gray-400 text-sm font-bold uppercase mb-1 group-hover:text-blue-600 transition">Tổng Người Dùng</p>
                                 <p className="text-3xl font-black text-gray-800">{stats?.totalUsers || 0}</p>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition">
                                 <Users className="w-6 h-6" />
                             </div>
                        </Link>

                        {/* Products Stats */}
                        <Link to="/admin-products" className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md hover:border-emerald-200 transition group cursor-pointer">
                             <div>
                                 <p className="text-gray-400 text-sm font-bold uppercase mb-1 group-hover:text-emerald-600 transition">Sản Phẩm</p>
                                 <p className="text-3xl font-black text-gray-800">{stats?.totalProducts || 0}</p>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                                 <Package className="w-6 h-6" />
                             </div>
                        </Link>

                        {/* Orders Stats */}
                        <Link to="/admin-orders" className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md hover:border-amber-200 transition group cursor-pointer text-left focus:outline-none">
                             <div>
                                 <p className="text-gray-400 text-sm font-bold uppercase mb-1 group-hover:text-amber-600 transition">Tổng Đơn Hàng</p>
                                 <p className="text-3xl font-black text-gray-800">{stats?.totalOrders || 0}</p>
                             </div>
                             <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:bg-amber-600 group-hover:text-white transition">
                                 <ChartBar className="w-6 h-6" />
                             </div>
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Link to="/admin-users" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition group flex items-start gap-4">
                             <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <Users className="w-6 h-6" />
                             </div>
                             <div>
                                 <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-indigo-600 transition">Quản lý Người Dùng</h3>
                                 <p className="text-gray-500 text-sm">Xem danh sách đăng ký. Phê duyệt hoặc khóa quyền Người bán, cấp thẻ admin.</p>
                             </div>
                        </Link>
                        
                        <Link to="/admin-products" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition group flex items-start gap-4 relative overflow-hidden">
                             <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <Package className="w-6 h-6" />
                             </div>
                             <div className="flex-1">
                                 <div className="flex justify-between items-start">
                                     <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-indigo-600 transition">Kiểm duyệt Sản Phẩm</h3>
                                     {stats?.pendingProducts > 0 && (
                                         <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-bounce shadow-sm shadow-red-200 shrink-0 ml-2">
                                             {stats.pendingProducts} chờ duyệt
                                         </span>
                                     )}
                                 </div>
                                 <p className="text-gray-500 text-sm">Rà soát tất cả sản phẩm trên sàn, quản lý vi phạm và hỗ trợ kiểm soát chất lượng từ C2C/B2C.</p>
                             </div>
                        </Link>

                        <Link to="/admin-categories" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition group flex items-start gap-4">
                             <div className="w-12 h-12 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
                             </div>
                             <div>
                                 <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-pink-600 transition">Quản lý Thể Loại</h3>
                                 <p className="text-gray-500 text-sm">Thêm mới, xóa bỏ và cập nhật các danh mục ngành hàng trọng yếu của hệ thống.</p>
                             </div>
                        </Link>

                        <Link to="/admin-reviews" className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md hover:border-yellow-300 transition group flex items-start gap-4">
                             <div className="w-12 h-12 rounded-xl bg-yellow-50 text-yellow-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                 <MessageSquare className="w-6 h-6" />
                             </div>
                             <div>
                                 <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-yellow-600 transition">Quản lý Đánh Giá</h3>
                                 <p className="text-gray-500 text-sm">Kiểm soát toàn bộ nhận xét từ khách hàng trên sàn, xử lý các đánh giá vi phạm hoặc giả mạo.</p>
                             </div>
                        </Link>
                    </div>

                    {/* Simple Revenue Report Section */}
                    <div className="mt-8 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                        <h2 className="text-xl font-black text-gray-900 mb-6 flex items-center uppercase tracking-tight">
                            <ChartBar className="w-6 h-6 mr-2 text-indigo-600" /> Báo cáo doanh thu & Hoạt động
                        </h2>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2">
                                <p className="text-sm font-bold text-gray-400 mb-4 uppercase">Xu hướng 7 ngày qua</p>
                                <div className="flex items-end justify-between h-48 gap-2 px-2 mt-4">
                                    {[
                                        { day: 'T2', total: 60, segments: [{val: 30, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 20, c: 'bg-purple-500', label: 'Điện tử'}, {val: 10, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                        { day: 'T3', total: 45, segments: [{val: 20, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 15, c: 'bg-purple-500', label: 'Điện tử'}, {val: 10, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                        { day: 'T4', total: 80, segments: [{val: 45, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 25, c: 'bg-purple-500', label: 'Điện tử'}, {val: 10, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                        { day: 'T5', total: 55, segments: [{val: 30, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 15, c: 'bg-purple-500', label: 'Điện tử'}, {val: 10, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                        { day: 'T6', total: 90, segments: [{val: 50, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 25, c: 'bg-purple-500', label: 'Điện tử'}, {val: 15, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                        { day: 'T7', total: 75, segments: [{val: 35, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 30, c: 'bg-purple-500', label: 'Điện tử'}, {val: 10, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                        { day: 'CN', total: 95, segments: [{val: 45, c: 'bg-indigo-500', label: 'Thời trang'}, {val: 35, c: 'bg-purple-500', label: 'Điện tử'}, {val: 15, c: 'bg-emerald-500', label: 'Gia dụng'}] },
                                    ].map((data, i) => (
                                        <div key={i} className="flex-1 flex flex-col items-center group h-full">
                                            <div className="w-full flex-1 flex flex-col justify-end items-end relative w-full px-1 sm:px-2">
                                                <div 
                                                    className="w-full relative flex flex-col-reverse justify-start rounded-t-lg overflow-visible group-hover:ring-2 ring-brand-300 transition-all shadow-sm" 
                                                    style={{ height: `${data.total}%` }}
                                                >
                                                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] sm:text-xs font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none shadow-md">
                                                        Tổng: {(data.total * 10).toLocaleString()}k
                                                    </div>
                                                    
                                                    {data.segments.map((seg, idx) => (
                                                        <div 
                                                            key={idx} 
                                                            className={`w-full relative group/seg transition-all duration-300 ${seg.c} hover:brightness-125 hover:z-20 border-b border-white/20 last:rounded-t-lg`} 
                                                            style={{ height: `${(seg.val / data.total) * 100}%` }}
                                                        >
                                                            <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white text-gray-800 border border-gray-100 text-[10px] sm:text-xs font-bold py-1 px-2 rounded opacity-0 group-hover/seg:opacity-100 transition-all whitespace-nowrap z-30 pointer-events-none shadow-xl scale-90 group-hover/seg:scale-100 hidden sm:block">
                                                                <span className={`${seg.c} w-2 h-2 rounded-full inline-block mr-1 align-middle`}></span>
                                                                {seg.label}: {(seg.val * 10).toLocaleString()}k
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <span className="text-[10px] text-gray-500 font-extrabold mt-3 italic h-4 uppercase">{data.day}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-indigo-50/50 rounded-2xl p-6 border border-indigo-100">
                                <p className="text-sm font-bold text-indigo-400 mb-4 uppercase">Top Ngành Hàng</p>
                                <div className="space-y-4">
                                    {[
                                        { n: 'Thời trang', p: 75, c: 'bg-indigo-500' },
                                        { n: 'Điện tử', p: 45, c: 'bg-purple-500' },
                                        { n: 'Gia dụng', p: 30, c: 'bg-emerald-500' }
                                    ].map((item, i) => (
                                        <div key={i}>
                                            <div className="flex justify-between text-xs font-bold text-gray-700 mb-1">
                                                <span>{item.n}</span>
                                                <span>{item.p}%</span>
                                            </div>
                                            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                                <div className={`h-full ${item.c}`} style={{ width: `${item.p}%` }}></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
         </main>
      </div>
  )
}
export default AdminDashboard;
