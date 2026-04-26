import { GoogleGenAI, Type } from "@google/genai";

let genAI: GoogleGenAI | null = null;

function getGenAI() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Chưa cấu hình API Key cho Gemini. Vui lòng kiểm tra lại cài đặt.");
    }
    genAI = new GoogleGenAI({ apiKey });
  }
  return genAI;
}

export async function extractAnswersFromImage(base64Image: string, testCode: string) {
  try {
    const ai = getGenAI();
    const imageData = base64Image.split(",")[1] || base64Image;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: imageData,
            },
          },
          {
            text: `Extract multiple choice answers (1-16) for test code ${testCode}. 
Output JSON: {"answers": [{"q": 1, "a": "A"}, ...]}`
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  q: { type: Type.INTEGER },
                  a: { 
                    type: Type.STRING,
                    description: "Selected answer A, B, C, D or null"
                  },
                },
                required: ["q", "a"],
              },
            },
          },
          required: ["answers"],
        },
      },
    });

    const responseText = response.text || "{}";
    const data = JSON.parse(responseText);
    
    if (!data.answers || !Array.isArray(data.answers)) {
      throw new Error("Dữ liệu nhận diện không đúng định dạng. Vui lòng chụp lại ảnh.");
    }

    return data.answers.map((item: any) => ({
      question: item.q,
      choice: item.a
    }));
  } catch (error) {
    console.error("Gemini API Error details:", error);
    if (error instanceof Error) {
      if (error.message.includes("429") || error.message.includes("quota")) {
        throw new Error("Hệ thống AI đang quá tải. Vui lòng đợi 5-10 giây và thử lại.");
      }
      if (error.message.includes("API key not valid") || error.message.includes("403")) {
        throw new Error("Lỗi API Key: Vui lòng cấu hình lại GEMINI_API_KEY trong Settings.");
      }
      throw new Error(`Lỗi kết nối AI (${error.message}). Vui lòng chụp ảnh rõ hơn hoặc kiểm tra mạng.`);
    }
    throw new Error("Lỗi hệ thống: Không thể kết nối với AI Gemini. Vui lòng thử lại sau.");
  }
}
