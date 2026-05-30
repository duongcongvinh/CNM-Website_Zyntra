import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, LogOut, LayoutDashboard, Store, Package, Search, Bell, HelpCircle, Globe, ChevronDown, User, Video, ShoppingBag, Phone, Mail } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function Navbar() {
   const { showAlert } = useModal();
   const navigate = useNavigate();
   const [searchQuery, setSearchQuery] = useState('');

   let user = null;
   try {
      const stored = localStorage.getItem('user');
      user = stored ? JSON.parse(stored) : null;
   } catch (e) { }

   let cart = [];
   try {
      cart = JSON.parse(localStorage.getItem('cart') || '[]');
   } catch (e) { cart = []; }
   const cartItemCount = cart.length;

   const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
   };

   const handleSearch = (e) => {
      e.preventDefault();
      if (searchQuery.trim()) {
         navigate(`/products?keyword=${encodeURIComponent(searchQuery)}`);
      } else {
         navigate(`/products`);
      }
   };

   if (user && user.role === 'admin') {
      return (
         <header className="bg-gradient-to-r from-slate-800 to-slate-900 text-white shadow-md sticky top-0 z-50">
            <div className="container mx-auto px-4 lg:px-8 h-16 flex justify-between items-center">
               <Link to="/admin-dashboard" className="flex items-center gap-3 font-bold text-xl hover:text-brand-300 transition">
                  <LayoutDashboard className="w-6 h-6 text-brand-400" />
                  <span>Hệ Thống Quản Trị</span>
               </Link>
               <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center border border-white/20 shadow-inner">
                        <User className="w-4 h-4 text-white" />
                     </div>
                     <span className="font-semibold text-[15px]">{user.name}</span>
                  </div>
                  <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-white hover:bg-red-500/20 px-3 py-1.5 rounded-lg transition font-medium">
                     <LogOut className="w-4 h-4" /> Đăng xuất
                  </button>
               </div>
            </div>
         </header>
      );
   }

   return (
      <header className="bg-gradient-to-r from-brand-700 via-purple-600 to-brand-900 text-white shadow-md sticky top-0 z-50">
         {/* Top Navbar Tier: Links & Config */}
         <div className="container mx-auto px-4 lg:px-8 flex justify-between items-center h-9 text-[13px] font-medium opacity-90 border-b border-white/10 relative z-50">
            <div className="flex items-center space-x-2 sm:space-x-4">
               {user?.role === 'seller' && (
                  <div className="flex items-center">
                     <Link to="/seller-dashboard" className="hover:text-brand-200 transition hidden sm:block border-r border-white/20 pr-4 font-bold text-yellow-300">Quản Lý Shop</Link>
                     <Link to="/seller-livestreams/form" className="hover:text-brand-200 transition hidden sm:flex items-center border-r border-white/20 px-4 font-bold text-brand-100"><Video className="w-4 h-4 mr-1.5" /> Live</Link>
                  </div>
               )}
               <Link to="/livestream" className="hover:text-brand-200 transition hidden sm:flex items-center border-r border-white/20 pr-4 text-xs tracking-wide"><Video className="w-3.5 h-3.5 mr-1" /> Livestream</Link>
               <div className="flex items-center space-x-3 text-xs tracking-wide">
                  <span className="hidden lg:flex items-center border-r border-white/20 pr-3 hover:text-white transition cursor-default group">
                     <Phone className="w-3.5 h-3.5 mr-1.5 opacity-80 group-hover:opacity-100" />
                     0348 639 603
                  </span>
                  <span className="hidden xl:flex items-center border-r border-white/20 pr-3 hover:text-white transition cursor-default group">
                     <Mail className="w-3.5 h-3.5 mr-1.5 opacity-80 group-hover:opacity-100" />
                     duongcongvinh9603@gmail.com
                  </span>
                  <a href="https://www.facebook.com/share/1AoZCwvanm/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="hover:text-white transition font-bold">FB</a>
                  <a href="https://www.instagram.com/cvinh_2624?igsh=NmdndDF4eDJsZzNu&utm_source=qr" target="_blank" rel="noopener noreferrer" className="hover:text-white transition font-bold">IG</a>
               </div>
            </div>
            <div className="flex items-center space-x-4 sm:space-x-5">
               <Link to="#" className="hover:text-brand-200 transition flex items-center group"><Bell className="w-4 h-4 mr-1.5 group-hover:animate-[swing_0.5s_ease-out]" /><span className="hidden md:inline tracking-wide">Thông báo</span></Link>
               <Link to="#" className="hover:text-brand-200 transition flex items-center"><HelpCircle className="w-4 h-4 mr-1.5" /><span className="hidden md:inline tracking-wide">Hỗ trợ</span></Link>
               <div className="hover:text-brand-200 transition flex items-center cursor-pointer group relative">
                  <Globe className="w-4 h-4 mr-1.5" /><span className="hidden md:inline tracking-wide">Tiếng Việt</span> <ChevronDown className="w-3.5 h-3.5 ml-1 transition-transform group-hover:rotate-180" />
               </div>

               {user ? (
                  <div className="group relative cursor-pointer">
                     <div className="flex items-center font-bold hover:text-brand-200 transition text-[14px]">
                        <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center mr-2 border border-white/30">
                           <User className="w-3.5 h-3.5" />
                        </div>
                        {user.name}
                     </div>
                     <div className="absolute right-0 top-full pt-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 transform origin-top-right scale-95 group-hover:scale-100">
                        <div className="glass-card text-slate-800 rounded-xl overflow-hidden flex flex-col w-48 text-[14px] font-medium">
                           {user.role === 'admin' && (
                              <Link to="/admin-dashboard" className="px-4 py-3 hover:bg-brand-50 hover:text-brand-600 transition flex items-center gap-2"><LayoutDashboard className="w-4 h-4" /> Quản trị Admin</Link>
                           )}
                           {user.role === 'seller' && (
                              <Link to="/seller-products" className="px-4 py-3 hover:bg-brand-50 hover:text-brand-600 transition flex items-center gap-2"><Store className="w-4 h-4" /> Tới Cửa Hàng</Link>
                           )}
                           <Link to="/orders" className="px-4 py-3 hover:bg-brand-50 hover:text-brand-600 transition flex items-center gap-2"><Package className="w-4 h-4" /> Đơn mua</Link>
                           <hr className="border-slate-100" />
                           <button onClick={handleLogout} className="px-4 py-3 text-left hover:bg-red-50 transition text-red-500 flex items-center gap-2"><LogOut className="w-4 h-4" /> Đăng xuất</button>
                        </div>
                     </div>
                  </div>
               ) : (
                  <div className="flex items-center space-x-4 font-bold border-l border-white/20 pl-4">
                     <Link to="/register" className="hover:text-brand-200 transition">Đăng ký</Link>
                     <Link to="/login" className="hover:bg-white hover:text-brand-700 bg-white/10 px-3 py-1 rounded-full transition">Đăng nhập</Link>
                  </div>
               )}
            </div>
         </div>

         {/* Main Navbar Tier: Logo, Search, Cart */}
         <div className="container mx-auto px-4 lg:px-8 py-4 flex gap-4 md:gap-8 items-center justify-between">
            <Link to="/products" className="flex items-center shrink-0 group">
               <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/30 rounded-xl flex items-center justify-center p-1.5 transition-transform duration-300 group-hover:scale-105 group-hover:bg-white/20 shadow-inner">
                     <div className="bg-gradient-to-br from-brand-400 to-brand-600 w-full h-full rounded-lg flex items-center justify-center shadow-md">
                        <ShoppingBag className="text-white w-6 h-6" />
                     </div>
                  </div>
                  <span className="text-3xl font-extrabold tracking-tight text-white font-sans hidden sm:block drop-shadow-sm">Zyntra</span>
               </div>
            </Link>

            {/* Search Bar */}
            <div className="flex-1 max-w-3xl ml-4">
               <form onSubmit={handleSearch} className="flex items-center w-full bg-white/95 backdrop-blur shadow-inner rounded-full p-1 relative focus-within:ring-2 focus-within:ring-brand-300 transition-all">
                  <input
                     type="text"
                     value={searchQuery}
                     onChange={e => setSearchQuery(e.target.value)}
                     placeholder="Tìm kiếm phong cách của bạn..."
                     className="w-full h-10 px-5 text-slate-800 text-[15px] focus:outline-none bg-transparent rounded-l-full placeholder:text-slate-400 font-medium"
                  />
                  <button type="submit" className="bg-brand-600 hover:bg-brand-500 transition-colors h-10 px-7 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm mx-1">
                     <Search className="w-4 h-4 shrink-0" />
                  </button>
               </form>
               <div className="hidden lg:flex gap-5 text-[12px] opacity-90 mt-2 font-semibold px-2">
                  {[
                     'iPhone 15 Pro',
                     'Laptop',
                     'Nồi chiên',
                     'Son môi',
                     'Sofa'
                  ].map((text) => (
                     <button
                        key={text}
                        type="button"
                        onClick={() => {
                           setSearchQuery(text);
                           navigate(`/products?keyword=${encodeURIComponent(text)}`);
                        }}
                        className="hover:text-white transition-all transform hover:scale-105 active:scale-95 text-brand-100"
                     >
                        {text}
                     </button>
                  ))}
               </div>
            </div>

            {/* Orders & Cart */}
            <div className="flex items-center justify-end shrink-0 gap-2 md:gap-4">
               {user && (
                  <Link to="/orders" className="flex items-center justify-center p-2 transition-transform duration-300 hover:scale-110 group">
                     <div className="p-2.5 bg-white/10 rounded-full border border-white/20 backdrop-blur-sm group-hover:bg-white/20 transition-colors flex items-center gap-2">
                        <Package className="w-5 h-5 text-white relative z-10" />
                        <span className="hidden lg:block text-white font-bold text-sm">Đơn hàng</span>
                     </div>
                  </Link>
               )}

               <Link to="/cart" className="relative p-2 transition-transform duration-300 hover:scale-110 group flex items-center justify-center">
                  <div className="p-2.5 bg-white/10 rounded-full border border-white/20 backdrop-blur-sm group-hover:bg-white/20 transition-colors">
                     <ShoppingCart className="w-5 h-5 lg:w-6 lg:h-6 text-white relative z-10" />
                  </div>
                  {cartItemCount > 0 && (
                     <span className="absolute top-0 right-0 bg-rose-500 text-white text-[12px] font-bold border-2 border-brand-800 rounded-full min-w-[24px] h-[24px] flex items-center justify-center z-20 shadow-sm animate-bounce-slow">
                        {cartItemCount > 99 ? '99+' : cartItemCount}
                     </span>
                  )}
               </Link>
            </div>
         </div>
      </header>
   );
}

export default Navbar;
