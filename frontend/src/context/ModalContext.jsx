import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

const ModalContext = createContext(null);

export const useModal = () => useContext(ModalContext);

export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info', // 'info', 'success', 'warning', 'confirm'
    onConfirm: null,
    onCancel: null
  });

  const resolverRef = useRef(null);

  const close = () => {
    setModalState(s => ({ ...s, isOpen: false }));
    // If it was a promise waiting and somehow closed
    if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
    }
  };

  const showAlert = useCallback((message, title = 'Thông báo', type = 'info') => {
    setModalState({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: close,
      onCancel: null
    });
  }, []);

  const showConfirm = useCallback((message, title = 'Xác nhận hành động') => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setModalState({
        isOpen: true,
        title,
        message,
        type: 'confirm',
        onConfirm: () => {
          resolve(true);
          resolverRef.current = null;
          setModalState(s => ({ ...s, isOpen: false }));
        },
        onCancel: () => {
          resolve(false);
          resolverRef.current = null;
          setModalState(s => ({ ...s, isOpen: false }));
        }
      });
    });
  }, []);

  return (
    <ModalContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      {modalState.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => modalState.type !== 'confirm' ? close() : modalState.onCancel()}></div>
          
          <div className="bg-white rounded-2xl shadow-2xl p-6 md:p-8 relative z-10 w-[90%] max-w-md animate-in fade-in zoom-in-95 duration-200">
            {modalState.type !== 'confirm' && (
                <button onClick={close} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition">
                    <X className="w-5 h-5" />
                </button>
            )}
            
            <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4 text-white p-3
                    ${modalState.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 
                      modalState.type === 'warning' || modalState.type === 'confirm' ? 'bg-amber-100 text-amber-600' : 
                      'bg-indigo-100 text-indigo-600'}"
                    style={modalState.type === 'success' ? { backgroundColor: '#d1fae5', color: '#059669'} : modalState.type === 'warning' || modalState.type === 'confirm' ? {backgroundColor: '#fef3c7', color: '#d97706'} : {backgroundColor: '#e0e7ff', color: '#4f46e5'}}
                >
                    {modalState.type === 'success' && <CheckCircle className="w-8 h-8" />}
                    {(modalState.type === 'warning' || modalState.type === 'confirm') && <AlertTriangle className="w-8 h-8" />}
                    {modalState.type === 'info' && <Info className="w-8 h-8" />}
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">{modalState.title}</h3>
                <p className="text-gray-500 mb-8 w-full">{modalState.message}</p>

                <div className="flex w-full gap-3">
                    {modalState.type === 'confirm' ? (
                        <>
                            <button onClick={modalState.onCancel} className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl transition">Hủy Bỏ</button>
                            <button onClick={modalState.onConfirm} className="flex-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition shadow-md shadow-indigo-200">Xác Nhận</button>
                        </>
                    ) : (
                        <button onClick={modalState.onConfirm} className="w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition shadow-md shadow-indigo-200">Đã Hiểu</button>
                    )}
                </div>
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
};
