import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ScrollToTop from './components/ScrollToTop';
import LivestreamRoom from './pages/LivestreamRoom';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';

import SellerProducts from './pages/SellerProducts';
import SellerProductForm from './pages/SellerProductForm';
import SellerOrders from './pages/SellerOrders';
import SellerReviews from './pages/SellerReviews';
import SellerLivestreams from './pages/SellerLivestreams';
import SellerLivestreamForm from './pages/SellerLivestreamForm';

import AdminDashboard from './pages/AdminDashboard';
import AdminProducts from './pages/AdminProducts';
import AdminUsers from './pages/AdminUsers';
import AdminCategories from './pages/AdminCategories';
import AdminOrders from './pages/AdminOrders';
import AdminReviews from './pages/AdminReviews';
import SellerDashboard from './pages/SellerDashboard';

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Layout>
        <Routes>
        {/* Customer */}
        <Route path="/livestream" element={<LivestreamRoom />} />
        <Route path="/products" element={<Products />} />
        <Route path="/product-detail" element={<ProductDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        
        {/* Seller */}
        <Route path="/seller-dashboard" element={<SellerDashboard />} />
        <Route path="/seller-products" element={<SellerProducts />} />
        <Route path="/seller-products/form" element={<SellerProductForm />} />
        <Route path="/seller-orders" element={<SellerOrders />} />
        <Route path="/seller-reviews" element={<SellerReviews />} />
        <Route path="/seller-livestreams" element={<SellerLivestreams />} />
        <Route path="/seller-livestreams/form" element={<SellerLivestreamForm />} />

        {/* Admin */}
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/admin-products" element={<AdminProducts />} />
        <Route path="/admin-users" element={<AdminUsers />} />
        <Route path="/admin-categories" element={<AdminCategories />} />
        <Route path="/admin-orders" element={<AdminOrders />} />
        <Route path="/admin-reviews" element={<AdminReviews />} />
        
        <Route path="*" element={<Navigate to="/products" replace />} />
      </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
