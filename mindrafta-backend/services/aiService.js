const axios = require('axios');

const GEMINI_API_KEY = process.env.YOUR_GEMINI_API_KEY;
const OPENAI_API_KEY = process.env.YOUR_OPENAI_API_KEY;

// Helper function to call Gemini API
const callGemini = async (prompt, config = {}) => {
  try {
    const temperature = config.temperature || 0.7;
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: temperature
        }
      },
      { headers: { 'Content-Type': 'application/json' } }
    );
    return response.data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error('Error calling Gemini API:', error.response ? error.response.data : error.message);
    throw new Error('Failed to get a response from Gemini.');
  }
};

// Helper function to call OpenAI API
const callOpenAI = async (prompt, config = {}) => {
  try {
    const temperature = config.temperature || 0.7;
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: temperature
      },
      { headers: { 'Authorization': `Bearer ${OPENAI_API_KEY}` } }
    );
    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling OpenAI API:', error.response ? error.response.data : error.message);
    throw new Error('Failed to get a response from OpenAI.');
  }
};

module.exports = {
  callGemini,
  callOpenAI
};