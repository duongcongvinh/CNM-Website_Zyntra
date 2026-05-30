import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Star, Minus, Plus, ShoppingCart, Loader2, CheckCircle } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function ProductDetail() {
  const { showAlert } = useModal();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('id');
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [currentRating, setCurrentRating] = useState(5);
  const [comment, setComment] = useState('');
  
  const [currentUser, setCurrentUser] = useState(null);
  useEffect(() => {
     try {
         const userStr = localStorage.getItem('user');
         if (userStr) setCurrentUser(JSON.parse(userStr));
     } catch(e) {}
  }, []);

  useEffect(() => {
    if (!productId) {
      navigate('/products');
      return;
    }

    const fetchDetail = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/products/${productId}`);
        if (!res.ok) throw new Error('Product not found');
        const data = await res.json();
        setProduct(data);
        
        // Fetch reviews
        const reviewRes = await fetch(`http://localhost:5000/api/reviews/${productId}`);
        if (reviewRes.ok) {
          const revData = await reviewRes.json();
          setReviews(revData);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [productId, navigate]);

  const changeQty = (delta) => {
    if (!product) return;
    setQty(prev => {
      let val = prev + delta;
      if (val < 1) return 1;
      if (val > product.stock) return product.stock;
      return val;
    });
  };

  const addToCart = () => {
    if (!localStorage.getItem('token')) {
        showAlert('Vui lòng đăng nhập để thêm vào giỏ hàng!', 'Thông báo', 'warning');
        navigate('/login');
        return;
    }
    if (!product || product.stock === 0) return;
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    const existing = cart.find(i => i.product === productId || i === productId);
    
    if (existing) {
        if(typeof existing === 'string') {
            cart = cart.filter(i => i !== productId);
            cart.push({ product: productId, quantity: qty + 1 });
        } else {
            existing.quantity += qty;
            if(existing.quantity > product.stock) existing.quantity = product.stock;
        }
    } else {
        cart.push({ product: productId, quantity: qty });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    showAlert('Đã thêm sản phẩm vào giỏ hàng!', 'Thành công', 'success');
    navigate('/cart');
  };

  const handleBuyNow = () => {
    if (!localStorage.getItem('token')) {
        showAlert('Vui lòng đăng nhập để mua hàng!', 'Thông báo', 'warning');
        navigate('/login');
        return;
    }
    if (!product || product.stock === 0) return;
    
    navigate('/checkout', { 
        state: { 
            selectedItems: [{ product: productId, quantity: qty }] 
        } 
    });
  };

  const submitReview = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        showAlert('Vui lòng đăng nhập để gửi đánh giá!', 'Thông báo', 'warning');
        navigate('/login');
        return;
    }
    if(!comment.trim()) {
        showAlert('Vui lòng viết nội dung đánh giá', 'Thông báo', 'warning');
        return;
    }

    try {
        const res = await fetch('http://localhost:5000/api/reviews', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                product: productId,
                rating: currentRating,
                comment: comment
            })
        });
        if(!res.ok) throw new Error('Có lỗi xảy ra khi gửi đánh giá');
        
        setComment('');
        
        // Reload reviews locally
        const reviewRes = await fetch(`http://localhost:5000/api/reviews/${productId}`);
        if (reviewRes.ok) {
          const revData = await reviewRes.json();
          setReviews(revData);
        }
        showAlert('Gửi đánh giá thành công!', 'Thành công', 'success');
    } catch(err) {
        showAlert(err.message, 'Lỗi', 'warning');
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-50 min-h-screen">
        <div className="flex flex-col items-center justify-center py-32 text-brand-500 animate-pulse">
           <Loader2 className="w-12 h-12 animate-spin mb-4 text-brand-600" />
           <p className="font-medium text-slate-500">Đang chuẩn bị sản phẩm tuyệt vời cho bạn...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center py-20 bg-white p-12 rounded-3xl shadow-sm border border-slate-100 max-w-sm">
           <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">😕</span>
           </div>
           <p className="text-slate-800 font-bold text-xl mb-2">Không tìm thấy sản phẩm</p>
           <p className="text-slate-500 text-sm mb-6">Sản phẩm có thể đã bị xóa hoặc không tồn tại.</p>
           <button onClick={() => navigate('/products')} className="px-6 py-2 bg-brand-600 text-white rounded-full font-bold shadow-md hover:bg-brand-700 transition">Quay Lại Trang Chủ</button>
        </div>
      </div>
    );
  }

  const isMall = product.seller?.sellerType === 'business';
  const currentStock = product.stock || 0;
  
  const isOwnProduct = currentUser && product?.seller && (
    currentUser._id === (product.seller._id || product.seller) || 
    currentUser.id === (product.seller._id || product.seller)
  );

  return (
    <div className="bg-slate-50 min-h-screen pb-16 pt-8">
      <main className="container mx-auto px-4 lg:px-8" id="detail-container">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-[13px] text-slate-500 mb-6 font-medium">
           <Link to="/products" className="hover:text-brand-600 transition-colors">Trang Chủ</Link>
           <span>/</span>
           <span className="text-slate-800 truncate max-w-[200px] sm:max-w-md">{product.name}</span>
        </div>

        {/* Product Main Area */}
        <div className="bg-white p-6 md:p-10 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-8 lg:gap-14 mb-10 animate-fade-in-up">
            <div className="w-full md:w-5/12 shrink-0 relative group">
                <div className="aspect-[4/5] sm:aspect-square rounded-2xl overflow-hidden border border-slate-100 bg-slate-50">
                    <img src={product.images?.[0] || 'https://placehold.co/600x750/f8fafc/64748b?text=SP'} className="w-full h-full object-cover transition-transform hover:scale-110 duration-700 ease-out" alt={product.name} />
                </div>
                {product.discountPercentage > 0 && (
                  <div className="absolute top-4 left-4 bg-rose-500 text-white text-[13px] font-bold px-3 py-1 rounded-full shadow-lg z-10 flex items-center gap-1">
                      <span className="animate-pulse">🔥</span> Giảm {product.discountPercentage}%
                  </div>
                )}
            </div>
            
            <div className="w-full md:w-7/12 flex flex-col justify-center">
                {isMall && (
                  <span className="bg-gradient-to-r from-brand-600 to-purple-600 text-white text-xs px-3 py-1.5 rounded-full shadow-md shadow-brand-500/20 font-bold flex items-center w-max mb-4 uppercase tracking-wider">
                    <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Mall Chính Hãng
                  </span>
                )}
                <h1 className="text-2xl md:text-4xl md:leading-tight font-black text-slate-800 mb-4">{product.name}</h1>
                
                <div className="flex items-center space-x-4 sm:space-x-5 mb-8 text-sm divide-x divide-slate-200">
                    <div className="flex items-center text-amber-500 font-black text-base cursor-pointer hover:text-amber-600 transition">
                        <span className="mr-1.5 border-b border-amber-500 pb-0.5 leading-none">{product.rating || '0'}</span>
                        <Star className="w-4.5 h-4.5 fill-current" />
                    </div>
                    <div className="text-slate-500 pl-4 sm:pl-5 font-medium">Đã bán <span className="font-bold text-slate-800">{product.soldCount || 0}</span></div>
                    <div className="text-slate-500 pl-4 sm:pl-5 font-medium">Đánh giá <span className="font-bold text-slate-800">{reviews.length}</span></div>
                </div>

                <div className="bg-brand-50/50 p-6 sm:p-8 rounded-2xl mb-8 border border-brand-100/50 relative overflow-hidden">
                    <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-brand-100/50 to-transparent"></div>
                    <div className="text-3xl md:text-5xl font-black text-brand-600 flex items-baseline">
                        <span className="text-xl inline-block opacity-80 mr-1 font-bold">₫</span>
                        {product.price?.toLocaleString('vi-VN')}
                    </div>
                    {product.discountPercentage && (
                      <div className="mt-3 text-[13px] text-slate-500 font-medium flex items-center gap-3">
                        <span className="line-through decoration-slate-400">₫{(product.price * 100 / (100 - product.discountPercentage)).toLocaleString('vi-VN')}</span> 
                        <span className="text-rose-500 font-bold bg-rose-50 px-2.5 py-0.5 rounded-md border border-rose-100">Tiết kiệm {product.discountPercentage}%</span>
                      </div>
                    )}
                </div>

                <div className="text-slate-600 leading-relaxed mb-8 whitespace-pre-wrap text-[15px] font-medium opacity-90">{product.description}</div>
                
                <div className="grid grid-cols-2 gap-4 mb-10">
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 sm:p-5 hover:bg-white hover:border-brand-200 hover:shadow-sm transition-all group cursor-default">
                        <div className="text-[11px] text-slate-400 mb-1.5 uppercase font-bold tracking-wider">Phân Phối Bởi</div>
                        <div className="font-bold text-slate-800 group-hover:text-brand-600 transition truncate">{product.seller?.name || 'Ẩn danh'}</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 sm:p-5 hover:bg-white hover:border-brand-200 hover:shadow-sm transition-all cursor-default">
                        <div className="text-[11px] text-slate-400 mb-1.5 uppercase font-bold tracking-wider">Tình Trạng</div>
                        <div className={`font-bold ${currentStock > 0 ? 'text-emerald-600' : 'text-rose-500'} flex items-center`}>
                           {currentStock > 0 ? (
                             <><CheckCircle className="w-4 h-4 mr-1.5" />{currentStock} kho</>
                           ) : 'Hết hàng'}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4 mt-auto">
                    <div className={`flex items-center border border-slate-200 rounded-2xl overflow-hidden bg-white h-14 w-full sm:w-auto shadow-sm transition-opacity ${isOwnProduct ? 'opacity-50 pointer-events-none bg-slate-100' : ''}`}>
                        <button onClick={() => changeQty(-1)} className="px-5 h-full hover:bg-slate-50 hover:text-brand-600 transition text-slate-600 disabled:opacity-30 font-bold"><Minus className="w-4 h-4" /></button>
                        <input type="number" value={qty} readOnly className="w-16 h-full text-center focus:outline-none font-bold text-slate-800 border-x border-slate-200 bg-slate-50/50 text-[15px]" />
                        <button onClick={() => changeQty(1)} disabled={qty >= currentStock} className="px-5 h-full hover:bg-slate-50 hover:text-brand-600 transition text-slate-600 disabled:opacity-30 font-bold"><Plus className="w-4 h-4" /></button>
                    </div>
                    {isOwnProduct ? (
                        <button 
                          disabled
                          className="flex-1 w-full font-bold h-14 rounded-2xl transition-all flex items-center justify-center bg-slate-200 text-slate-500 cursor-not-allowed"
                        >
                            Sản Phẩm Của Cửa Hàng Bạn
                        </button>
                    ) : currentStock === 0 ? (
                        <button 
                          disabled
                          className="flex-1 w-full font-bold h-14 rounded-2xl transition-all flex items-center justify-center bg-slate-200 text-slate-500 cursor-not-allowed"
                        >
                            Tạm Thời Hết Hàng
                        </button>
                    ) : (
                        <div className="flex w-full gap-3">
                            <button 
                              onClick={addToCart} 
                              className="flex-1 font-bold h-14 rounded-2xl transition-all flex items-center justify-center transform active:scale-95 bg-brand-50 text-brand-700 border-2 border-brand-200 hover:bg-brand-100 hover:border-brand-300"
                            >
                                <ShoppingCart className="w-5 h-5 mr-2" /> Thêm Vào Giỏ
                            </button>
                            <button 
                              onClick={handleBuyNow} 
                              className="flex-1 font-bold h-14 rounded-2xl transition-all shadow-lg flex items-center justify-center transform active:scale-95 bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white shadow-brand-500/25"
                            >
                                Mua Ngay
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Đánh giá */}
        <div className="bg-white p-6 md:p-10 rounded-3xl shadow-sm border border-slate-100 mt-10 animate-fade-in-up" style={{animationDelay: '200ms'}}>
            <h2 className="text-2xl md:text-3xl font-black text-slate-800 mb-8 flex items-center">
                <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center mr-4">
                    <Star className="w-6 h-6 fill-current" />
                </div>
                Nhận Xét Từ Khách Hàng
            </h2>
            
            <div className="bg-slate-50 p-6 md:p-8 rounded-2xl mb-10 border border-slate-100 relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none">
                    <Star className="w-40 h-40 -mr-10 -mb-10 text-slate-900" />
                </div>
                <h3 className="font-bold text-slate-800 mb-4 text-sm uppercase tracking-wide">Trải Nghiệm Của Bạn Ra Sao?</h3>
                <div className="flex space-x-2 mb-5">
                  {[1,2,3,4,5].map(i => (
                    <Star 
                      key={i} 
                      className={`w-9 h-9 cursor-pointer transition-transform hover:scale-110 active:scale-95 ${i <= currentRating ? 'text-amber-400 fill-current' : 'text-slate-300'}`} 
                      onClick={() => setCurrentRating(i)} 
                    />
                  ))}
                </div>
                <textarea 
                  rows="3" 
                  className="w-full p-4 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent mb-4 resize-none bg-white text-[15px] font-medium shadow-inner placeholder:text-slate-400" 
                  placeholder="Hãy chia sẻ điều bạn thích nhất về sản phẩm này nhé..."
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                ></textarea>
                <div className="text-right">
                   <button onClick={submitReview} className="bg-slate-800 text-white px-8 py-3 rounded-full font-bold hover:bg-black transition shadow-md hover:shadow-lg transform hover:-translate-y-0.5">Gửi Nhận Xét</button>
                </div>
            </div>

            <div className="space-y-4">
                {reviews.length === 0 ? (
                  <div className="text-center text-slate-400 bg-slate-50 py-16 rounded-2xl border border-dashed border-slate-200 font-medium">
                     <span className="text-5xl block mb-4">✨</span> 
                     <p className="text-lg text-slate-600">Sản phẩm này chưa có đánh giá nào.</p>
                     <p className="text-sm mt-1">Hãy là người đầu tiên trải nghiệm và chia sẻ nhé!</p>
                  </div>
                ) : (
                  reviews.map(r => (
                    <div key={r._id || Math.random()} className="bg-white p-6 rounded-2xl border border-slate-100 flex gap-5 transition-all hover:border-brand-200 hover:shadow-md group">
                        <div className="w-12 h-12 bg-gradient-to-br from-brand-100 to-purple-100 text-brand-700 rounded-full flex items-center justify-center font-black text-xl shadow-inner shrink-0 ring-4 ring-white">
                            {r.user?.name ? r.user.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="flex-1">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
                                <div>
                                    <p className="font-bold text-slate-800 text-[15px]">{r.user?.name || 'Khách ẩn danh'}</p>
                                    <div className="flex text-amber-400 mt-1">
                                      {[...Array(5)].map((_, i) => (
                                         <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-current' : 'text-slate-200'}`} />
                                      ))}
                                    </div>
                                </div>
                                <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider bg-slate-50 px-2 py-1 rounded inline-block w-max">{new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                            </div>
                            <p className="text-slate-600 leading-relaxed text-[15px] font-medium">{r.comment}</p>
                        </div>
                    </div>
                  ))
                )}
            </div>
        </div>
      </main>
    </div>
  );
}

export default ProductDetail;
