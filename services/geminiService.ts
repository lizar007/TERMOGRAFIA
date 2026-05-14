
import { GoogleGenAI, Type } from "@google/genai";
import { Severity } from "../types";
import { getCompanySettings } from "./storageService";

export interface AnalysisResult {
  title: string;
  description: string;
  possibleCause: string;
  recommendation: string;
  severity: Severity;
  temperatureMax?: number;
  temperatureRef?: number;
  emissivity?: number;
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
      model: 'gemini-2.0-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: `Analise esta imagem térmica industrial baseando-se nas normas Brasileiras ABNT NBR 16818, 15572 e 15763. 
            Identifique anomalias térmicas (ex: conexões frouxas, sobrecarga, desequilíbrio de fases). 
            Extraia um título objetivo, descrição técnica usando terminologia da NBR 15424, causa provável, recomendação de reparo e nível de severidade.
            Estime também valores técnicos verossímeis baseados no visual: Temperatura Máxima (estimada), Temperatura de Referência (estimada) e Emissividade sugerida para o material detectado.
            Responda APENAS com o JSON.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Título técnico conforme NBR 15424" },
            description: { type: Type.STRING, description: "Descrição detalhada da anomalia térmica" },
            possibleCause: { type: Type.STRING, description: "Causa provável do aquecimento" },
            recommendation: { type: Type.STRING, description: "Ação recomendada para correção técnica" },
            severity: { 
              type: Type.STRING, 
              enum: ["Baixa", "Média", "Alta", "Crítica"],
              description: "Nível de severidade da anomalia"
            },
            temperatureMax: { type: Type.NUMBER, description: "Temperatura máxima estimada no ponto quente" },
            temperatureRef: { type: Type.NUMBER, description: "Temperatura de referência estimada no ponto frio" },
            emissivity: { type: Type.NUMBER, description: "Emissividade sugerida para o material identificado (ex: 0.95)" }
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
