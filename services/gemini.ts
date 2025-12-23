
// @google/genai guidelines: Always use const ai = new GoogleGenAI({apiKey: process.env.API_KEY});
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { BirthData, LunarDate } from "../types";

const getAIClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getInterpretation = async (
  data: BirthData, 
  lunar: LunarDate, 
  isLunarInput: boolean, 
  focus: string[] = ['Sự nghiệp', 'Tình duyên', 'Sức khỏe']
) => {
  const ai = getAIClient();
  const prompt = `
    Hãy phân tích lá số Bát Tự (Tứ Trụ) và Tử Vi chuyên sâu cho ${data.name} (${data.gender}).
    Ngày sinh dương: ${data.day}/${data.month}/${data.year} lúc ${data.hour}:${data.minute}.
    Ngày sinh âm: ${lunar.day}/${lunar.month}/${lunar.year}.
    Can Chi: Năm ${lunar.canChiYear}, Tháng ${lunar.canChiMonth}, Ngày ${lunar.canChiDay}, Giờ ${lunar.canChiHour}.
    
    Cấu trúc bài luận (Yêu cầu định dạng sinh động, emoji, markdown):
    1. 🌌 Tổng quan Bản Mệnh: Mệnh chủ, cục thế, ưu nhược điểm.
    2. 📜 Luận giải Bát Tự chi tiết: Sự phối hợp Can-Chi, Thần sát.
    3. ⚖️ Phân tích theo trọng tâm: Luận sâu về ${focus.join(', ')}.
    4. 🔮 Dự đoán Tương lai (Tiểu hạn & Đại hạn): Dự đoán xu hướng 3-5 năm tới, đặc biệt năm 2026-2027.
    5. 🧭 Lời khuyên Phong thủy & Cải mệnh: Hành động thực tế để hóa giải hung tinh, tăng cường cát khí.
    
    Định dạng Markdown sinh động, emoji, không dùng **, ---.
  `;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "🔮 Thiên cơ đang bị che khuất. Vui lòng thử lại sau. Bạn đã cúng giường cho thầy Gemini API chưa";
  }
};

export const askOracle = async (data: BirthData, question: string, interpretationContext: string) => {
  const ai = getAIClient();
  const prompt = `Bạn là bậc thầy Huyền học. Dựa trên lá số ${data.name} và bối cảnh: ${interpretationContext.substring(0, 500)}. Trả lời câu hỏi: "${question}". Ngắn gọn, súc tích, emoji, xuống dòng rõ ràng, không dùng ** hay #.`;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "🔮 Thần quẻ đang nghỉ ngơi, hãy hỏi lại vào lúc khác.";
  }
};

export const analyzeDayDetails = async (d: number, m: number, y: number, lunarDay: number, lunarMonth: number, zodiac: string) => {
  const ai = getAIClient();
  const prompt = `Phân tích ngày ${d}/${m}/${y} (Âm ${lunarDay}/${lunarMonth}), cung ${zodiac}.
  Yêu cầu trả về JSON gồm:
  - hungCat: Phân tích hung cát ngắn gọn (1 câu).
  - phongThuy: 1 mẹo phong thủy hành động cụ thể.
  - tho: 1 bài thơ 4 câu (tứ tuyệt) huyền học, gieo vần. Sử dụng ký tự xuống dòng (\\n) giữa các câu để tạo định dạng thơ chuẩn.
  - zodiacInsight: 1 câu nhận định về vận may của cung hoàng đạo này trong ngày.`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hungCat: { type: Type.STRING },
            phongThuy: { type: Type.STRING },
            tho: { type: Type.STRING },
            zodiacInsight: { type: Type.STRING }
          },
          required: ["hungCat", "phongThuy", "tho", "zodiacInsight"]
        }
      }
    });
    return JSON.parse(response.text);
  } catch (e) {
    return {
      hungCat: "Ngày lành tháng tốt, vạn sự hanh thông.",
      phongThuy: "Nên mang theo vật phẩm màu vàng để tăng cát khí.",
      tho: "Trăng thanh sao sáng chiếu soi đường\nMệnh vững tâm an chẳng ngại ngùng\nNhân hòa đức độ xây nền móng\nPhúc lộc tràn trề tựa biển đông.",
      zodiacInsight: "Một ngày tràn đầy năng lượng sáng tạo."
    };
  }
};

export const generateSpeech = async (text: string) => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Hãy đọc đoạn văn sau bằng giọng NAM thong thả, mang phong thái bậc thầy chiêm tinh: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Enceladus' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    return null;
  }
};
