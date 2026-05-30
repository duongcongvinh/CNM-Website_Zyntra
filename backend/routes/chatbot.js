const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');

let ai = null;
const getAI = () => {
    if (ai) return ai;
    if (process.env.GEMINI_API_KEY) {
        ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        return ai;
    }
    return null;
};

router.post('/ask', async (req, res) => {
    try {
        const { history } = req.body;
        
        if (!history || !Array.isArray(history) || history.length === 0) {
            // Để tương thích ngược hoặc nếu body bị sai
            return res.status(400).json({ error: 'History is required and must be an array' });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        const latestMessage = history[history.length - 1].parts[0].text.toLowerCase();

        if (!apiKey) {
            // Mock response if no API key is provided
            let reply = "Xin chào! Hiện tại hệ thống chưa được kết nối API AI, nên tôi chỉ có thể trả lời các câu hỏi cơ bản.";
            
            if (latestMessage.includes('chào') || latestMessage.includes('hello')) {
                reply = "Chào bạn! Tôi là trợ lý ảo AI của cửa hàng. Tôi có thể giúp bạn tìm kiếm sản phẩm hoặc tư vấn mua sắm nhé!";
            } else if (latestMessage.includes('giá') || latestMessage.includes('bao nhiêu')) {
                reply = "Giá của các sản phẩm tùy thuộc vào từng mặt hàng. Bạn vui lòng tìm kiếm trên mục Sản phẩm để xem chi tiết nhé!";
            } else if (latestMessage.includes('mua') || latestMessage.includes('đặt hàng')) {
                reply = "Để đặt hàng, bạn hãy thêm sản phẩm vào giỏ hàng và tiến hành thanh toán nhé. Nếu bạn là khách hàng mới, hãy đăng ký tài khoản trước.";
            } else if (latestMessage.includes('livestream') || latestMessage.includes('live')) {
                reply = "Bạn có thể xem các sự kiện mua sắm trực tiếp của người bán tại mục Livestream trên thanh Menu.";
            } else {
                 reply = "Xin lỗi, hiện tại tôi đang dùng cơ sở dữ liệu mẫu nên chưa hiểu ý bạn lắm. (LƯU Ý DÀNH CHO ADMIN: Vui lòng cấp GEMINI_API_KEY ở file backend/.env để tôi có thể suy nghĩ linh hoạt!)";
            }

            // Gắn mock delay để trông giống thật
            await new Promise(resolve => setTimeout(resolve, 800));
            return res.json({ text: reply });
        }

        // Initialize Google Gen AI only if key available
        const aiInstance = getAI();
        if (!aiInstance) {
            return res.json({ text: "API AI chưa được cấu hình đúng cách." });
        }

        const systemInstruction = `Bạn là một trợ lý ảo AI nhiệt tình, chuyên nghiệp cho sàn thương mại điện tử C2C và B2C Zyntra của chúng tôi.
Nhiệm vụ của bạn là tư vấn mua sắm, trả lời thắc mắc của người dùng về sản phẩm, giao hàng, đổi trả, livestream bán hàng.
Hãy trò chuyện thân thiện, dùng tiếng Việt chuẩn, và nếu khách hỏi ngoài lề (không liên quan e-commerce), hãy khéo léo dẫn dắt họ quay lại việc mua sắm. Tên bạn là "Trợ Lý Ảo".`;

        const response = await aiInstance.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: history,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.7
            }
        });

        const text = response.text;
        res.json({ text });
    } catch (error) {
        console.error('Chatbot API Error:', error);
        
        if (error.status === 503) {
            return res.status(503).json({ error: 'Hệ thống AI đang quá tải lượt truy cập. Vui lòng thử lại sau.' });
        }
        
        res.status(500).json({ error: 'Failed to fetch response. Vui lòng kiểm tra lại quá trình kết nối API.' });
    }
});

module.exports = router;
