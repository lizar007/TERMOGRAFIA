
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
      // Tenta caminho relativo e absoluto para lidar com diferentes roteamentos no Hostinger
      const phpUrl = window.location.origin + '/api/analyze.php';
      const phpResponse = await fetch(phpUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: cleanBase64, apiKey })
      });
      
      if (phpResponse.ok) {
          const data = await phpResponse.json();
          
          if (data.error) {
              if (data.error.includes('429') || data.error.toLowerCase().includes('quota')) {
                  throw new Error("Limite de cota do Google AI Studio atingido. Aguarde alguns minutos ou use outra chave.");
              }
              throw new Error(data.error);
          }

          if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
              const text = data.candidates[0].content.parts[0].text;
              const result = JSON.parse(text);
              return formatResult(result);
          }
      } else if (phpResponse.status === 404) {
          console.error("Arquivo /api/analyze.php não encontrado no servidor.");
      }
    } catch (e: any) {
      console.warn("Falha ao usar proxy PHP:", e.message);
      if (e.message.includes("Limite de cota")) throw e;
    }
  }

  // Conexão Direta (Fallback ou Dev)
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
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
    const errorMsg = error.message || String(error);
    
    if (errorMsg.includes('429') || errorMsg.toLowerCase().includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
        throw new Error("Limite de cota excedido (Quota Exceeded). O Google permite poucas análises por minuto na versão gratuita. Aguarde um instante.");
    }
    
    if (errorMsg.includes('API_KEY_INVALID') || errorMsg.includes('400')) {
        throw new Error("Chave de API Inválida. Verifique em Ajustes se a chave está correta.");
    }
    
    throw new Error("Falha na análise: " + errorMsg);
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
