import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Star, ShoppingCart, Video, LayoutGrid, Package } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function Products() {
  const { showAlert } = useModal();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCat = searchParams.get('category') || '';
  const keyword = searchParams.get('keyword') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  
  const [currentUser, setCurrentUser] = useState(null);
  
  useEffect(() => {
     try {
         const userStr = localStorage.getItem('user');
         if (userStr) setCurrentUser(JSON.parse(userStr));
     } catch(e) {}
  }, []);

  useEffect(() => {
    fetch('http://localhost:5000/api/categories')
       .then(res => res.json())
       .then(data => setCategories(Array.isArray(data) ? data : []))
       .catch(err => {
         console.error(err);
         setCategories([]);
       });

    fetch('http://localhost:5000/api/livestreams')
       .then(res => res.json())
       .then(data => setStreams(Array.isArray(data) ? data.filter(s => s.isActive) : []))
       .catch(err => {
         console.error(err);
         setStreams([]);
       });
  }, []);

  useEffect(() => {
    setLoading(true);
    let url = 'http://localhost:5000/api/products';
    const params = new URLSearchParams();
    if (selectedCat) params.append('category', selectedCat);
    if (keyword) params.append('keyword', keyword);
    if (minPrice) params.append('minPrice', minPrice);
    if (maxPrice) params.append('maxPrice', maxPrice);
    if (minRating) params.append('minRating', minRating);
    
    if (params.toString()) url += `?${params.toString()}`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        setProducts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setProducts([]);
        setLoading(false);
      });
  }, [selectedCat, keyword, minPrice, maxPrice, minRating]);

  const handleFilterChange = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const addToCart = (e, productId) => {
    e.preventDefault();
    if (!localStorage.getItem('token')) {
        showAlert('Vui lòng đăng nhập để thêm vào giỏ hàng!', 'Thông báo', 'warning');
        navigate('/login');
        return;
    }
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existing = cart.find(i => i.product === productId || i === productId);
    
    if (existing) {
        if(typeof existing === 'string') {
            cart = cart.filter(i => i !== productId);
            cart.push({ product: productId, quantity: 2 });
        } else {
            existing.quantity += 1;
        }
    } else {
        cart.push({ product: productId, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    showAlert('Đã thêm sản phẩm vào giỏ hàng!', 'Thành công', 'success');
  };

  return (
    <div className="bg-slate-50 pb-24 pt-8">
      <main className="container mx-auto px-4 lg:px-8">
        
        {/* Top Banner Section */}
        {!selectedCat && !keyword && (
          <div className="mb-10 w-full animate-fade-in">
            <div className="bg-gradient-to-r from-brand-600 via-purple-600 to-brand-800 rounded-3xl overflow-hidden shadow-xl shadow-brand-500/20 relative flex flex-col md:flex-row items-center p-8 md:p-12 min-h-[300px]">
                <div className="w-full md:w-1/2 relative z-10 text-white flex flex-col justify-center items-start">
                   <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-4 backdrop-blur-sm shadow-sm ring-1 ring-white/30 border border-white/20">Bộ sưu tập mới</span>
                   <h2 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight">Nâng Tầm<br/>Phong Cách</h2>
                   <p className="text-brand-100 text-sm md:text-lg font-medium mb-8 max-w-sm leading-relaxed">Khám phá xu hướng hiện đại, nổi bật với thiết kế tinh xảo và tính năng vượt trội dành riêng cho bạn.</p>
                   <button onClick={() => document.getElementById('explore-section')?.scrollIntoView({ behavior: 'smooth' })} className="bg-white text-brand-700 px-10 py-4 rounded-full font-black shadow-lg shadow-black/10 hover:shadow-xl hover:scale-105 transition-all w-max ring-2 ring-white/50 ring-offset-2 ring-offset-brand-600 uppercase tracking-wider text-sm">Khám Phá Ngay</button>
                </div>
                
                {/* Hero Floating Image */}
                <div className="w-full md:w-1/2 flex justify-center items-center mt-10 md:mt-0 relative">
                   <div className="relative z-10 w-full max-w-[400px] animate-float">
                      <img 
                        src="/assets/banner_product.png" 
                        alt="Premium Product Showcase" 
                        className="w-full h-auto drop-shadow-[0_20px_50px_rgba(0,0,0,0.3)] rounded-2xl" 
                      />
                   </div>
                   {/* Decorative background glow */}
                   <div className="absolute inset-0 bg-white/10 blur-[100px] rounded-full scale-150 animate-pulse pointer-events-none"></div>
                </div>

                {/* Decorative abstract elements */}
                <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none hidden lg:block overflow-hidden">
                    <div className="absolute -top-10 -right-10 w-80 h-80 bg-white rounded-full mix-blend-overlay filter blur-3xl"></div>
                    <div className="absolute -bottom-20 right-10 w-64 h-64 bg-purple-300 rounded-full mix-blend-overlay filter blur-2xl"></div>
                </div>
            </div>
          </div>
        )}

        {/* Categories Pills */}
        <div id="explore-section" className="mb-6 animate-fade-in-up scroll-mt-24" style={{animationDelay: '100ms'}}>
           <div className="flex items-center justify-between mb-4">
               <h2 className="text-xl font-bold text-slate-800">Khám Phá Danh Mục</h2>
           </div>
           <div className="flex flex-wrap gap-3 overflow-visible">
              <button 
                 onClick={() => setSearchParams({})} 
                 className={`px-5 py-2.5 rounded-full font-semibold text-sm transition-all shadow-sm flex items-center gap-2 border 
                  ${!selectedCat ? 'bg-brand-600 text-white border-brand-500 shadow-brand-500/25 ring-2 ring-brand-500 ring-offset-2' : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:text-brand-600'}`}
              >
                 <LayoutGrid className="w-4 h-4" />
                 Tất cả
              </button>
              {Array.isArray(categories) && categories.map(c => (
                 <button 
                    key={c._id}
                    onClick={() => setSearchParams({ category: c._id })} 
                    className={`px-5 py-2.5 rounded-full font-semibold text-sm transition-all shadow-sm flex items-center gap-2 border 
                     ${selectedCat === c._id ? 'bg-brand-600 text-white border-brand-500 shadow-brand-500/25 ring-2 ring-brand-500 ring-offset-2' : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:text-brand-600'}`}
                 >
                    <span className="truncate">{c.name}</span>
                 </button>
              ))}
           </div>
        </div>

        {/* Advanced Filter Row */}
        <div className="mb-10 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-6 animate-fade-in-up" style={{animationDelay: '150ms'}}>
            <div className="flex items-center gap-3">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Khoảng giá:</span>
                <div className="flex items-center gap-2">
                    <input 
                        type="number" 
                        placeholder="Min" 
                        value={minPrice}
                        onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                        className="w-24 bg-slate-50 border-slate-200 rounded-lg text-xs font-bold p-2 focus:ring-2 focus:ring-brand-500"
                    />
                    <span className="text-slate-300">—</span>
                    <input 
                        type="number" 
                        placeholder="Max" 
                        value={maxPrice}
                        onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                        className="w-24 bg-slate-50 border-slate-200 rounded-lg text-xs font-bold p-2 focus:ring-2 focus:ring-brand-500"
                    />
                </div>
            </div>
            
            <div className="flex items-center gap-3">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Đánh giá:</span>
                <select 
                    value={minRating}
                    onChange={(e) => handleFilterChange('minRating', e.target.value)}
                    className="bg-slate-50 border-slate-200 rounded-lg text-xs font-bold p-2 focus:ring-2 focus:ring-brand-500 cursor-pointer"
                >
                    <option value="">Tất cả sao</option>
                    <option value="4">4 sao trở lên</option>
                    <option value="5">Tuyệt đối 5 sao</option>
                </select>
            </div>

            <button 
                onClick={() => setSearchParams({})}
                className="ml-auto text-xs font-bold text-rose-500 hover:bg-rose-50 px-3 py-2 rounded-lg transition"
            >
                Đặt lại bộ lọc
            </button>
        </div>

        {/* Livestreams Premium Row */}
        {streams.length > 0 && (
          <div className="mb-10 animate-fade-in-up" style={{animationDelay: '200ms'}}>
             <div className="flex items-end justify-between mb-5">
                <div>
                   <h2 className="text-xl font-bold text-slate-800 flex items-center">
                       <Video className="w-6 h-6 text-rose-500 mr-2" /> 
                       Đang Phát Trực Tiếp
                   </h2>
                   <p className="text-slate-500 text-sm mt-1">Săn deal chớp nhoáng với các streamer hàng đầu</p>
                </div>
                <Link to="/livestream" className="text-brand-600 font-semibold text-sm hover:text-brand-700 bg-brand-50 px-4 py-1.5 rounded-full transition-colors hidden sm:block">Xem tất cả</Link>
             </div>
             <div className="flex gap-5 overflow-x-auto pb-4 hide-scrollbar snap-x">
                {Array.isArray(streams) && streams.map(s => (
                  <Link key={s._id} to={`/livestream?id=${s._id}`} className="shrink-0 w-[220px] snap-start relative group rounded-2xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition-all">
                    <div className="aspect-[9/16] bg-slate-200 relative">
                        <img src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=300&q=80" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt="live"/>
                        {/* Live Badge */}
                        <div className="absolute top-3 left-3 bg-rose-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1.5 shadow-sm border border-rose-400">
                           <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                           LIVE
                        </div>
                        {/* Viewers */}
                        <div className="absolute top-3 right-3 bg-black/40 backdrop-blur-md text-white text-[11px] font-medium px-2 py-1 rounded-full">
                           3.2k mắt
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent">
                           <p className="text-white font-bold text-sm truncate drop-shadow-sm mb-1">{s.title}</p>
                           <p className="text-slate-300 text-[11px] truncate flex items-center gap-1.5 origin-left">
                               <div className="w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center border border-white/20">
                                  <span className="text-[10px] text-white font-bold">{s.seller?.name?.charAt(0) || 'S'}</span>
                               </div>
                               {s.seller?.name || 'Shop'}
                               {s.seller?.sellerType === 'business' && <span className="bg-red-600 text-white text-[7px] font-black px-1 rounded-sm">MALL</span>}
                           </p>
                        </div>
                    </div>
                  </Link>
                ))}
             </div>
          </div>
        )}

        {/* Product Grid Header */}
        <div className="flex items-center justify-between mb-6 animate-fade-in-up" style={{animationDelay: '300ms'}}>
           <h1 className="text-2xl font-black text-slate-800">
               {selectedCat ? categories.find(c => c._id === selectedCat)?.name : 'Gợi Ý Dành Cho Bạn'}
           </h1>
        </div>
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 animate-pulse">
            <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-4"></div>
            <p className="text-slate-500 font-medium">Đang tìm kiếm kho tàng...</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 animate-fade-in-up" style={{animationDelay: '400ms'}}>
            {products.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center text-slate-500 py-32 bg-white rounded-3xl border border-slate-100 shadow-sm">
                 <Package className="w-16 h-16 text-slate-300 mb-4" />
                 <p className="text-lg font-medium">Chưa tìm thấy sản phẩm phù hợp.</p>
              </div>
            )}
            
            {Array.isArray(products) && products.map(p => (
              <Link to={`/product-detail?id=${p._id}`} key={p._id} className="bg-white rounded-2xl overflow-hidden group hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border border-slate-100 flex flex-col relative focus:outline-none focus:ring-2 focus:ring-brand-500">
                 {/* Premium Discount Tag & Mall Badge */}
                 <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
                    {p.discountPercentage > 0 && (
                        <div className="bg-rose-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-md w-max">
                            -{p.discountPercentage}%
                        </div>
                    )}
                    {p.seller?.sellerType === 'business' && (
                        <div className="bg-red-600 text-white text-[9px] font-black px-2 py-0.5 rounded-sm shadow-md w-max italic border border-red-400">
                            MALL
                        </div>
                    )}
                 </div>

                 <div className="aspect-[4/5] relative overflow-hidden bg-slate-100 shrink-0">
                    <img src={p.images?.[0] || 'https://placehold.co/400x500/eeeeee/cccccc?text=SP'} alt={p.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                 </div>
                 <div className="p-4 flex flex-col flex-1">
                    <h3 className="text-slate-800 text-sm font-semibold line-clamp-2 md:mb-2 min-h-[40px] leading-snug group-hover:text-brand-600 transition-colors">{p.name}</h3>
                    <div className="mt-auto">
                       <div className="flex items-center text-brand-600 font-black text-lg mb-3">
                          <span className="text-sm mr-1 font-bold">₫</span>
                          <span>{p.price?.toLocaleString()}</span>
                       </div>
                       <div className="flex items-center justify-between text-[11px] font-medium border-t border-slate-100 pt-3 mt-1">
                          <div className="flex items-center text-amber-400 bg-amber-50 px-1.5 py-0.5 rounded-md">
                             <Star className="w-3 h-3 fill-current" />
                             <span className="text-amber-700 ml-1 font-bold">{p.rating || 0}</span>
                          </div>
                          <span className="text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md">Đã bán {p.soldCount || 0}</span>
                       </div>
                    </div>
                 </div>
                 
                 {/* Quick Add Overlay */}
                 {!(currentUser && p.seller && (currentUser._id === (p.seller._id || p.seller) || currentUser.id === (p.seller._id || p.seller))) && (
                    <div className="absolute bottom-4 right-4 opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300">
                        <button onClick={(e) => addToCart(e, p._id)} className="bg-brand-600 hover:bg-brand-700 text-white w-10 h-10 flex items-center justify-center rounded-full shadow-lg hover:shadow-brand-500/50 hover:scale-110 active:scale-95 transition-all" title="Thêm vào giỏ">
                            <ShoppingCart className="w-4.5 h-4.5" />
                        </button>
                    </div>
                 )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
export default Products;
