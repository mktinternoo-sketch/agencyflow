import { GoogleGenAI, Type } from "@google/genai";

let ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI | null {
  // Vite expõe variáveis via import.meta.env e exige prefixo VITE_
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY ?? '';

  if (!apiKey) {
    console.warn("VITE_GEMINI_API_KEY não configurada. IA desativada.");
    return null;
  }

  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }

  return ai;
}

export const summarizeWiki = async (wikiText: string) => {
  const aiClient = getAI();
  if (!aiClient) return "IA não configurada. Adicione VITE_GEMINI_API_KEY no .env.";

  try {
    const response = await aiClient.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Resuma o seguinte texto de uma wiki de cliente de agência de forma concisa e profissional:\n\n${wikiText}`,
      config: { temperature: 0.7 },
    });

    return response.text ?? "Não consegui gerar um resumo agora.";
  } catch (error) {
    console.error("Gemini summary error:", error);
    return "Falha ao gerar resumo da IA.";
  }
};

export const suggestTasks = async (clientName: string, description: string) => {
  const aiClient = getAI();
  if (!aiClient) return [];

  try {
    const response = await aiClient.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Com base nas informações do cliente ${clientName}: "${description}", sugira 3 tarefas importantes para uma agência criativa.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              priority: { type: Type.STRING },
            },
            required: ["title", "description", "priority"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini task suggestion error:", error);
    return [];
  }
};

export const chatWithAssistant = async (
  message: string,
  history: any[],
  context: string
) => {
  const aiClient = getAI();
  if (!aiClient) return "IA não configurada. Adicione VITE_GEMINI_API_KEY no .env.";

  try {
    const chat = aiClient.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: `Você é o AgencyOS AI, um assistente especializado em gestão de agências.
Você ajuda a equipe com tarefas, planejamento, redação e organização.
Contexto atual do workspace: ${context}
Responda sempre em Português do Brasil, de forma profissional, útil e concisa, como se estivesse no Notion.`,
      },
    });

    // Obs: você está recebendo history, mas ainda não está usando.
    // Se quiser, depois a gente conecta o histórico ao chat.
    const result = await chat.sendMessage({ message });
    return result.text ?? "Não consegui responder agora.";
  } catch (error) {
    console.error("Assistant chat error:", error);
    return "Desculpe, tive um problema ao processar sua solicitação. Pode tentar novamente?";
  }
};
