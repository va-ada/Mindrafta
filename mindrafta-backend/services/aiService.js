/**
 * Low-level Gemini & OpenAI HTTP shims.
 *
 * These are only called by AIDispatcher when the cloud tier is selected.
 * The dispatcher already validated that a key exists; here we just send
 * the request and surface any error verbatim so the dispatcher can decide
 * whether to fall through to the local tier.
 */

const axios = require('axios');

const getGeminiKey = () => process.env.YOUR_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
const getOpenAIKey = () => process.env.YOUR_OPENAI_API_KEY || process.env.OPENAI_API_KEY;

const callGemini = async (prompt, config = {}) => {
  const apiKey = getGeminiKey();
  if (!apiKey) throw new Error('Gemini API key is not configured.');
  const temperature = config.temperature ?? 0.7;
  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature }
    },
    { headers: { 'Content-Type': 'application/json' }, timeout: 30000 }
  );
  return response.data.candidates?.[0]?.content?.parts?.[0]?.text || '';
};

const callOpenAI = async (prompt, config = {}) => {
  const apiKey = getOpenAIKey();
  if (!apiKey) throw new Error('OpenAI API key is not configured.');
  const temperature = config.temperature ?? 0.7;
  const model = config.model || 'gpt-4o-mini';
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    }
  );
  return response.data.choices?.[0]?.message?.content || '';
};

module.exports = { callGemini, callOpenAI, getGeminiKey, getOpenAIKey };
