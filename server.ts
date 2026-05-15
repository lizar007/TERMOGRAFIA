import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.post("/api/analyze", async (req, res) => {
    try {
      const { image, apiKey } = req.body;
      
      if (!image) {
        return res.status(400).json({ error: "Nenhuma imagem fornecida" });
      }

      // Use the provided key or the environment one
      const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;
      
      if (!effectiveApiKey) {
        return res.status(400).json({ error: "Chave de API não configurada" });
      }

      const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            { inlineData: { mimeType: "image/jpeg", data: image } },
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

      if (!response.text) {
        throw new Error("Sem resposta da IA");
      }

      res.json(JSON.parse(response.text));

    } catch (error: any) {
      console.error("Erro na análise:", error);
      res.status(500).json({ 
        error: error.message || "Erro interno no servidor de análise",
        details: error
      });
    }
  });

  app.post("/api/summarize", async (req, res) => {
    try {
      const { items, apiKey } = req.body;
      
      const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;
      if (!effectiveApiKey) {
        return res.status(400).json({ error: "Chave de API não configurada" });
      }

      const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            text: `Com base nestes pontos de inspeção termográfica, escreva um resumo técnico profissional para o laudo final. 
            O resumo deve ser formal, destacar os principais riscos encontrados e dar uma conclusão geral sobre a confiabilidade do sistema inspecionado.
            Responda em português brasileiro e seja conciso porém completo.
            
            PONTOS DE INSPEÇÃO:
            ${items}`
          }
        ]
      });

      res.json({ summary: response.text });

    } catch (error: any) {
      console.error("Erro na sumarização:", error);
      res.status(500).json({ error: error.message || "Erro ao gerar resumo" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

startServer();
