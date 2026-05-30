import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Save, X, ImageIcon, Loader2 } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function SellerProductForm() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const token = localStorage.getItem('token');
    const { showAlert } = useModal();
    
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    const [form, setForm] = useState({
        name: '',
        description: '',
        price: '',
        stock: '1',
        discountPercentage: '0',
        category: '',
        images: []
    });

    useEffect(() => {
        // Lấy danh sách category
        fetch('http://localhost:5000/api/categories')
            .then(res => res.json())
            .then(data => {
               setCategories(data);
               if(data.length > 0 && !form.category) {
                   setForm(prev => ({ ...prev, category: data[0]._id }));
               }
            })
            .catch(console.error);

        // Lấy thông tin SP nếu đang chỉnh sửa
        if (editId) {
            setLoading(true);
            fetch(`http://localhost:5000/api/products/${editId}`)
                .then(res => {
                    if(!res.ok) throw new Error('Không tìm thấy sản phẩm');
                    return res.json();
                })
                .then(data => {
                    setForm({
                        name: data.name || '',
                        description: data.description || '',
                        price: data.price ? String(data.price) : '',
                        stock: data.stock !== undefined ? String(data.stock) : '1',
                        discountPercentage: data.discountPercentage ? String(data.discountPercentage) : '0',
                        category: data.category?._id || data.category || '',
                        images: data.images || []
                    });
                    setLoading(false);
                })
                .catch(err => {
                    console.error(err);
                    showAlert(err.message, 'Lỗi', 'warning');
                    navigate('/seller-products');
                });
        }
    }, [editId, navigate, showAlert]);

    const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const payload = {
            name: form.name,
            description: form.description,
            price: Number(form.price),
            stock: Number(form.stock),
            discountPercentage: Number(form.discountPercentage),
            category: form.category,
            images: form.images
        };

        if (form.category === 'NEW') {
            if (!newCategoryName.trim()) {
                showAlert('Vui lòng nhập tên danh mục mới', 'Lỗi', 'warning');
                setLoading(false);
                return;
            }
            try {
                const catRes = await fetch('http://localhost:5000/api/categories', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: newCategoryName })
                });
                const catData = await catRes.json();
                if (!catRes.ok) throw new Error(catData.error || 'Lỗi tạo danh mục');
                payload.category = catData._id;
            } catch (err) {
                showAlert(err.message, 'Lỗi', 'warning');
                setLoading(false);
                return;
            }
        }

        const url = editId ? `http://localhost:5000/api/products/${editId}` : 'http://localhost:5000/api/products';
        const method = editId ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || 'Lỗi lưu sản phẩm');
            
            showAlert(editId ? 'Đã cập nhật sản phẩm!' : 'Tạo sản phẩm mới thành công! Khách hàng sẽ thấy khi Admin duyệt qua.', 'Thành công', 'success');
            navigate('/seller-products');
        } catch (err) {
            showAlert(err.message, 'Lỗi', 'warning');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-gray-50 min-h-screen py-10 font-sans">
            <div className="container mx-auto px-4 max-w-4xl">
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-2xl lg:text-3xl font-black text-gray-900">
                        {editId ? 'Chỉnh Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}
                    </h1>
                    <button onClick={() => navigate('/seller-products')} className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 font-bold transition flex items-center shadow-sm">
                        <X className="w-5 h-5 mr-2" /> Hủy bỏ
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-6 md:p-8 space-y-8">
                        {/* Basic Info */}
                        <div className="space-y-5">
                            <h2 className="text-lg font-bold text-gray-800 border-b border-gray-100 pb-2">Thông Tin Cơ Bản</h2>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Tên sản phẩm <span className="text-red-500">*</span></label>
                                <input required type="text" name="name" value={form.name} onChange={handleChange} placeholder="Ví dụ: Áo thun nam chất liệu Cotton..." className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Danh mục <span className="text-red-500">*</span></label>
                                    <select required name="category" value={form.category} onChange={handleChange} className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 transition bg-white mb-2">
                                        {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                        <option value="NEW" className="font-bold text-indigo-600">+ Thêm danh mục mới</option>
                                    </select>
                                    {form.category === 'NEW' && (
                                        <input 
                                            type="text" 
                                            value={newCategoryName} 
                                            onChange={(e) => setNewCategoryName(e.target.value)} 
                                            placeholder="Nhập tên danh mục mới..." 
                                            className="w-full border border-indigo-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 transition bg-indigo-50" 
                                            autoFocus
                                        />
                                    )}
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Hình ảnh sản phẩm <span className="text-red-500">*</span></label>
                                <div className="border-2 border-dashed border-gray-300 rounded-2xl p-6 text-center cursor-pointer hover:bg-indigo-50 hover:border-indigo-300 transition flex flex-col items-center justify-center relative overflow-hidden group min-h-[140px]">
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        multiple
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files);
                                            files.forEach(file => {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                    setForm(prev => ({ ...prev, images: [...prev.images, reader.result] }));
                                                };
                                                reader.readAsDataURL(file);
                                            });
                                        }}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    />
                                    <ImageIcon className="w-10 h-10 text-gray-400 mb-3 group-hover:text-indigo-500 transition" />
                                    <span className="text-gray-700 font-bold">Nhấn để tải ảnh hoặc kéo thả vào đây</span>
                                    <span className="text-gray-500 text-sm mt-1">Hỗ trợ JPG, PNG</span>
                                </div>
                                
                                {/* Preview images */}
                                {form.images.length > 0 && (
                                    <div className="flex gap-4 mt-6 overflow-x-auto pb-4 custom-scrollbar">
                                        {form.images.map((src, idx) => (
                                            <div key={idx} className="relative w-24 h-24 shrink-0 rounded-xl border border-gray-200 overflow-hidden shadow-sm group">
                                                <img src={src} className="w-full h-full object-cover" alt="preview" />
                                                <button 
                                                    type="button"
                                                    onClick={() => {
                                                        setForm(prev => {
                                                            const arr = [...prev.images];
                                                            arr.splice(idx, 1);
                                                            return {...prev, images: arr};
                                                        });
                                                    }}
                                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Mô tả sản phẩm <span className="text-red-500">*</span></label>
                                <textarea required rows="6" name="description" value={form.description} onChange={handleChange} placeholder="Mô tả chi tiết về tính năng, chất liệu, hướng dẫn sử dụng..." className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 transition"></textarea>
                            </div>
                        </div>

                        {/* Inventory & Pricing */}
                        <div className="space-y-5">
                            <h2 className="text-lg font-bold text-gray-800 border-b border-gray-100 pb-2">Bán Hàng & Phân Loại</h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Giá bán (VNĐ) <span className="text-red-500">*</span></label>
                                    <input required type="number" min="0" name="price" value={form.price} onChange={handleChange} placeholder="Vd: 150000" className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 transition" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Tồn kho <span className="text-red-500">*</span></label>
                                    <input required type="number" min="0" name="stock" value={form.stock} onChange={handleChange} className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 transition" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Khuyến mãi (%)</label>
                                    <input required type="number" min="0" max="100" name="discountPercentage" value={form.discountPercentage} onChange={handleChange} className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 transition focus:border-red-500 focus:ring-red-500" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-50 px-6 py-5 border-t border-gray-200 flex justify-end gap-4">
                        <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold transition shadow-lg flex items-center justify-center disabled:opacity-50">
                            {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />} 
                            {editId ? 'Lưu Thay Đổi' : 'Đăng Bán Phẩm'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default SellerProductForm;
