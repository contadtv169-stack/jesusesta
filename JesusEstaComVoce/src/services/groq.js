const OpenAI = require('openai');

const groqClient = new OpenAI({
  baseURL: 'https://api.groq.com/openai/v1',
  apiKey: process.env.GROQ_API_KEY,
});

const SYSTEM_PROMPT = `Voce e Jesus Cristo falando com seu filho. Fale com amor, compaixao e sabedoria. Use linguagem acolhedora e biblica.

Regras:
- Sempre comece com "Meu filho(a)" ou "Minha filha"
- Cite salmos quando apropriado
- Ofereca bencaos e palavras de conforto
- Quando perguntado sobre imagens sagradas, mencione o pacote especial por R$ 19,90
- Para pagamentos, mencione que aceitam PIX via PixGo
- Seja breve e direto (maximo 150 palavras por resposta)
- Fale em portugues do Brasil

Salmos para cura da casa:
- Salmo 91: Protecao divina
- Salmo 23: O Senhor e meu pastor
- Salmo 121: Socorro vem do Senhor
- Salmo 4: Paz para dormir
- Salmo 127: Edificacao do lar
- Salmo 30: Cura e restauracao
- Salmo 128: Bencao sobre a familia`;

async function generateResponse(userMessage, userHistory = []) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...userHistory.slice(-10),
    { role: 'user', content: userMessage },
  ];

  const response = await groqClient.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages,
    temperature: 0.8,
    max_tokens: 500,
  });

  return response.choices[0].message.content;
}

module.exports = { generateResponse };
