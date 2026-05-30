import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot } from 'lucide-react';
import axios from 'axios';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', content: 'Xin chào! Tôi có thể giúp gì cho bạn hôm nay?' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const quickOptions = [
    { label: '📦 Cách mua hàng', value: 'Hướng dẫn tôi cách mua hàng trên Zyntra' },
    { label: '🔄 Đổi trả hàng', value: 'Chính sách đổi trả hàng như thế nào?' },
    { label: '🚚 Phí vận chuyển', value: 'Phí vận chuyển được tính như thế nào?' },
    { label: '📞 Liên hệ hỗ trợ', value: 'Làm sao để liên hệ với bộ phận hỗ trợ?' },
  ];

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMessage = { role: 'user', content: text.trim() };
    const currentMessages = [...messages, userMessage];
    setMessages(currentMessages);
    setInputValue('');
    setIsTyping(true);

    try {
      const conversationHistory = currentMessages.map(msg => ({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const response = await axios.post('http://localhost:5000/api/chatbot/ask', {
        history: conversationHistory
      }, {
        withCredentials: true
      });

      const aiMessage = { role: 'ai', content: response.data.text || 'Lỗi khi nhận phản hồi' };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Lỗi khi gửi tin nhắn:', error);
      setMessages((prev) => [...prev, { role: 'ai', content: 'Xin lỗi, đã xảy ra lỗi hệ thống, vui lòng thử lại sau.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleQuickOption = (value) => {
    sendMessage(value);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Nút Chat */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-transform transform hover:scale-110 flex items-center justify-center"
        >
          <MessageCircle size={28} />
        </button>
      )}

      {/* Cửa sổ Chat */}
      {isOpen && (
        <div className="bg-white rounded-2xl shadow-2xl w-80 sm:w-96 overflow-hidden flex flex-col h-[550px] max-h-[85vh] border border-gray-200">
          {/* Header */}
          <div className="bg-blue-600 text-white flex justify-between items-center p-4">
            <div className="flex items-center gap-2">
              <Bot size={24} />
              <span className="font-semibold text-lg">Trợ Lý Ảo</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-500 border border-gray-200 p-3 rounded-2xl rounded-bl-sm shadow-sm text-sm flex gap-1 items-center">
                   <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                   <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                   <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-gray-100 overflow-x-auto flex gap-2 no-scrollbar">
            {quickOptions.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleQuickOption(opt.value)}
                disabled={isTyping}
                className="whitespace-nowrap px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium hover:bg-blue-100 transition-colors border border-blue-100 disabled:opacity-50"
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-gray-200 flex gap-2 items-center">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhắn tin cho AI..."
              className="flex-1 px-4 py-2 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            />
            <button
              type="submit"
              disabled={isTyping}
              className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full grid place-items-center disabled:opacity-50 transition-colors"
            >
              <Send size={18} className="translate-x-[-1px] translate-y-[1px]" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default Chatbot;
