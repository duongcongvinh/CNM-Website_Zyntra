import React, { useState } from 'react';
import { Package, Shield, Mail, Phone, MapPin, Globe } from 'lucide-react';

function Footer() {
  const [modalContent, setModalContent] = useState({ title: '', text: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isZaloModalOpen, setIsZaloModalOpen] = useState(false);

  const policyInfo = {
    'Chính sách bảo mật': 'Chúng tôi cam kết bảo vệ thông tin cá nhân của bạn. Dữ liệu của bạn sẽ không bao giờ được chia sẻ với bên thứ ba mà không có sự đồng ý của bạn.',
    'Quy chế hoạt động': 'Sàn thương mại điện tử Zyntra hoạt động dựa trên sự minh bạch, công bằng giữa Người mua và Người bán.',
    'Chính sách vận chuyển': 'Giao hàng nhanh trong vòng 2-4 ngày trên toàn bộ lãnh thổ Việt Nam. Miễn phí vận chuyển cho đơn hàng trên 500k.',
    'Chính sách trả hàng và hoàn tiền': 'Hỗ trợ đổi trả trong vòng 7 ngày nếu sản phẩm có lỗi từ nhà sản xuất hoặc không đúng mô tả.'
  };

  const closeModal = () => setIsModalOpen(false);
  const closeZaloModal = () => setIsZaloModalOpen(false);

  const setModal = (title) => {
    setModalContent({
      title,
      text: policyInfo[title] || 'Nội dung đang cập nhật...'
    });
    setIsModalOpen(true);
  };

  return (
    <footer className="bg-slate-900 border-t-[6px] border-brand-500 pt-16 pb-10 text-[13.5px]">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 mb-12 border-b border-slate-800 pb-12">
          
          {/* Chăm sóc khách hàng */}
          <div>
            <h3 className="font-bold text-white uppercase mb-5 tracking-wider text-sm">Chăm sóc khách hàng</h3>
            <ul className="space-y-4 text-slate-400 font-medium">
              <li><button onClick={() => setModal('Trung tâm trợ giúp')} className="hover:text-brand-400 transition-colors">Trung tâm trợ giúp</button></li>
              {Object.keys(policyInfo).map(title => (
                <li key={title}>
                  <button onClick={() => setModal(title)} className="hover:text-brand-400 transition-colors truncate w-full text-left">{title}</button>
                </li>
              ))}
            </ul>
          </div>

          {/* Về chúng tôi */}
          <div>
            <h3 className="font-bold text-white uppercase mb-5 tracking-wider text-sm">Về Zyntra</h3>
            <ul className="space-y-4 text-slate-400 font-medium">
              <li className="flex items-start gap-3 hover:text-brand-300 transition-colors cursor-pointer">
                <MapPin className="w-5 h-5 shrink-0 mt-0.5 text-brand-500" />
                <span>Số 12 Nguyễn Văn Bảo, Q. Gò Vấp, TP. HCM</span>
              </li>
              <li className="flex items-center gap-3 hover:text-brand-300 transition-colors cursor-pointer">
                <Phone className="w-5 h-5 shrink-0 text-brand-500" />
                <span>0348 639 603</span>
              </li>
              <li className="flex items-center gap-3 hover:text-brand-300 transition-colors cursor-pointer">
                <Mail className="w-5 h-5 shrink-0 text-brand-500" />
                <span>duongcongvinh9603@gmail.com</span>
              </li>
            </ul>
          </div>

          {/* Thanh toán & Theo dõi */}
          <div>
            <h3 className="font-bold text-white uppercase mb-5 tracking-wider text-sm">Cộng Đồng</h3>
            <ul className="space-y-4 text-slate-400 font-medium">
              <li><a href="https://www.facebook.com/share/1AoZCwvanm/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-brand-400 transition-colors"><span className="font-bold bg-slate-800 text-brand-400 w-8 h-8 rounded-full flex items-center justify-center text-sm border border-slate-700">f</span> Facebook</a></li>
              <li><a href="https://www.instagram.com/cvinh_2624?igsh=NmdndDF4eDJsZzNu&utm_source=qr" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-brand-400 transition-colors"><span className="font-bold bg-slate-800 text-brand-400 w-8 h-8 rounded-full flex items-center justify-center text-sm border border-slate-700">ig</span> Instagram</a></li>
              <li><button onClick={() => setIsZaloModalOpen(true)} className="flex items-center gap-3 hover:text-brand-400 transition-colors"><span className="font-bold bg-slate-800 text-brand-400 w-8 h-8 rounded-full flex items-center justify-center text-sm border border-slate-700 uppercase">z</span> Zalo</button></li>
            </ul>
          </div>


        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500 font-medium">
           <p>© 2026 Zyntra - Kiến tạo phong cách. Tất cả các quyền được bảo lưu.</p>
           <div className="flex gap-4 items-center">
              <Globe className="w-4 h-4" />
              <span>Quốc gia & Khu vực: Việt Nam</span>
           </div>
        </div>
      </div>

      {/* Policy Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeModal}></div>
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden relative z-10 animate-fade-in-up">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 backdrop-blur">
              <h3 className="text-xl font-bold text-slate-800 truncate">{modalContent.title}</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-red-500 bg-white w-8 h-8 rounded-full shadow-sm flex items-center justify-center transition-colors">&times;</button>
            </div>
            <div className="p-8">
              <p className="text-slate-600 leading-relaxed text-[15px] whitespace-pre-wrap font-medium">{modalContent.text}</p>
            </div>
            <div className="px-6 py-5 bg-slate-50/80 flex justify-end">
              <button 
                onClick={closeModal}
                className="px-8 py-2.5 bg-gradient-to-r from-brand-600 to-purple-600 text-white rounded-full text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zalo Card Modal */}
      {isZaloModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={closeZaloModal}></div>
          <div className="relative z-10 animate-scale-in max-w-sm w-full">
            <button onClick={closeZaloModal} className="absolute -top-12 right-0 text-white/70 hover:text-white transition-colors flex items-center gap-2 font-bold uppercase tracking-widest text-xs">
              Đóng [Esc] &times;
            </button>
            <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] border border-white/20">
              <img 
                src="/assets/zalo_card.png" 
                alt="Zalo Business Card" 
                className="w-full h-auto block select-none"
              />
              <div className="p-6 bg-slate-50 flex flex-col items-center gap-3">
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Quét mã để kết bạn</p>
                  <a href="https://zalo.me/0348639603" target="_blank" rel="noopener noreferrer" className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-black text-center rounded-2xl transition-all shadow-md active:scale-95">
                      Mở Zalo Trực Tiếp
                  </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}

export default Footer;
