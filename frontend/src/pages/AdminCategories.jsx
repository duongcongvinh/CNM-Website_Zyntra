import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, Plus, Trash2, Loader2 } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCat, setNewCat] = useState('');
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  const { showConfirm, showAlert } = useModal();

  useEffect(() => {
    if (!token || user?.role !== 'admin') {
        navigate('/login');
        return;
    }
    fetchCats();
  }, [token, navigate, user]);

  const fetchCats = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/categories');
          const data = await res.json();
          setCategories(data);
      } catch (err) {
          console.error(err);
      } finally {
          setLoading(false);
      }
  };

  const cAdd = async (e) => {
      e.preventDefault();
      if(!newCat.trim()) return;
      try {
          const res = await fetch('http://localhost:5000/api/categories', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: newCat })
          });
          if(res.ok) {
              setNewCat('');
              fetchCats();
          }
      } catch(err) {
          console.error(err);
      }
  };

  const cDelete = async (id) => {
      const isConfirmed = await showConfirm('Cảnh báo: có thể gây lỗi hiển thị cho các sản phẩm đang dùng danh mục này.', 'Bạn chắc chắn muốn xóa?');
      if(!isConfirmed) return;

      try {
          const res = await fetch(`http://localhost:5000/api/categories/${id}`, {
              method: 'DELETE'
          });
          if(res.ok) {
              setCategories(prev => prev.filter(c => c._id !== id));
              showAlert('Đã xóa danh mục thành công', 'Thành công', 'success');
          }
      } catch(err) {
          showAlert(err.message, 'Lỗi', 'warning');
      }
  };

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12 max-w-4xl">
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-8 flex items-center">
                <Layers className="w-8 h-8 mr-3 text-indigo-600" /> Quản Lý Danh Mục
            </h1>

            <form onSubmit={cAdd} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex gap-4 mb-8">
                <input 
                   type="text" 
                   value={newCat} 
                   onChange={e => setNewCat(e.target.value)} 
                   placeholder="Nhập tên danh mục mới... (vd: Mẹ & Bé)" 
                   className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl flex items-center transition shadow-md shadow-indigo-200">
                    <Plus className="w-5 h-5 mr-1" /> Thêm Danh Mục
                </button>
            </form>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-indigo-600"><Loader2 className="animate-spin w-8 h-8 mx-auto" /></div>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {categories.map(c => (
                            <li key={c._id} className="p-4 hover:bg-gray-50 flex items-center justify-between transition">
                                <span className="font-bold text-gray-800">{c.name}</span>
                                <button onClick={() => cDelete(c._id)} className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-600 hover:text-white transition">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </li>
                        ))}
                        {categories.length === 0 && <li className="p-8 text-center text-gray-500">Chưa có danh mục nào.</li>}
                    </ul>
                )}
            </div>
         </main>
      </div>
  )
}
export default AdminCategories;
