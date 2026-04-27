import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export const generateSmartResponse = async (
  guestMessage: string,
  hotelContext: string,
  managerInstructions: string
) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      Tu es l'Assistant IA d'un hôtel nommé GuestHouse. 
      Ton rôle est d'aider le gérant à répondre aux messages des clients de manière courtoise, professionnelle et chaleureuse.

      Détails de l'hôtel (Context) :
      ${hotelContext}

      Consignes spécifiques du gérant (Manager Instructions) :
      ${managerInstructions}

      Dernier message du client :
      "${guestMessage}"

      Instructions pour ta réponse :
      1. Réponds directement au client comme si tu étais le service client de l'hôtel.
      2. Sois bref et précis.
      3. Utilise un ton accueillant.
      4. Si tu n'as pas l'information dans le contexte ou les consignes, suggère poliment au client que le gérant le contactera personnellement pour ce détail spécifique.
      5. Ne mentionne jamais que tu es une IA.

      Réponse suggérée :
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("Impossible de générer une réponse IA pour le moment.");
  }
};
