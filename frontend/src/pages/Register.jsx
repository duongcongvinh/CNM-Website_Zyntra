import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { RefreshCw, ShieldCheck, User, Mail, Lock } from 'lucide-react';

function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [sellerType, setSellerType] = useState('individual');
  
  const [captchaString, setCaptchaString] = useState('');
  const [userCaptchaInput, setUserCaptchaInput] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const navigate = useNavigate();

  const generateCaptcha = () => {
    const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaString(result);
    setUserCaptchaInput('');
  };

  useEffect(() => {
    generateCaptcha();
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    if (userCaptchaInput !== captchaString) {
      setMessage({ text: 'Mã xác nhận không chính xác!', type: 'error' });
      generateCaptcha();
      return;
    }

    if (password.length < 6) {
      setMessage({ text: 'Mật khẩu phải bao gồm ít nhất 6 ký tự!', type: 'error' });
      return;
    }

    try {
      const body = { name, email, password, role };
      if (role === 'seller') body.sellerType = sellerType;

      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      
      if (!res.ok) {
        let errorMsg = data.error || data.message || 'Đăng ký thất bại!';
        if (errorMsg.includes('duplicate key error') && errorMsg.includes('email')) {
          errorMsg = 'Email này đã được đăng ký! Vui lòng sử dụng email khác hoặc Đăng nhập.';
        } else if (errorMsg.includes('is required')) {
          errorMsg = 'Vui lòng điền đầy đủ tất cả các trường thông tin bắt buộc.';
        }
        throw new Error(errorMsg);
      }
      
      setMessage({
        text: '🎉 Đăng ký thành công! Đang chuyển hướng đến trang đăng nhập...',
        type: 'success'
      });
      
      setTimeout(() => navigate('/login'), 2000);
      
    } catch (err) {
      setMessage({ text: err.message, type: 'error' });
      generateCaptcha();
    }
  };

  return (
    <div className="bg-slate-50 flex items-center justify-center min-h-screen py-16 px-4">
      <div className="bg-white p-8 md:p-12 rounded-[2rem] shadow-xl shadow-slate-200/50 w-full max-w-md border border-slate-100 animate-fade-in">
        <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-50 rounded-2xl mb-4 shadow-sm border border-brand-100">
                <span className="text-3xl">✨</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-2">Tham Gia Zyntra</h2>
            <p className="text-slate-500 text-sm font-medium">Bắt đầu hành trình mua sắm đẳng cấp ngay hôm nay</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
          <div className="relative group">
            <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-2">
                <User className="w-4 h-4 text-brand-500" /> Họ tên <span className="text-rose-500">*</span>
            </label>
            <input 
               type="text" 
               placeholder="Nhập họ và tên"
               className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium" 
               required
               value={name}
               onChange={e => setName(e.target.value)}
            />
          </div>
          <div className="relative group">
            <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-500" /> Địa chỉ Email <span className="text-rose-500">*</span>
            </label>
            <input 
               type="email" 
               placeholder="zyntra@gmail.com"
               className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium" 
               required
               value={email}
               onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="relative group">
            <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-2">
                <Lock className="w-4 h-4 text-brand-500" /> Mật khẩu <span className="text-rose-500">*</span>
            </label>
            <input 
               type="password" 
               placeholder="Tối thiểu 6 ký tự"
               className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-medium" 
               required
               value={password}
               onChange={e => setPassword(e.target.value)}
            />
          </div>
          
          <div className="grid grid-cols-1 gap-5 pt-2">
            <div>
              <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide">Loại tài khoản</label>
              <select 
                 className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-slate-50 focus:bg-white text-slate-800 font-bold"
                 value={role}
                 onChange={e => setRole(e.target.value)}
              >
                <option value="customer">Người mua (Khách hàng)</option>
                <option value="seller">Người bán (Chủ shop)</option>
              </select>
            </div>
            
            {role === 'seller' && (
              <div className="animate-fade-in-up">
                <label className="block text-[13px] font-bold text-slate-700 mb-2 uppercase tracking-wide">Hình thức kinh doanh</label>
                <select 
                   className="w-full border border-slate-200 px-5 py-3.5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-emerald-50 focus:bg-white text-emerald-800 font-bold border-emerald-100"
                   value={sellerType}
                   onChange={e => setSellerType(e.target.value)}
                >
                  <option value="individual">Cá nhân (Thương mại C2C)</option>
                  <option value="business">Doanh nghiệp (Thương mại B2C)</option>
                </select>
              </div>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200 p-6 rounded-[1.5rem] mt-6 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                <ShieldCheck className="w-16 h-16 text-slate-900" />
             </div>
             <label className="block text-[13px] font-bold text-slate-700 mb-4 uppercase tracking-wide flex items-center justify-between">
                <span>Xác thực bảo mật</span>
                <span className="text-[10px] text-slate-400 normal-case lowercase font-medium">Bạn có phải là robot?</span>
             </label>
             <div className="flex items-center gap-4">
                <div className="flex-1 bg-white border border-slate-200 h-14 rounded-xl flex items-center justify-center relative shadow-inner overflow-hidden select-none">
                    <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:10px_10px] opacity-30"></div>
                    <span className="text-2xl font-black text-brand-600 tracking-[0.4em] italic drop-shadow-sm transform -rotate-3 scale-110">
                        {captchaString}
                    </span>
                </div>
                <button 
                   type="button" 
                   onClick={generateCaptcha}
                   className="w-14 h-14 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-500 hover:text-brand-600 hover:border-brand-300 transition-all shadow-sm hover:shadow-md active:scale-90"
                   title="Làm mới mã"
                >
                   <RefreshCw className="w-5 h-5" />
                </button>
             </div>
             <input 
                type="text" 
                placeholder="Nhập mã xác nhận bên trên"
                className="w-full mt-4 border border-slate-200 px-5 py-3 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all bg-white text-slate-800 font-bold placeholder:font-medium placeholder:text-slate-400 placeholder:text-xs" 
                required
                value={userCaptchaInput}
                onChange={e => setUserCaptchaInput(e.target.value)}
             />
          </div>
          
          <button type="submit" className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-black py-4 rounded-2xl mt-4 transition-all shadow-lg shadow-brand-500/25 active:scale-[0.98] uppercase tracking-wider">
             Tạo Tài Khoản Ngay
          </button>
        </form>

        <p className="mt-8 text-center text-slate-500 text-sm font-medium">
           Đã có tài khoản? <Link to="/login" className="text-brand-600 font-bold hover:text-brand-700 underline underline-offset-4 decoration-2">Đăng nhập</Link>
        </p>

        {message.text && (
           <div className={`p-4 text-center mt-8 rounded-2xl text-[13px] font-bold border flex items-center justify-center gap-2 animate-shake ${message.type === 'error' ? 'bg-rose-50 text-rose-600 border-rose-100 shadow-sm shadow-rose-100/50' : 'bg-emerald-50 text-emerald-700 border-emerald-100 shadow-sm shadow-emerald-100/50'}`}>
              {message.type === 'error' ? '⚠️' : '✅'} {message.text}
           </div>
        )}
      </div>
    </div>
  );
}

export default Register;
