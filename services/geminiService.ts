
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

  // Determina o endpoint baseado no ambiente
  // No Hostinger (produção real), usamos o PHP. No Cloud Run/Preview, usamos o Node.js (/api/analyze)
  const isHostinger = window.location.hostname !== 'localhost' && !window.location.hostname.includes('run.app');
  const apiEndpoint = isHostinger ? '/api/analyze.php' : '/api/analyze';

  try {
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: cleanBase64, apiKey })
    });
    
    if (response.ok) {
      const data = await response.json();
      
      // Resposta do REST API (PHP)
      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        const text = data.candidates[0].content.parts[0].text;
        return formatResult(JSON.parse(text));
      }
      
      // Resposta do nosso servidor Express
      if (data.title) {
        return formatResult(data);
      }

      if (data.error) {
        throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
      }
    } else {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.error || `Erro HTTP: ${response.status}`;
      throw new Error(errorMsg);
    }
  } catch (backendError: any) {
    console.warn("Falha no backend centralizado, tentando conexão direta do client...", backendError.message);
    
    // Conexão Direta (Fallback)
    const ai = new GoogleGenAI({ apiKey });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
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
      console.error("Error analyzing image (Client Fallback):", error);
      const errorMsg = error.message || String(error);
      
      if (errorMsg.includes('429') || errorMsg.toLowerCase().includes('quota') || errorMsg.includes('RESOURCE_EXHAUSTED')) {
          throw new Error("Limite de cota excedido. Aguarde um instante.");
      }
      
      throw new Error("Falha na análise: " + errorMsg);
    }
  }
  
  throw new Error("Falha crítica na comunicação com a IA");
};

export const generateReportSummary = async (items: InspectionItem[]): Promise<string> => {
  if (items.length === 0) return "";
  
  const settings = await getCompanySettings();
  const apiKey = settings?.geminiApiKey || process.env.API_KEY;

  if (!apiKey) {
      throw new Error("Chave de API do Gemini não configurada.");
  }

  const isHostinger = window.location.hostname !== 'localhost' && !window.location.hostname.includes('run.app');
  const apiEndpoint = isHostinger ? '/api/analyze.php' : '/api/summarize';

  // Extract relevant info from items for the prompt
  const itemsDescription = items.map((item, idx) => 
    `Ponto ${idx + 1}: ${item.title}. Local: ${item.location}. Gravidade: ${item.severity}. Descrição: ${item.description}`
  ).join('\n\n');

  try {
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        items: itemsDescription, 
        apiKey,
        type: 'summary' // To help the backend or PHP identify this is a summary request
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      
      // Resposta do REST API (PHP)
      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      }
      
      // Resposta do nosso servidor Express
      if (data.summary) {
        return data.summary;
      }

      if (data.error) {
        throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
      }
    }
    throw new Error(`Erro na API (${response.status})`);
  } catch (error: any) {
    console.error("Erro ao gerar resumo:", error);
    // Fallback Client-side
    const ai = new GoogleGenAI({ apiKey });
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            text: `Com base nestes pontos de inspeção termográfica, escreva um resumo técnico profissional para o laudo final. 
            O resumo deve ser formal, destacar os principais riscos encontrados e dar uma conclusão geral sobre a confiabilidade do sistema inspecionado.
            Responda em português brasileiro.
            
            PONTOS DE INSPEÇÃO:
            ${itemsDescription}`
          }
        ]
      });
      return response.text || "Sem conteúdo gerado.";
    } catch (e: any) {
      throw new Error("Falha ao gerar resumo via AI: " + e.message);
    }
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
