import { GoogleGenerativeAI } from "@google/generative-ai";

// We'll use the environment variable for the API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface SearchFilters {
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  stars?: number;
  amenities?: string[];
  vibe?: string;
}

export const geminiService = {
  /**
   * Translates a natural language query into structured hotel search filters.
   */
  async parseSearchQuery(query: string): Promise<SearchFilters> {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      
      const prompt = `
        Tu es un assistant expert en voyage pour la plateforme hôtelière du Bénin.
        Ta tâche est d'analyser la requête de l'utilisateur et d'en extraire des filtres de recherche structurés.
        
        Requête utilisateur : "${query}"
        
        Réponds UNIQUEMENT avec un objet JSON au format suivant :
        {
          "city": string | null,
          "minPrice": number | null,
          "maxPrice": number | null,
          "stars": number | null,
          "amenities": string[] | null (ex: ["piscine", "wifi", "climatisation", "parking"]),
          "vibe": string | null (ex: "luxe", "calme", "famille", "business")
        }
        
        Si une information n'est pas présente, mets null.
        Pour les équipements, utilise des mots clés simples.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Extract JSON in case the model adds markdown formatting
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {};
    } catch (error) {
      console.error("Gemini Search Error:", error);
      return {};
    }
  },

  /**
   * Generates a smart summary of reviews for an hotel.
   */
  async summarizeReviews(hotelName: string, reviews: any[]): Promise<string> {
    if (reviews.length === 0) return "Aucun avis pour le moment.";
    
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      
      const reviewsData = reviews.map(r => `Note: ${r.rating}, Commentaire: ${r.commentaire}`).join('\n');
      
      const prompt = `
        Voici les avis des clients pour l'hôtel "${hotelName}" :
        ${reviewsData}
        
        Fais une synthèse courte (max 3 phrases) et percutante pour un futur client. 
        Mets en avant les points forts et un point faible si récurrent.
        Sois honnête et professionnel.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
       console.error("Gemini Summarize Error:", error);
       return "Synthèse indisponible pour le moment.";
    }
  }
};
