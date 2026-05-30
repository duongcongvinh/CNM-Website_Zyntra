import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { MapPin, DollarSign, CreditCard, Loader2, Check, ArrowLeft, QrCode } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function Checkout() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentOption, setPaymentOption] = useState('COD');
  const [selectedBankCode, setSelectedBankCode] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalVal, setTotalVal] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [qrDataFromBackend, setQrDataFromBackend] = useState(null);
  const [orderCodeForPolling, setOrderCodeForPolling] = useState(null);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes default

  const navigate = useNavigate();
  const location = useLocation();
  const { showAlert } = useModal();
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
        showAlert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!', 'Thông báo', 'warning');
        navigate('/login');
        return;
    }
    const user = JSON.parse(localStorage.getItem('user'));
    if (user) setFullName(user.name || '');

    const loadSummary = async () => {
        // Check if items were passed from Cart page (Partial Checkout)
        let formatted = [];
        if (location.state && location.state.selectedItems) {
           formatted = location.state.selectedItems;
        } else {
           const stored = JSON.parse(localStorage.getItem('cart')) || [];
           formatted = stored.map(item => 
               typeof item === 'string' ? { product: item, quantity: 1 } : item
           );
        }

        if (formatted.length === 0) {
            setCartItems([]);
            return;
        }

        const uniqueIds = [...new Set(formatted.map(i => i.product))];
        try {
            const prodData = await Promise.all(
                uniqueIds.map(id => fetch(`http://localhost:5000/api/products/${id}`).then(res => res.json()))
            );
            const validPros = prodData.filter(p => !p.error && p._id);
            const validIds = validPros.map(p => String(p._id));
            
            // Filter cart items based on verified products
            const cleanedCart = formatted.filter(item => validIds.includes(String(item.product)));
            
            if (cleanedCart.length < formatted.length) {
                showAlert('Một số sản phẩm không hợp lệ đã được loại bỏ khỏi đơn hàng.', 'Thông báo', 'info');
                localStorage.setItem('cart', JSON.stringify(cleanedCart));
            }
            
            setCartItems(cleanedCart);
            setProducts(validPros);

            let t = 0;
            cleanedCart.forEach(item => {
                const p = validPros.find(prod => String(prod._id) === String(item.product));
                if (p) t += p.price * item.quantity;
            });
            setTotalVal(t);
        } catch (err) {
            console.error(err);
            setCartItems(formatted);
        }
    };

    loadSummary();
  }, [navigate, token, showAlert, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) {
        showAlert('Giỏ hàng trống', 'Thông báo', 'warning');
        return;
    }

    if (paymentOption === 'VNPAY' && !selectedBankCode) {
        showAlert('Vui lòng chọn ngân hàng thanh toán quét mã!', 'Thông báo', 'warning');
        return;
    }

    const itemsPayload = [];
    const groupedMap = {};
    cartItems.forEach(item => {
        if (!groupedMap[item.product]) groupedMap[item.product] = 0;
        groupedMap[item.product] += item.quantity;
    });
    for (const [productId, quantity] of Object.entries(groupedMap)) {
        itemsPayload.push({ productId, quantity });
    }

    let finalShippingAddress = `Khách hàng: ${fullName} - SĐT: ${phone} - Địa chỉ: ${address}`;
    if (note) finalShippingAddress += ` (Ghi chú: ${note})`;

    const orderPayload = {
        items: itemsPayload,
        shippingAddress: finalShippingAddress,
        paymentMethod: paymentOption
    };

    if (paymentOption === 'PAYOS' && qrDataFromBackend && timeLeft > 0) {
        showAlert(`Mã QR hiện tại vẫn còn hiệu lực trong ${formatTime(timeLeft)}. Vui lòng quét mã để thanh toán hoặc đợi hết hạn để lấy mã mới.`, 'Thông báo', 'info');
        return;
    }

    setProcessing(true);

    if (paymentOption === 'PAYOS') {
        setMessage({ text: 'Đang khởi tạo giao dịch thanh toán an toàn...', type: 'info' });
        
        try {
            const res = await fetch('http://localhost:5000/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(orderPayload)
            });
            
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.message || 'Lỗi hệ thống');
            }
            
            const data = await res.json();
            // Nếu có mã QR từ backend, ưu tiên hiển thị mã QR thật của PayOS
            if (data.qrData) {
                // Success - Hide items from the cart that were just purchased
                const fullCart = JSON.parse(localStorage.getItem('cart')) || [];
                const purchasedIds = cartItems.map(item => String(item.product));
                const remainingCart = fullCart.filter(item => {
                    const id = typeof item === 'string' ? item : String(item.product);
                    return !purchasedIds.includes(id);
                });
                localStorage.setItem('cart', JSON.stringify(remainingCart));

                setQrDataFromBackend(data.qrData);
                setOrderCodeForPolling(data.order.orderCode);
                setTimeLeft(600); // Reset timer to 10 mins
                setMessage({ text: '✅ Đã lấy mã QR PayOS chính thức. Đang chờ bạn quét mã...', type: 'info' });
                setProcessing(false);
                return;
            }

            if (data.checkoutUrl) {
                setMessage({ text: '🔄 Đang chuyển bạn đến Cổng thanh toán PayOS...', type: 'info' });
                // Clear items from the cart that were just purchased
                const fullCart = JSON.parse(localStorage.getItem('cart')) || [];
                const purchasedIds = cartItems.map(item => String(item.product));
                const remainingCart = fullCart.filter(item => {
                    const id = typeof item === 'string' ? item : String(item.product);
                    return !purchasedIds.includes(id);
                });
                localStorage.setItem('cart', JSON.stringify(remainingCart));
                window.location.href = data.checkoutUrl; // Chuyển hướng đến PayOS
            } else {
                setMessage({ text: 'Lỗi: Không nhận được liên kết thanh toán từ hệ thống.', type: 'error' });
                setProcessing(false);
            }
        } catch (err) {
            showAlert(err.message, 'Đặt hàng thất bại', 'error');
            setProcessing(false);
        }
    } else {
        try {
            const res = await fetch('http://localhost:5000/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(orderPayload)
            });
            
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.message || 'Lỗi hệ thống');
            }
            
            // Clear items from the cart that were just purchased
            const fullCart = JSON.parse(localStorage.getItem('cart')) || [];
            const purchasedIds = cartItems.map(item => String(item.product));
            const remainingCart = fullCart.filter(item => {
                const id = typeof item === 'string' ? item : String(item.product);
                return !purchasedIds.includes(id);
            });
            localStorage.setItem('cart', JSON.stringify(remainingCart));
            
            setMessage({ text: '✅ Đặt hàng thành công! Đang chuyển hướng...', type: 'success' });
            setTimeout(() => navigate('/orders'), 1500);
        } catch (err) {
            showAlert(err.message, 'Đặt hàng thất bại', 'error');
            setProcessing(false);
        }
    }
  };

  // Polling logic for PayOS automatic success
  useEffect(() => {
    let interval;
    if (orderCodeForPolling && qrDataFromBackend) {
      console.log("Starting polling for order:", orderCodeForPolling);
      interval = setInterval(async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/orders/${orderCodeForPolling}/payment-status`);
          const data = await res.json();
          if (data.paid) {
            console.log("Payment detected!");
            clearInterval(interval);
            setOrderCodeForPolling(null);
            setMessage({ text: '🎉 Thanh toán thành công! Đang hoàn tất đơn hàng...', type: 'info' });
            setTimeout(() => {
              showAlert('Đơn hàng của bạn đã được thanh toán và ghi nhận thành công!', 'Thành công', 'success');
              navigate('/orders');
            }, 1000);
          }
        } catch (error) {
          console.error("Polling error:", error);
        }
      }, 3000); // Poll every 3 seconds
    }
    return () => clearInterval(interval);
  }, [orderCodeForPolling, qrDataFromBackend, navigate, showAlert]);

  // Countdown timer for QR expiration
  useEffect(() => {
    let timer;
    if (qrDataFromBackend && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setQrDataFromBackend(null);
      setOrderCodeForPolling(null);
      setMessage({ text: '❌ Mã QR đã hết hạn thanh toán (10 phút). Vui lòng thực hiện đặt hàng lại.', type: 'error' });
    }
    return () => clearInterval(timer);
  }, [qrDataFromBackend, timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
    const isPhoneValid = /^0[0-9]{9}$/.test(phone);
    const isFormComplete = fullName.trim() !== '' && isPhoneValid && address.trim() !== '';

    const handlePhoneChange = (e) => {
        const value = e.target.value.replace(/\D/g, '').slice(0, 10);
        setPhone(value);
    };

    return (
        <div className="bg-slate-50 text-slate-800 font-sans min-h-screen flex flex-col pt-4">
            <main className="container mx-auto px-4 lg:px-8 py-8 md:py-12 flex-1 relative animate-fade-in">
                <div className="flex flex-col lg:flex-row gap-8 max-w-7xl mx-auto">
                    {/* Form */}
                    <div className="lg:w-7/12 xl:w-2/3">
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 lg:p-10 mb-8">
                            <h2 className="text-2xl lg:text-3xl font-black text-slate-900 mb-2 flex items-center gap-3">
                                <div className="w-10 h-10 bg-brand-50 rounded-full flex items-center justify-center border border-brand-100">
                                    <MapPin className="w-5 h-5 text-brand-600" />
                                </div>
                                Thông tin Nhận Hàng
                            </h2>
                            <p className="text-slate-500 mb-8 border-b border-slate-100 pb-5 text-[15px] ml-[52px]">Hãy điền đầy đủ và chính xác thông tin để chúng tôi giao hàng đến tận tay bạn.</p>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide">Họ và tên người nhận <span className="text-rose-500">*</span></label>
                                        <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nhập họ tên đầy đủ" className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium placeholder:font-normal placeholder:text-slate-400" />
                                    </div>
                                    <div>
                                        <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide">Số điện thoại liên hệ <span className="text-rose-500">*</span></label>
                                        <input 
                                            type="tel" 
                                            required 
                                            value={phone} 
                                            onChange={handlePhoneChange} 
                                            placeholder="Ví dụ: 0912345678" 
                                            className={`w-full border px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium placeholder:font-normal placeholder:text-slate-400 ${phone && !isPhoneValid ? 'border-amber-400' : 'border-slate-200'}`} 
                                        />
                                        {phone && !isPhoneValid && (
                                            <p className="text-[11px] text-amber-600 mt-1 font-bold animate-pulse">
                                                {phone[0] !== '0' ? 'SĐT phải bắt đầu bằng số 0' : `SĐT phải có đúng 10 chữ số (Hiện tại: ${phone.length})`}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide">Địa chỉ chi tiết <span className="text-rose-500">*</span></label>
                                    <textarea required rows="3" value={address} onChange={e => setAddress(e.target.value)} placeholder="Số nhà, Tên đường, Phường/Xã, Quận/Huyện, Tỉnh/Thành phố..." className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium resize-none placeholder:font-normal placeholder:text-slate-400"></textarea>
                                </div>

                                <div>
                                    <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide">Ghi chú (Tùy chọn)</label>
                                    <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="Chỉ giao hàng vào giờ hành chính..." className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium placeholder:font-normal placeholder:text-slate-400" />
                                </div>

                                <div className="pt-6 border-t border-slate-100 relative">
                                    <div className="flex items-center justify-between mb-4">
                                        <label className="block text-lg font-black text-slate-800 flex items-center gap-2">
                                            <DollarSign className="w-6 h-6 text-brand-600" /> Phương thức thanh toán <span className="text-rose-500 text-sm">*</span>
                                        </label>
                                        {!isFormComplete && (
                                            <span className="text-[11px] font-bold text-rose-500 bg-rose-50 px-3 py-1 rounded-full border border-rose-100 animate-pulse">
                                                Cần hoàn tất thông tin nhận hàng
                                            </span>
                                        )}
                                    </div>

                                    <div className={`space-y-4 transition-all duration-500 ${!isFormComplete ? 'opacity-40 grayscale pointer-events-none' : 'opacity-100'}`}>
                                        <div className="absolute inset-0 z-10" hidden={isFormComplete}></div>
                                <label className={`flex items-center p-5 border-2 rounded-2xl cursor-pointer transition-all ${paymentOption === 'COD' ? 'border-brand-500 bg-brand-50/50 shadow-sm shadow-brand-100' : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300'}`}>
                                    <input type="radio" name="paymentOption" value="COD" checked={paymentOption === 'COD'} onChange={() => setPaymentOption('COD')} className="w-5 h-5 text-brand-600 focus:ring-brand-500 border-slate-300 rounded-full" />
                                    <div className="ml-4">
                                        <span className={`block text-base font-bold ${paymentOption==='COD'?'text-brand-800':'text-slate-800'}`}>Thanh toán khi nhận hàng (COD)</span>
                                        <span className="block text-[13px] text-slate-500 mt-0.5 font-medium">Thanh toán bằng tiền mặt khi giao hàng tận nơi</span>
                                    </div>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ml-auto transition-colors ${paymentOption==='COD'?'bg-brand-100/50 text-brand-600':'bg-slate-100 text-slate-400'}`}>
                                        <DollarSign className="w-5 h-5" />
                                    </div>
                                </label>
                                
                                <label className={`flex items-center p-5 border-2 rounded-2xl cursor-pointer transition-all ${paymentOption === 'PAYOS' ? 'border-brand-500 bg-brand-50/50 shadow-sm shadow-brand-100' : 'border-slate-200 hover:bg-slate-50 hover:border-slate-300'}`}>
                                    <input type="radio" name="paymentOption" value="PAYOS" checked={paymentOption === 'PAYOS'} onChange={() => setPaymentOption('PAYOS')} className="w-5 h-5 text-brand-600 focus:ring-brand-500 border-slate-300 rounded-full" />
                                    <div className="ml-4">
                                        <span className={`block text-base font-bold ${paymentOption==='PAYOS'?'text-brand-800':'text-slate-800'}`}>Thanh toán Trực tuyến (Cổng PayOS)</span>
                                        <span className="block text-[13px] text-slate-500 mt-0.5 font-medium">Hỗ trợ QR Code ngân hàng, Chuyển khoản VietQR siêu tốc</span>
                                    </div>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ml-auto transition-colors ${paymentOption==='PAYOS'?'bg-brand-100/50 text-brand-600':'bg-slate-100 text-slate-400'}`}>
                                        <CreditCard className="w-5 h-5" />
                                    </div>
                                </label>

                                {paymentOption === 'PAYOS' && (
                                    <div className="bg-gradient-to-br from-brand-50 to-indigo-50 border border-brand-100 rounded-2xl p-6 mt-3 transition-all animate-fade-in-up">
                                        <div className="flex flex-col md:flex-row items-center gap-6">
                                            <div className="w-44 h-44 bg-white p-3 rounded-2xl shadow-md border-2 border-brand-100 flex items-center justify-center relative group overflow-hidden">
                                                {qrDataFromBackend ? (
                                                    <img 
                                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrDataFromBackend)}`} 
                                                        alt="Official PayOS QR" 
                                                        className="w-full h-full object-contain"
                                                    />
                                                ) : (
                                                    <div className="text-center p-2">
                                                        <QrCode className="w-12 h-12 text-brand-200 mx-auto mb-2" />
                                                        <p className="text-[10px] text-gray-400 leading-tight">Nhấn "Thanh toán" để hiện mã QR</p>
                                                    </div>
                                                )}
                                                {qrDataFromBackend && timeLeft > 0 && (
                                                    <div className="absolute top-0 right-0 bg-brand-600 text-white text-[8px] px-1.5 py-0.5 rounded-bl-lg font-bold animate-pulse">
                                                        Hết hạn: {formatTime(timeLeft)}
                                                    </div>
                                                )}
                                                <div className="absolute inset-0 bg-brand-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                    <Check className="text-brand-600 w-10 h-10" />
                                                </div>
                                            </div>
                                            
                                            <div className="flex-1 space-y-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm">
                                                        <img src="https://payos.vn/wp-content/themes/payos-theme/assets/images/payos-logo.png" className="h-5 object-contain" alt="PayOS" />
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-slate-800 text-base">Thanh toán qua PayOS</p>
                                                        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Tự động & Bảo mật 100%</p>
                                                    </div>
                                                </div>
                                                
                                                <div className="bg-white/60 backdrop-blur-sm p-4 rounded-xl border border-white/50 space-y-2">
                                                    <p className="text-[13px] text-slate-600 flex items-center gap-2 font-medium">
                                                        <Check className="w-4 h-4 text-emerald-500" /> Quét mã VietQR để thanh toán nhanh
                                                    </p>
                                                    <p className="text-[13px] text-slate-600 flex items-center gap-2 font-medium">
                                                        <Check className="w-4 h-4 text-emerald-500" /> Hoặc nhấn nút dưới để chọn VietQR/ATM
                                                    </p>
                                                </div>
                                                
                                                <p className="text-[11px] text-brand-600 font-bold italic animate-pulse">* Hệ thống sẽ tự xác nhận sau khi bạn quét thành công</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {message.text && (
                            <div className={`mt-6 text-center font-bold px-5 py-4 rounded-2xl border flex items-center justify-center gap-2 animate-fade-in ${message.type === 'error' ? 'text-rose-600 bg-rose-50 border-rose-200' : message.type === 'info' ? 'text-blue-600 bg-blue-50 border-blue-200' : 'text-emerald-600 bg-emerald-50 border-emerald-200'}`}>
                                {message.text}
                            </div>
                        )}

                        <div className="pt-4">
                            <button 
                                 type="submit" 
                                 disabled={processing || cartItems.length === 0} 
                                 className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-black text-lg py-4 px-6 rounded-2xl transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed group transform hover:-translate-y-0.5 active:translate-y-0"
                            >
                                {processing ? <Loader2 className="w-6 h-6 animate-spin mr-3" /> : <Check className="mr-3 w-6 h-6 group-hover:scale-110 transition-transform" />} 
                                {paymentOption === 'PAYOS' ? 'Thanh toán ngay qua PayOS' : 'Xác nhận Đặt Hàng'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Right Summary */}
            <div className="lg:w-5/12 xl:w-1/3">
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 lg:p-8 sticky top-28 mb-8">
                    <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2 mb-6 tracking-tight">
                        Tổng Quan Đơn Hàng
                    </h3>
                    
                    <div className="space-y-4 max-h-[350px] overflow-y-auto mb-6 pr-2 custom-scrollbar">
                        {cartItems.length === 0 ? (
                           <div className="text-slate-400 text-center py-8 font-medium italic">Giỏ hàng rỗng!</div>
                        ) : (
                           cartItems.map(item => {
                               const prod = products.find(p => p._id === item.product);
                               if(!prod) return null;
                               return (
                                  <div key={item.product} className="flex gap-4 items-center bg-slate-50 p-3 rounded-2xl border border-slate-100 group hover:border-brand-200 transition-colors">
                                      <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-white shrink-0 bg-white shadow-sm">
                                          <img src={prod.images?.[0] || 'https://placehold.co/100/e0e7ff/4f46e5'} className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500" alt="" />
                                          <span className="absolute top-1 right-1 bg-slate-900 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold shadow-sm">{item.quantity}</span>
                                      </div>
                                      <div className="flex-1 pr-2">
                                          <h4 className="text-[14px] font-bold text-slate-800 line-clamp-2 leading-snug hover:text-brand-600 transition-colors cursor-pointer">{prod.name}</h4>
                                          <p className="text-brand-600 font-bold text-[15px] mt-1">{(prod.price * item.quantity).toLocaleString('vi-VN')}₫</p>
                                      </div>
                                  </div>
                               );
                           })
                        )}
                    </div>
                    
                    <div className="bg-slate-50 -mx-6 lg:-mx-8 px-6 lg:px-8 py-6 mt-4 border-t border-slate-100">
                         <div className="space-y-3 mb-4 border-b border-slate-200 pb-4">
                             <div className="flex justify-between text-slate-600 text-sm font-medium">
                                <span>Tạm tính</span>
                                <span className="font-bold text-slate-800">{totalVal.toLocaleString('vi-VN')}₫</span>
                             </div>
                             <div className="flex justify-between text-slate-600 text-sm font-medium">
                                <span>Phí giao hàng</span>
                                <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">Miễn phí</span>
                             </div>
                         </div>
                         <div className="flex justify-between items-end">
                            <span className="text-slate-800 font-bold uppercase tracking-wide text-sm">Tổng Thanh Toán</span>
                            <div className="text-right">
                                <div className="flex items-baseline gap-0.5 justify-end">
                                    <span className="text-2xl lg:text-3xl font-black text-brand-600 leading-none">{totalVal.toLocaleString('vi-VN')}</span>
                                    <span className="text-brand-600 font-bold text-sm">₫</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </main>
    </div>
  );
}

export default Checkout;
