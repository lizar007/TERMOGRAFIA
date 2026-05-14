
import { GoogleGenAI, Type } from "@google/genai";
import { Severity } from "../types";
import { getCompanySettings } from "./storageService";

export interface AnalysisResult {
  title: string;
  description: string;
  possibleCause: string;
  recommendation: string;
  severity: Severity;
}

export const analyzeThermalImage = async (base64Image: string): Promise<AnalysisResult> => {
  // Clean the base64 string if it contains the data URL prefix
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");

  // Determine API Key: Try settings first, then env var
  const settings = await getCompanySettings();
  const apiKey = settings?.geminiApiKey || process.env.API_KEY;

  if (!apiKey) {
      throw new Error("Chave de API do Gemini não configurada. Por favor, adicione-a na tela de Configurações.");
  }

  // Initialize client dynamically with the correct key
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: "Analise esta imagem térmica industrial. Identifique o problema (ex: superaquecimento em disjuntor, motor, conexão frouxa). Extraia um título curto, uma descrição técnica, causa provável, recomendação de reparo e nível de severidade. Responda APENAS com o JSON."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Título curto do problema identificado" },
            description: { type: Type.STRING, description: "Descrição detalhada da anomalia térmica" },
            possibleCause: { type: Type.STRING, description: "Causa provável do aquecimento" },
            recommendation: { type: Type.STRING, description: "Ação recomendada para correção" },
            severity: { 
              type: Type.STRING, 
              enum: ["Baixa", "Média", "Alta", "Crítica"],
              description: "Nível de severidade da anomalia"
            }
          },
          required: ["title", "description", "possibleCause", "recommendation", "severity"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    const result = JSON.parse(text);
    
    // Map string to Enum
    let mappedSeverity = Severity.LOW;
    switch(result.severity) {
        case 'Média': mappedSeverity = Severity.MEDIUM; break;
        case 'Alta': mappedSeverity = Severity.HIGH; break;
        case 'Crítica': mappedSeverity = Severity.CRITICAL; break;
        default: mappedSeverity = Severity.LOW;
    }

    return {
      ...result,
      severity: mappedSeverity
    };

  } catch (error) {
    console.error("Error analyzing image:", error);
    throw new Error("Falha na análise da imagem. Verifique sua Chave de API ou a conexão.");
  }
};
