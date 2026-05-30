import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight, ArrowLeft, Minus, Plus, Loader2, Check } from 'lucide-react';
import { useModal } from '../context/ModalContext';

function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalVal, setTotalVal] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedItems, setSelectedItems] = useState([]); // Stores product IDs
  const navigate = useNavigate();
  const { showAlert, showConfirm } = useModal();
  const token = localStorage.getItem('token');

  useEffect(() => {
    const loadCart = async () => {
      const stored = JSON.parse(localStorage.getItem('cart')) || [];
      const formatted = stored.map(item => 
         typeof item === 'string' ? { product: item, quantity: 1 } : item
      );

      if (formatted.length === 0) {
        setCartItems([]);
        setLoading(false);
        return;
      }

      const uniqueIds = [...new Set(formatted.map(i => i.product))];
      try {
        const prodData = await Promise.all(
           uniqueIds.map(id => fetch(`http://localhost:5000/api/products/${id}`).then(res => res.json()))
        );
        
        const validProducts = prodData.filter(p => !p.error && p._id);
        const validIds = validProducts.map(p => String(p._id));
        
        // Filter cart items to only those that exist in database
        const cleanedCart = formatted.filter(item => validIds.includes(String(item.product)));
        
        if (cleanedCart.length < formatted.length) {
          showAlert('Một số sản phẩm không còn tồn tại đã được xóa khỏi giỏ hàng.', 'Thông báo', 'info');
          localStorage.setItem('cart', JSON.stringify(cleanedCart));
        }
        
        setCartItems(cleanedCart);
        setProducts(validProducts);
        // Default to selecting all items initially
        setSelectedItems(cleanedCart.map(item => String(item.product)));
      } catch (err) {
        console.error(err);
        setCartItems(formatted); // Fallback to current if error occurs
      } finally {
         setLoading(false);
      }
    };
    loadCart();
  }, []);

  useEffect(() => {
    let t = 0;
    let count = 0;
    cartItems.forEach(item => {
       if (selectedItems.includes(String(item.product))) {
           const p = products.find(prod => String(prod._id) === String(item.product));
           if (p) {
              t += p.price * item.quantity;
              count += item.quantity;
           }
       }
    });
    setTotalVal(t);
    setTotalItems(count);
  }, [cartItems, products, selectedItems]);

  const updateQty = (productId, delta) => {
    setCartItems(prev => {
       const newCart = [...prev];
       const idx = newCart.findIndex(i => String(i.product) === String(productId));
       if (idx !== -1) {
          let newQ = newCart[idx].quantity + delta;
          if (newQ < 1) newQ = 1;
          
          const p = products.find(prod => String(prod._id) === String(productId));
          if (p && newQ > p.stock) {
             newQ = p.stock;
             showAlert('Số lượng đã đạt mốc tối đa trong kho!', 'Thông báo', 'warning');
          }
          newCart[idx].quantity = newQ;
       }
       localStorage.setItem('cart', JSON.stringify(newCart));
       return newCart;
    });
  };

  const removeItem = async (productId) => {
    const isConf = await showConfirm('Bạn có chắc chắn muốn bỏ sản phẩm này ra khỏi giỏ hàng?', 'Xóa sản phẩm');
    if (isConf) {
       setCartItems(prev => {
          const newCart = prev.filter(i => String(i.product) !== String(productId));
          localStorage.setItem('cart', JSON.stringify(newCart));
          return newCart;
       });
       setSelectedItems(prev => prev.filter(id => id !== String(productId)));
    }
  };

  const handleToggleItem = (productId) => {
    const id = String(productId);
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (selectedItems.length === cartItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(cartItems.map(item => String(item.product)));
    }
  };

   const handleCheckout = () => {
      if (!token) {
         showAlert('Bạn cần đăng nhập để đặt hàng', 'Yêu cầu đăng nhập', 'warning');
         navigate('/login');
         return;
      }
      if (selectedItems.length > 0) {
         const itemsToCheckout = cartItems.filter(item => selectedItems.includes(String(item.product)));
         navigate('/checkout', { state: { selectedItems: itemsToCheckout } });
      } else {
         showAlert('Vui lòng chọn ít nhất một sản phẩm để thanh toán', 'Thông báo', 'warning');
      }
   };

  return (
    <div className="bg-slate-50 text-slate-800 font-sans min-h-screen flex flex-col">
      <main className="container mx-auto px-4 lg:px-8 py-10 md:py-16 flex-1 relative animate-fade-in">
        <h1 className="text-3xl lg:text-4xl font-black text-slate-900 leading-tight mb-10 flex items-center gap-3">
             <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100">
                <ShoppingBag className="w-6 h-6 text-brand-600" />
             </div>
             Giỏ hàng của bạn
        </h1>
        
        <div className="flex flex-col lg:flex-row gap-10">
            <div className="lg:w-2/3 flex flex-col space-y-5">
                {loading ? (
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center justify-center h-64 animate-pulse">
                        <Loader2 className="animate-spin text-brand-500 w-10 h-10 mb-4" />
                        <p className="font-medium text-slate-500">Đang chuẩn bị giỏ hàng...</p>
                    </div>
                ) : cartItems.length === 0 ? (
                    <div className="bg-white p-12 rounded-3xl border border-slate-100 shadow-sm text-center flex flex-col items-center h-full justify-center min-h-[400px]">
                        <div className="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center mb-8 text-slate-300 relative group overflow-hidden border border-slate-100 shadow-inner">
                            <ShoppingBag className="w-14 h-14 text-brand-200 group-hover:scale-110 transition-transform duration-500 delay-100" />
                            <div className="absolute inset-0 bg-brand-500/5 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out"></div>
                        </div>
                        <h3 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">Giỏ Hàng Đang Trống</h3>
                        <p className="text-slate-500 mb-10 max-w-sm text-[15px] leading-relaxed">Hãy khám phá bộ sưu tập mới nhất của chúng tôi và chọn cho mình những món đồ ưng ý nhé!</p>
                         <Link to="/products" className="bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 transition-all text-white px-10 py-4 rounded-full font-bold shadow-lg shadow-brand-500/25 hover:-translate-y-0.5 active:translate-y-0 tracking-wide">
                            Khám Phá Ngay
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="bg-white px-6 py-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between animate-fade-in-up">
                            <label className="flex items-center gap-3 cursor-pointer group">
                                <div 
                                    onClick={handleToggleAll}
                                    className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
                                        selectedItems.length === cartItems.length 
                                        ? 'bg-brand-600 border-brand-600 outline outline-2 outline-brand-600/20' 
                                        : 'bg-white border-slate-200 group-hover:border-brand-400'
                                    }`}
                                >
                                    {selectedItems.length === cartItems.length && <Check className="w-4 h-4 text-white stroke-[3px]" />}
                                </div>
                                <span className="font-bold text-slate-700 select-none">
                                    Chọn tất cả ({cartItems.length} sản phẩm)
                                </span>
                            </label>
                            {selectedItems.length > 0 && (
                                <button 
                                    onClick={() => setSelectedItems([])}
                                    className="text-xs font-bold text-slate-400 hover:text-brand-600 transition-colors"
                                >
                                    Bỏ chọn tất cả
                                </button>
                            )}
                        </div>
                        {cartItems.map(item => {
                        const prod = products.find(p => String(p._id) === String(item.product));
                        if (!prod) return null;
                        const subtotal = prod.price * item.quantity;
                        return (
                            <div key={String(item.product)} className={`bg-white p-5 lg:p-6 rounded-3xl shadow-sm border flex flex-col sm:flex-row items-start sm:items-center gap-6 transition relative group animate-fade-in-up ${
                                selectedItems.includes(String(item.product)) 
                                ? 'border-brand-200 bg-brand-50/10' 
                                : 'border-slate-100 hover:shadow-md hover:border-brand-100'
                            }`}>
                                {/* Individual Checkbox */}
                                <div className="shrink-0 pt-1 sm:pt-0">
                                    <div 
                                        onClick={() => handleToggleItem(item.product)}
                                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all ${
                                            selectedItems.includes(String(item.product)) 
                                            ? 'bg-brand-600 border-brand-600 shadow-md shadow-brand-600/20' 
                                            : 'bg-white border-slate-200 hover:border-brand-400'
                                        }`}
                                    >
                                        {selectedItems.includes(String(item.product)) && <Check className="w-3.5 h-3.5 text-white stroke-[4px]" />}
                                    </div>
                                </div>

                                <Link to={`/product-detail?id=${prod._id}`} className="shrink-0 relative overflow-hidden rounded-2xl block border border-slate-50 bg-slate-50">
                                   <img src={prod.images?.[0] || 'https://placehold.co/200x200/e0e7ff/4f46e5?text=SP'} className="w-28 h-28 lg:w-32 lg:h-32 object-cover transition-transform duration-500 group-hover:scale-105" alt={prod.name} />
                                </Link>
                                
                                <div className="flex-1 w-full flex flex-col py-1">
                                    <Link to={`/product-detail?id=${prod._id}`} className="font-bold text-slate-800 text-[17px] sm:text-[19px] line-clamp-2 hover:text-brand-600 transition mb-2 pr-12 leading-snug" title={prod.name}>
                                        {prod.name}
                                    </Link>
                                    <div className="flex items-baseline gap-1 mb-4">
                                        <span className="text-[13px] text-brand-600 font-bold">₫</span>
                                        <p className="text-brand-600 font-black text-xl">{prod.price?.toLocaleString('vi-VN')}</p>
                                    </div>
                                    
                                    <div className="flex flex-wrap items-center justify-between gap-4 mt-auto">
                                        <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white h-10 w-max shadow-sm">
                                            <button onClick={() => updateQty(prod._id, -1)} className="w-10 h-full flex items-center justify-center hover:bg-slate-50 hover:text-brand-600 transition-colors text-slate-600"><Minus className="w-3.5 h-3.5" /></button>
                                            <input type="number" readOnly value={item.quantity} className="w-12 h-full text-center focus:outline-none font-bold text-slate-800 border-x border-slate-200 bg-slate-50/50 text-sm" />
                                            <button onClick={() => updateQty(prod._id, 1)} className="w-10 h-full flex items-center justify-center hover:bg-slate-50 hover:text-brand-600 transition-colors text-slate-600"><Plus className="w-3.5 h-3.5" /></button>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Thành tiền</p>
                                            <div className="flex items-baseline justify-end gap-0.5">
                                               <p className="font-black text-slate-800 text-[19px]">{subtotal.toLocaleString('vi-VN')}</p>
                                               <span className="text-[13px] font-bold">₫</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
        
                                <button onClick={() => removeItem(item.product)} className="absolute top-4 right-4 sm:top-6 sm:right-6 text-slate-300 hover:text-rose-500 transition-colors bg-white hover:bg-rose-50 p-2.5 rounded-full border border-transparent hover:border-rose-100 shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100" title="Xóa bỏ">
                                    <Trash2 className="w-4.5 h-4.5" />
                                </button>
                            </div>
                        )
                    })}
                    </>
                )}
            </div>

            <div className="lg:w-1/3">
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 lg:p-8 sticky top-28 animate-fade-in-up" style={{animationDelay: '100ms'}}>
                    <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <span>Tóm Tắt Đơn Hàng</span>
                    </h2>
                    
                    {cartItems.length > 0 ? (
                        <div className="space-y-4 mb-6 pt-2">
                            <div className="flex justify-between text-slate-600 font-medium">
                                <span>Tạm tính (<span className="font-bold text-slate-800">{totalItems}</span> món)</span>
                                <span className="font-bold text-slate-800">{totalVal.toLocaleString('vi-VN')}₫</span>
                            </div>
                            <div className="flex justify-between text-slate-600 font-medium">
                                <span>Phí vận chuyển</span>
                                <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">Miễn phí</span>
                            </div>
                            {/* Promo dummy input */}
                            <div className="mt-4 pt-4 border-t border-slate-100">
                                <label className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block mb-2">Mã Khuyến Mãi</label>
                                <div className="flex gap-2">
                                    <input type="text" placeholder="Nhập mã..." className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-all font-medium" />
                                    <button className="bg-slate-800 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-black transition-colors">Áp dụng</button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-slate-400 text-sm italic py-4 text-center">
                            Vui lòng thêm sản phẩm để xem tóm tắt.
                        </div>
                    )}

                    <div className="bg-brand-50/50 -mx-6 lg:-mx-8 px-6 lg:px-8 py-6 mt-6 border-t border-brand-100 relative overflow-hidden">
                        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-brand-100/50 to-transparent"></div>
                        <div className="flex justify-between items-end relative z-10">
                            <span className="text-slate-800 font-bold uppercase tracking-wide text-sm">Tổng cộng</span>
                            <div className="text-right">
                                <div className="flex items-baseline gap-1 justify-end">
                                    <span className="text-2xl lg:text-3xl font-black text-brand-600 leading-none">{totalVal.toLocaleString('vi-VN')}</span>
                                    <span className="text-brand-600 font-bold text-sm">₫</span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-1.5 font-medium">(Đã bao gồm VAT nếu có)</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        <button 
                            onClick={handleCheckout}
                            disabled={totalItems === 0}
                            className="w-full bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-bold py-4 px-6 rounded-2xl transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed group"
                        >
                            <span className="tracking-wide">Thanh Toán Ngay</span> 
                            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </div>
                    
                    <div className="mt-6 text-center">
                        <Link to="/products" className="text-brand-600 font-bold text-sm hover:text-brand-700 transition flex items-center justify-center p-2 group">
                            <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-1 transition-transform" /> 
                            Tiếp Tục Mua Sắm
                        </Link>
                    </div>
                </div>
            </div>
        </div>
      </main>
    </div>
  );
}

export default Cart;
