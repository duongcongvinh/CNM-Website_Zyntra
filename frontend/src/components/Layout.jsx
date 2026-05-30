import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import Chatbot from './Chatbot';

function Layout({ children }) {
  let user = null;
  try {
     const stored = localStorage.getItem('user');
     user = stored ? JSON.parse(stored) : null;
  } catch(e) {}

  const isAdmin = user && user.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col font-sans mb-10 bg-[#f5f5f5]">
      <Navbar />
      <div className="flex-1 relative z-0">
        {children}
      </div>
      {!isAdmin && <Footer />}
      {!isAdmin && <Chatbot />}
    </div>
  );
}

export default Layout;
