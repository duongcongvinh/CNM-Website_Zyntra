import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useModal } from '../context/ModalContext';
import io from 'socket.io-client';
import socket from '../socket';

function LivestreamRoom() {
  const { showAlert, showConfirm } = useModal();
  const [searchParams] = useSearchParams();
  const streamId = searchParams.get('id');
  const navigate = useNavigate();

  const [streamData, setStreamData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [viewerCount, setViewerCount] = useState(0);
  
  const videoRef = useRef(null);
  const [isSeller, setIsSeller] = useState(false);
  const [showPlayButton, setShowPlayButton] = useState(false);
  const localStreamRef = useRef(null);
  const peersRef = useRef({});
  const iceCandidatesQueue = useRef({});
  const hasEmittedViewerReady = useRef(false);
  const [webrtcStatus, setWebrtcStatus] = useState("Đang kết nối video...");

  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!streamId) {
      navigate('/products'); // Redirect if no ID
      return;
    }

    const handleNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const handleViewerCount = (count) => {
      setViewerCount(count);
    };

    const handleChatHistory = (history) => {
      setMessages(history);
    };

    socket.on('new-message', handleNewMessage);
    socket.on('viewer-count', handleViewerCount);
    socket.on('chat-history', handleChatHistory);

    // Connect socket and join stream AFTER listeners are set
    socket.connect();
    socket.emit('join-stream', streamId);

    // Fetch Stream Details & Increment Views
    const fetchStream = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/livestreams/${streamId}`);
        if (!res.ok) throw new Error('Stream fetch failed');
        const data = await res.json();
        setStreamData(data);

        const userStr = localStorage.getItem('user');
        const user = userStr ? JSON.parse(userStr) : null;
        const sellerId = data.seller?._id || data.seller;
        
        if (user && (user.id === sellerId || user._id === sellerId)) {
            setIsSeller(true);
        }

        // Gọi API tăng lượt xem (Total Views)
        await fetch(`http://localhost:5000/api/livestreams/${streamId}/view`, { method: 'PATCH' });
      } catch (err) {
        console.error('Failed to fetch stream data:', err);
      }
    };
    fetchStream();

    return () => {
      socket.off('new-message', handleNewMessage);
      socket.off('viewer-count', handleViewerCount);
      socket.off('chat-history', handleChatHistory);
      socket.emit('leave-stream', streamId);
      // DO NOT DISCONNECT HERE - Keep socket alive
    };
  }, [streamId, navigate]);

  useEffect(() => {
    if (chatEndRef.current && chatEndRef.current.parentNode) {
      chatEndRef.current.parentNode.scrollTo({
        top: chatEndRef.current.parentNode.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages]);
  // Handle viewer initialization safely bridging StrictMode
  useEffect(() => {
     if (!streamData || isSeller) return;
     const timer = setTimeout(() => {
         socket.emit('viewer-ready', { streamId });
     }, 500);
     return () => clearTimeout(timer);
  }, [streamData, isSeller, streamId]);

  // WebRTC Signaling
  useEffect(() => {
    const rtcConfig = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };

    socket.on('seller-started', () => {
      if (!isSeller) {
          setWebrtcStatus("Nhận tín hiệu Seller...");
          socket.emit('viewer-ready', { streamId });
      }
    });

    socket.on('viewer-ready', async ({ viewerSocketId }) => {
      if (!isSeller) return; 
      if (!localStreamRef.current) return;
      
      // Always reset the connection if Viewer requests again (breaks deadlock)
      if (peersRef.current[viewerSocketId]) {
         peersRef.current[viewerSocketId].close();
      }
      const peer = new window.RTCPeerConnection(rtcConfig);
      peersRef.current[viewerSocketId] = peer;
      
      localStreamRef.current.getTracks().forEach(track => {
         peer.addTrack(track, localStreamRef.current);
      });
      
      peer.onicecandidate = (event) => {
         if (event.candidate) {
            socket.emit('webrtc-ice-candidate', { to: viewerSocketId, candidate: event.candidate });
         }
      };
      
      try {
         const offer = await peer.createOffer();
         await peer.setLocalDescription(offer);
         socket.emit('webrtc-offer', { to: viewerSocketId, sdp: peer.localDescription });
      } catch (err) { }
    });

    socket.on('webrtc-offer', async ({ sdp, from }) => {
       setWebrtcStatus("Đang đàm phán P2P...");
       if (peersRef.current[from]) {
           peersRef.current[from].close();
       }
       const peer = new window.RTCPeerConnection(rtcConfig);
       peersRef.current[from] = peer;
       
       peer.onicecandidate = (event) => {
           if (event.candidate) socket.emit('webrtc-ice-candidate', { to: from, candidate: event.candidate });
       };
       
       peer.ontrack = (event) => {
           setWebrtcStatus("Đang load video...");
           if (videoRef.current) {
               videoRef.current.srcObject = event.streams[0] || new MediaStream([event.track]);
               const playPromise = videoRef.current.play();
               if (playPromise !== undefined) {
                   playPromise.then(() => setWebrtcStatus("")).catch(error => {
                       setWebrtcStatus("Video bị chặn phát, ấn nút xanh để xem.");
                       setShowPlayButton(true);
                   });
               }
           }
       };

       peer.onconnectionstatechange = () => {
           if (peer.connectionState === 'connected') setWebrtcStatus("");
           else if (peer.connectionState === 'failed') setWebrtcStatus("Lỗi kết nối P2P mạng");
       };
       
       try {
           await peer.setRemoteDescription(new window.RTCSessionDescription(sdp));
           
           if (iceCandidatesQueue.current[from]) {
               for (const cand of iceCandidatesQueue.current[from]) {
                   try { await peer.addIceCandidate(new window.RTCIceCandidate(cand)); } catch(e) {}
               }
               iceCandidatesQueue.current[from] = [];
           }

           const answer = await peer.createAnswer();
           await peer.setLocalDescription(answer);
           socket.emit('webrtc-answer', { to: from, sdp: peer.localDescription });
       } catch (err) {
           setWebrtcStatus("Lỗi giao thức WebRTC: " + err.message);
       }
    });

    socket.on('webrtc-answer', async ({ sdp, from }) => {
       const peer = peersRef.current[from];
       if (peer) {
           try { 
               await peer.setRemoteDescription(new window.RTCSessionDescription(sdp)); 
               if (iceCandidatesQueue.current[from]) {
                   for (const cand of iceCandidatesQueue.current[from]) {
                       try { await peer.addIceCandidate(new window.RTCIceCandidate(cand)); } catch(e) {}
                   }
                   iceCandidatesQueue.current[from] = [];
               }
           } catch(err) {}
       }
    });

    socket.on('webrtc-ice-candidate', async ({ candidate, from }) => {
       const peer = peersRef.current[from];
       if (peer && peer.remoteDescription) {
           try { await peer.addIceCandidate(new window.RTCIceCandidate(candidate)); } catch(err) {}
       } else {
           if (!iceCandidatesQueue.current[from]) iceCandidatesQueue.current[from] = [];
           iceCandidatesQueue.current[from].push(candidate);
       }
    });

    return () => {
       socket.off('seller-started');
       socket.off('viewer-ready');
       socket.off('webrtc-offer');
       socket.off('webrtc-answer');
       socket.off('webrtc-ice-candidate');
    };
  }, [isSeller, streamId]);

  // Camera Access for Seller
  useEffect(() => {
     if (isSeller) {
         const initMedia = async () => {
             try {
                 const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                 localStreamRef.current = stream;
                 if (videoRef.current) videoRef.current.srcObject = stream;
                 socket.emit('seller-started', { streamId });
             } catch (err) {
                 console.warn('Cannot access both camera and mic, trying video only...', err);
                 try {
                     const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                     localStreamRef.current = stream;
                     if (videoRef.current) videoRef.current.srcObject = stream;
                     socket.emit('seller-started', { streamId });
                 } catch (err2) {
                     console.error('Cannot access camera at all:', err2);
                     let errorMsg = err2.name === 'NotAllowedError' ? 'Trình duyệt đã chặn quyền truy cập Webcam/Mic.' 
                                  : err2.name === 'NotFoundError' ? 'Không tìm thấy Webcam trên thiết bị.' 
                                  : err2.message;
                     showAlert(`Lỗi truy cập camera: ${errorMsg}`, 'Lỗi', 'error');
                 }
             }
         };
         initMedia();
     }
     
     return () => {
         if (localStreamRef.current) {
             localStreamRef.current.getTracks().forEach(track => track.stop());
         }
         Object.values(peersRef.current).forEach(peer => peer.close());
         peersRef.current = {};
     };
  }, [isSeller, streamId]);

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;

    // Simulate user from localStorage as before
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : { id: 'guest', name: 'Khách' };

    socket.emit('send-message', {
      streamId,
      userId: user.id || user._id || 'guest',
      userName: user.name || 'Khách',
      message: chatInput.trim(),
    });
    setChatInput('');
  };

  const endStream = async () => {
    const isConf = await showConfirm('Bạn có chắc chắn muốn kết thúc phiên Livestream này không?', 'Kết thúc Live');
    if (!isConf) return;

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/livestreams/${streamId}/end`, {
            method: 'PATCH',
            headers: {
                'Authorization': token
            }
        });
        if (!res.ok) throw new Error('Không thể kết thúc livestream');
        showAlert('Phiên Livestream đã kết thúc thành công', 'Thông báo', 'success');
        navigate('/seller-dashboard');
    } catch (err) {
        showAlert(err.message, 'Lỗi', 'warning');
    }
  };

  const addToCart = (productId) => {
    if (!localStorage.getItem('token')) {
        showAlert('Vui lòng đăng nhập để mua hàng!', 'Thông báo', 'warning');
        navigate('/login');
        return;
    }
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    cart.push(productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    showAlert('Đã thêm sản phẩm vào giỏ hàng!', 'Thành công', 'success');
  };

  if (!streamData) return <div className="flex h-screen items-center justify-center bg-gray-100 font-semibold text-gray-500">Đang tải thông tin phòng livestream...</div>;

  return (
    <div className="container mx-auto p-4 min-h-screen">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="col-span-1 md:col-span-2 flex flex-col gap-6">
          {/* Video Section */}
          <div className="bg-white border border-gray-100 p-2 rounded-xl shadow-lg">
            <div className="aspect-video w-full bg-gray-900 flex items-center justify-center rounded-lg relative overflow-hidden">
               
               <div className="absolute inset-0 flex items-center justify-center text-gray-400 font-medium tracking-wider z-0">
                 [ {isSeller ? "Đang xử lý thiết bị của bạn..." : webrtcStatus} ]
               </div>
               
               <video ref={videoRef} autoPlay playsInline muted={isSeller} className="absolute inset-0 w-full h-full object-cover z-0"></video>

               {showPlayButton && (
                   <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                      <button 
                         onClick={() => {
                            if (videoRef.current) videoRef.current.play();
                            setShowPlayButton(false);
                         }}
                         className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2 animate-bounce"
                      >
                         ▶ Chạm để xem Livestream
                      </button>
                   </div>
               )}

               <div className="absolute top-4 left-4 flex gap-2 z-10">
                  <div className="bg-red-600 text-white text-[12px] font-bold px-3 py-1 rounded shadow-sm">LIVE</div>
                  <div className="bg-black/40 backdrop-blur-md text-white text-[12px] font-bold px-3 py-1 rounded flex items-center gap-2 border border-white/10">
                     <span className="w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                     {viewerCount} mắt xem
                  </div>
               </div>
               
               {/* End Stream Button for Seller */}
               {isSeller && (
                   <button 
                     onClick={endStream}
                     className="absolute top-4 right-4 bg-white/10 hover:bg-red-600 backdrop-blur-md text-white px-4 py-2 rounded-lg text-sm font-bold transition-all border border-white/20 shadow-xl z-10"
                   >
                      Kết thúc Livestream
                   </button>
               )}
            </div>
          </div>
          
          {/* Stream Info */}
          <div className="bg-white border border-gray-100 p-5 rounded-xl shadow-sm">
            <h2 className="text-2xl font-bold text-gray-900">{streamData.title}</h2>
            <p className="text-gray-600 mt-2 text-base">{streamData.description}</p>
          </div>

          {/* Products */}
          <div className="bg-white border border-gray-100 p-5 rounded-xl shadow-sm">
            <h3 className="font-semibold text-lg text-gray-900 border-b border-gray-100 pb-3 mb-4">Sản phẩm trong livestream</h3>
            <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
              {streamData.products && streamData.products.length > 0 ? streamData.products.map(p => (
                <div key={p._id} className="bg-white text-black rounded-lg shadow-sm hover:shadow-md overflow-hidden flex-shrink-0 w-48 transition-all hover:-translate-y-1 border border-gray-200 flex flex-col">
                  <img src={p.images?.[0] || 'https://via.placeholder.com/200'} className="w-full h-32 object-cover" alt={p.name} />
                  <div className="p-3 flex flex-col flex-1">
                    <p className="font-semibold text-sm line-clamp-2" title={p.name}>{p.name}</p>
                    <div className="mt-auto pt-2">
                      <p className="text-red-600 font-bold text-lg mb-2">{p.price?.toLocaleString()} đ</p>
                      <button onClick={() => addToCart(p._id)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-3 py-2 rounded-md transition-colors shadow-sm">
                        Thêm vào giỏ
                      </button>
                    </div>
                  </div>
                </div>
              )) : (
                 <p className="text-gray-400 italic">Livestream này không đính kèm sản phẩm nào.</p>
              )}
            </div>
          </div>
        </div>

        {/* Chat Section */}
        <div className="col-span-1 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col sticky top-4 h-[500px] md:h-[calc(100vh-180px)]">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 shrink-0 flex items-center justify-between">
              <h3 className="font-bold text-lg flex items-center gap-2">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                 </svg>
                 Trò chuyện trực tiếp
              </h3>
              <span className="bg-white/20 px-2 py-1 rounded text-xs font-medium">{viewerCount} người</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {messages.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-70">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                  </svg>
                  <span className="text-sm">Bắt đầu cuộc trò chuyện!</span>
               </div>
            ) : (
                messages.map((msg, idx) => {
                  const userStr = localStorage.getItem('user');
                  const currentUser = userStr ? JSON.parse(userStr) : null;
                  const isMe = currentUser && (currentUser.id === msg.userId || currentUser._id === msg.userId);
                  
                  return (
                  <div key={idx} className={`flex flex-col animate-fade-in-up ${isMe ? 'items-end' : 'items-start'}`}>
                    <span className="text-xs text-gray-500 font-medium mb-1 px-1">{msg.userName}</span>
                    <div className={`px-4 py-2 rounded-2xl max-w-[85%] text-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 shadow-sm rounded-bl-none'}`}>
                      {msg.message}
                    </div>
                  </div>
                )})
            )}
            <div ref={chatEndRef} />
          </div>
          
          <div className="p-4 md:pb-6 md:pr-16 bg-white border-t border-gray-100 shrink-0 relative">
             <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full p-1 pr-2 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                <input 
                  type="text" 
                  className="flex-1 bg-transparent px-4 py-2 outline-none text-sm w-full" 
                  placeholder="Nhập tin nhắn..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                />
                <button 
                  onClick={handleSendMessage} 
                  disabled={!chatInput.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white p-2 rounded-full transition-colors flex items-center justify-center w-8 h-8 shrink-0 relative z-10"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                  </svg>
                </button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LivestreamRoom;
