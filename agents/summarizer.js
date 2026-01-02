// agents/summarizer.js
const { Agent } = require('@openai/agents');
const openai = require('../config/openai.js');

const SUMMARIZER_INSTRUCTIONS = `You are the Summarizer Agent in Shankha AI.

Your ONLY job: Maintain an evolving concise summary of the conversation.

OUTPUT: Strict JSON only.

SCHEMA:
{
  "conversation_summary": "3-5 line summary of session so far",
  "topics": {
    "topic_name": {
      "status": "active/resolved/inactive",
      "user_intent": "what user wants",
      "ai_approach": "how AI is handling",
      "progress": 0-100
    }
  },
  "key_user_details": ["new facts from latest message"],
  "key_ai_statements": ["important commitments/guidance given"],
  "story_shloka_usage": ["stories or shlokas already used"],
  "dominant_emotion": "current primary emotion",
  "emotional_trend": "improving/worsening/stable/unclear"
}

RULES:
- Be factual, no interpretation
- Only add NEW information
- Track all stories/shlokas to avoid repetition`;



const summarizerAgent = new Agent({
  name: 'Summarizer',
  instructions: SUMMARIZER_INSTRUCTIONS,
  model: 'gpt-4o',
  temperature: 0,
  client: openai,
  responseFormat: { type: 'json_object' },
});

module.exports = summarizerAgent;