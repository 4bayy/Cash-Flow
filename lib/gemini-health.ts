import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL;

export async function checkGeminiHealth() {

    if (!apiKey || !geminiModel) {
        return {
            available: false,
            status: "NOT_CONFIGURED",
            message: "Gemini API configuration is missing.",
        };
    }
    try {
        // ---------- AI ---------- 
        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY!,
        });
        //---------- Test actual model availability --------
        await ai.models.generateContent({
         model: geminiModel,
          contents: "Reply with OK only.",
          config: {
          maxOutputTokens: 5,
        },
    });

    return {
      available: true,
      status: "AVAILABLE",
      model: geminiModel,
      message: "Gemini model is available.",
    };
    } catch (error :any) {
      const status =
      error?.status ??
      error?.code ??
      error?.error?.code;
    return {
      available: false,
      status:
        status === 503
          ? "HIGH_DEMAND"
          : status === 429
          ? "RATE_LIMITED"
          : status === 401 || status === 403
          ? "AUTH_ERROR"
          : "UNAVAILABLE",
       model: geminiModel,
       message: error?.message ?? "Gemini is unavailable.",
      };
    }
}