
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
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
  const settings = await getCompanySettings();
  const apiKey = settings?.geminiApiKey || process.env.API_KEY;

  if (!apiKey) {
      throw new Error("Chave de API do Gemini não configurada. Por favor, adicione-a na tela de Ajustes -> Inteligência AI.");
  }

  // Se estivermos em produção (Hostinger), preferimos usar o proxy PHP para segurança e bypass de CORS
  const isProduction = window.location.hostname !== 'localhost' && !window.location.hostname.includes('run.app');
  
  if (isProduction) {
    try {
      const phpResponse = await fetch('/api/analyze.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: cleanBase64, apiKey })
      });
      
      if (phpResponse.ok) {
          const data = await phpResponse.json();
          // O proxy PHP retorna a estrutura bruta do Gemini
          const text = data.candidates[0].content.parts[0].text;
          const result = JSON.parse(text);
          return formatResult(result);
      }
    } catch (e) {
      console.warn("Falha ao usar proxy PHP, tentando conexão direta...", e);
    }
  }

  // Conexão Direta (Fallback ou Dev)
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } },
          {
            text: `Analise esta imagem térmica industrial baseando-se nas normas Brasileiras ABNT NBR 16818, 15572 e 15763. 
            Identifique anomalias térmicas. Extraia título, descrição técnica NBR 15424, causa provável, recomendação e severidade.
            Estime: Temperatura Máxima, Temperatura de Referência e Emissividade. Responda APENAS em JSON.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            possibleCause: { type: Type.STRING },
            recommendation: { type: Type.STRING },
            severity: { type: Type.STRING, enum: ["Baixa", "Média", "Alta", "Crítica"] },
            temperatureMax: { type: Type.NUMBER },
            temperatureRef: { type: Type.NUMBER },
            emissivity: { type: Type.NUMBER }
          },
          required: ["title", "description", "possibleCause", "recommendation", "severity"]
        }
      }
    });

    if (!response.text) throw new Error("Sem resposta da IA");
    return formatResult(JSON.parse(response.text));

  } catch (error: any) {
    console.error("Error analyzing image:", error);
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('400')) {
        throw new Error("Chave de API Inválida. Gere uma nova chave no Google AI Studio e cole em Ajustes.");
    }
    throw new Error("Falha na análise. Verifique sua Chave de API ou limite de uso.");
  }
};

const formatResult = (result: any): AnalysisResult => {
    let mappedSeverity = Severity.LOW;
    switch(result.severity) {
        case 'Média': mappedSeverity = Severity.MEDIUM; break;
        case 'Alta': mappedSeverity = Severity.HIGH; break;
        case 'Crítica': mappedSeverity = Severity.CRITICAL; break;
        default: mappedSeverity = Severity.LOW;
    }
    return { ...result, severity: mappedSeverity };
};
