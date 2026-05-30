import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Cast, StopCircle, PlusCircle, BarChart2, X } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function SellerLivestreams() {
  const { showAlert, showConfirm } = useModal();
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsModal, setStatsModal] = useState({ isOpen: false, stream: null });
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (!token || user?.role !== 'seller') {
        navigate('/login');
        return;
    }

    const fetchStreams = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/livestreams`);
            if (!res.ok) throw new Error('Failed');
            const data = await res.json();
            // Lọc stream của người bán này
            const myStreams = data.filter(s => s.seller?._id === user.id || s.seller === user.id);
            setStreams(myStreams);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    fetchStreams();
  }, [token, navigate, user]);

  const stopStream = async (id) => {
    const confirmed = await showConfirm('Chấm dứt Livestream?');
    if (!confirmed) return;
    try {
        const res = await fetch(`http://localhost:5000/api/livestreams/${id}/end`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if(!res.ok) throw new Error('Thất bại');
        setStreams(prev => prev.map(s => s._id === id ? { ...s, isActive: false } : s));
    } catch(err) {
        showAlert(err.message, 'Lỗi', 'warning');
    }
  };

  return (
      <div className="bg-gray-50 min-h-screen pb-12">
         
         <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
                <h1 className="text-2xl md:text-3xl font-black text-gray-900 flex items-center">
                    <Video className="w-8 h-8 mr-3 text-red-500" /> Quản lý Livestream
                </h1>
                <button 
                  className="bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-xl font-bold flex items-center shadow-lg shadow-red-200 transition" 
                  onClick={() => {
                    const hasActive = streams.some(s => s.isActive);
                    if (hasActive) {
                        showAlert('Bạn đã có một phiên livestream đang diễn ra. Vui lòng kết thúc phiên cũ trước khi tạo mới.', 'Thông báo', 'warning');
                    } else {
                        navigate('/seller-livestreams/form');
                    }
                  }}
                >
                    <PlusCircle className="w-5 h-5 mr-2" /> Tạo phòng Live
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-10 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div></div>
                ) : streams.length === 0 ? (
                    <div className="col-span-full text-center text-gray-500 py-10 bg-white rounded-2xl border border-gray-100 shadow-sm">Bạn chưa có phòng Livestream nào.</div>
                ) : (
                    streams.map(stream => (
                        <div key={stream._id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden relative">
                            <div className="h-40 bg-gray-900 flex items-center justify-center text-gray-700 relative">
                               <Video className="w-12 h-12 text-gray-700 opacity-50" />
                               {stream.isActive && <div className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded shadow-sm flex items-center animate-pulse"><Cast className="w-3 h-3 mr-1" /> LIive</div>}
                            </div>
                            <div className="p-5">
                                <h3 className="font-bold text-gray-900 text-lg mb-1">{stream.title}</h3>
                                <p className="text-xs text-gray-500 mb-4">{new Date(stream.startTime).toLocaleString('vi-VN')}</p>
                                
                                <div className="flex gap-2">
                                    <button onClick={() => navigate(`/livestream?id=${stream._id}`)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-sm transition">Truy cập</button>
                                    {stream.isActive ? (
                                        <button onClick={() => stopStream(stream._id)} className="bg-red-50 hover:bg-red-100 text-red-600 font-bold py-2 px-4 rounded-lg text-sm transition"><StopCircle className="w-4 h-4" /></button>
                                    ) : (
                                        <button onClick={() => setStatsModal({ isOpen: true, stream })} className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold py-2 px-4 rounded-lg text-sm transition" title="Xem thống kê"><BarChart2 className="w-4 h-4" /></button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {statsModal.isOpen && statsModal.stream && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setStatsModal({isOpen: false, stream: null})}></div>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 animate-fade-in-up">
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="font-black text-xl flex items-center text-gray-900"><BarChart2 className="w-6 h-6 mr-2 text-indigo-600" /> Thống Kê Livestream</h2>
                            <button onClick={() => setStatsModal({isOpen: false, stream: null})} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">Chủ đề:</p>
                                <p className="font-bold text-gray-800">{statsModal.stream.title}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                    <p className="text-xs text-gray-500 mb-1">Thời lượng</p>
                                    <p className="font-bold text-lg text-indigo-600">
                                        {statsModal.stream.endTime ? 
                                            Math.max(1, Math.round((new Date(statsModal.stream.endTime) - new Date(statsModal.stream.startTime)) / 60000))
                                        : 0} phút
                                    </p>
                                </div>
                                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                    <p className="text-xs text-gray-500 mb-1">Sản phẩm</p>
                                    <p className="font-bold text-lg text-indigo-600">{statsModal.stream.products?.length || 0} SP</p>
                                </div>
                                <div className="bg-indigo-600 p-4 rounded-xl shadow-lg shadow-indigo-100 col-span-2 text-center">
                                    <p className="text-xs text-indigo-100 mb-1">Tổng lượt xem</p>
                                    <p className="font-black text-2xl text-white">{statsModal.stream.views || 0}</p>
                                </div>
                            </div>
                            <div className="text-sm">
                                <p className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">Bắt đầu:</span> <span className="font-semibold text-gray-800">{new Date(statsModal.stream.startTime).toLocaleString('vi-VN')}</span></p>
                                <p className="flex justify-between py-2"><span className="text-gray-500">Kết thúc:</span> <span className="font-semibold text-gray-800">{statsModal.stream.endTime ? new Date(statsModal.stream.endTime).toLocaleString('vi-VN') : 'N/A'}</span></p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
         </main>
      </div>
  )
}
export default SellerLivestreams;
