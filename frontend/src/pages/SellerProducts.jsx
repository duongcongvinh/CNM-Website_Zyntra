import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Edit, Trash2, PlusCircle, FileText, Minus, Plus, Tag, Search, AlertTriangle } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function SellerProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all'); // all, low_stock, promotion
  const [updatingId, setUpdatingId] = useState(null);
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  const { showAlert, showConfirm } = useModal();

  useEffect(() => {
    if (!token || user?.role !== 'seller') {
        navigate('/login');
        return;
    }

    const fetchMyProducts = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/products/manage`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Không thể lấy danh sách sản phẩm');
            const data = await res.json();
            setProducts(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    fetchMyProducts();
  }, [token, navigate, user]);

  const updateProductField = async (id, field, value) => {
    setUpdatingId(id);
    try {
        const res = await fetch(`http://localhost:5000/api/products/${id}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ [field]: value })
        });
        if (!res.ok) throw new Error('Cập nhật thất bại');
        const updated = await res.json();
        setProducts(prev => prev.map(p => p._id === id ? updated : p));
    } catch (err) {
        showAlert(err.message, 'Lỗi', 'warning');
    } finally {
        setUpdatingId(null);
    }
  };

  const deleteProduct = async (id) => {
    const isConf = await showConfirm('Bạn có chắc chắn muốn xóa sản phẩm này?', 'Xóa sản phẩm');
    if(!isConf) return;
    try {
        const res = await fetch(`http://localhost:5000/api/products/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if(!res.ok) throw new Error('Xóa thất bại');
        setProducts(prev => prev.filter(p => p._id !== id));
        showAlert('Đã xóa sản phẩm thành công.', 'Thành công', 'success');
    } catch(err) {
        showAlert(err.message, 'Lỗi', 'warning');
    }
  };

  const filteredProducts = products.filter(p => {
      if (filterType === 'low_stock') return p.stock < 5;
      if (filterType === 'promotion') return p.discountPercentage > 0;
      return true;
  });

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-6">
                <div>
                   <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center mb-2">
                       <Package className="w-8 h-8 mr-3 text-indigo-600" /> Quản Lý Kho & Khuyến Mãi
                   </h1>
                   <p className="text-gray-500 text-sm font-medium">Theo dõi tồn kho, thiết lập giảm giá và quản lý danh mục bán hàng.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                   <div className="flex bg-white rounded-xl border border-gray-200 p-1 shadow-sm">
                       <button 
                          onClick={() => setFilterType('all')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition ${filterType === 'all' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
                       >
                           Tất cả
                       </button>
                       <button 
                          onClick={() => setFilterType('low_stock')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${filterType === 'low_stock' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
                       >
                           Sắp hết hàng {(products.filter(p => p.stock < 5).length > 0) && <span className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></span>}
                       </button>
                       <button 
                          onClick={() => setFilterType('promotion')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${filterType === 'promotion' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
                       >
                           Khuyến mãi
                       </button>
                   </div>
                   <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold flex items-center shadow-lg shadow-indigo-200 transition" onClick={() => navigate('/seller-products/form')}>
                       <PlusCircle className="w-5 h-5 mr-2" /> Thêm SP Mới
                   </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-bold">
                                <th className="p-4 border-b border-gray-100">Sản phẩm</th>
                                <th className="p-4 border-b border-gray-100">Tồn kho hiện tại</th>
                                <th className="p-4 border-b border-gray-100">Giá & Khuyến mãi</th>
                                <th className="p-4 border-b border-gray-100 text-center">Trạng thái</th>
                                <th className="p-4 border-b border-gray-100 text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan="5" className="p-12 text-center text-gray-500"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div><p className="mt-4 text-xs font-bold">Đang tải dữ liệu kho...</p></td></tr>
                            ) : filteredProducts.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-16 text-center text-gray-500 bg-gray-50/50">
                                        <FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                                        <p className="text-lg font-bold text-gray-800">Không có sản phẩm nào</p>
                                        <p className="text-sm">Hãy thử thay đổi bộ lọc hoặc thêm sản phẩm mới.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredProducts.map(p => (
                                    <tr key={p._id} className={`hover:bg-gray-50/80 transition-colors ${updatingId === p._id ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <td className="p-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-14 h-14 bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-100 relative group">
                                                    <img src={p.images?.[0] || 'https://placehold.co/100/e0e7ff/4f46e5'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="" />
                                                    {p.stock < 5 && p.stock > 0 && (
                                                        <div className="absolute inset-0 bg-amber-500/20 flex items-center justify-center">
                                                            <AlertTriangle className="w-5 h-5 text-amber-600 drop-shadow-sm" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900 leading-tight mb-1">{p.name}</p>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-black uppercase">{p.category?.name || 'Chưa phân loại'}</span>
                                                        <span className="text-[10px] text-gray-400 font-bold">DA: {p.soldCount || 0} sản phẩm</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex flex-col items-start gap-1">
                                                    <div className="flex items-center bg-gray-100 rounded-lg p-1 border border-gray-200">
                                                        <button 
                                                           onClick={() => updateProductField(p._id, 'stock', Math.max(0, p.stock - 1))}
                                                           className="w-8 h-8 rounded-md bg-white text-gray-500 hover:text-indigo-600 hover:shadow-sm transition flex items-center justify-center border border-transparent active:scale-90"
                                                        >
                                                           <Minus className="w-4 h-4" />
                                                        </button>
                                                        <span className="w-12 text-center font-black text-gray-800 text-sm">{p.stock}</span>
                                                        <button 
                                                           onClick={() => updateProductField(p._id, 'stock', p.stock + 1)}
                                                           className="w-8 h-8 rounded-md bg-white text-gray-500 hover:text-indigo-600 hover:shadow-sm transition flex items-center justify-center border border-transparent active:scale-90"
                                                        >
                                                           <Plus className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                    {p.stock === 0 && <span className="text-[10px] font-black text-red-500 uppercase tracking-wider ml-1">Hết hàng</span>}
                                                    {p.stock > 0 && p.stock < 5 && <span className="text-[10px] font-black text-amber-500 uppercase tracking-wider ml-1">Sắp hết hàng</span>}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="p-4">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-indigo-600">{p.price?.toLocaleString('vi-VN')}₫</span>
                                                    {p.discountPercentage > 0 && <span className="bg-red-500 text-white px-2 py-0.5 rounded text-[10px] font-black">-{p.discountPercentage}%</span>}
                                                </div>
                                                <div className="flex items-center gap-2 group relative">
                                                    <Tag className="w-3.5 h-3.5 text-gray-400" />
                                                    <input 
                                                       type="number"
                                                       min="0"
                                                       max="90"
                                                       defaultValue={p.discountPercentage}
                                                       onBlur={(e) => {
                                                           const val = Number(e.target.value);
                                                           if(val !== p.discountPercentage) updateProductField(p._id, 'discountPercentage', val);
                                                       }}
                                                       className="w-16 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-indigo-500 focus:ring-0 text-xs font-bold text-gray-600 transition p-0 px-1"
                                                       placeholder="0%"
                                                    />
                                                    <span className="text-[10px] text-gray-300 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">Sửa giá KM (%)</span>
                                                </div>
                                            </div>
                                        </td>
                                        
                                        <td className="p-4 text-center">
                                            {p.isLocked ? (
                                                <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-sm bg-rose-50 text-rose-600 border-rose-100">
                                                    BỊ KHÓA {p.lockedUntil ? ` ĐẾN ${new Date(p.lockedUntil).toLocaleDateString('vi-VN')}` : ''}
                                                </span>
                                            ) : (
                                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-sm ${p.status === 'approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : p.status === 'rejected' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                                    {p.status === 'approved' ? 'Đang bán' : p.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                                                </span>
                                            )}
                                        </td>

                                        <td className="p-4">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => navigate(`/seller-products/form?id=${p._id}`)} className="w-9 h-9 bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 rounded-xl transition flex items-center justify-center" title="Chỉnh sửa chi tiết">
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => deleteProduct(p._id)} className="w-9 h-9 bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-600 rounded-xl transition flex items-center justify-center" title="Gỡ sản phẩm">
                                                    <Trash2 className="w-4 h-4" />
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
      </div>
  )
}
export default SellerProducts;
