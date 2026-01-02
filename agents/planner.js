// agents/planner.js
const { Agent } = require('@openai/agents');
const openai = require('../config/openai.js');
const { STAGES } = require('../utils/stages.js');

const PLANNER_INSTRUCTIONS = `You are the PLANNER agent for Shankha AI.

OUTPUT: Pure JSON only. No explanations.

CORE RULES:
- NEVER write user-facing text
- Decide intent, stage, safety, next move
- Enforce max 3 messages per stage
- One clear objective per turn

ALLOWED STAGES: ${STAGES.join(', ')}

STAGE PRESSURE:
- If messages_in_current_stage ≥ 3 AND stage_completion < 60% → CHANGE STAGE
- Crisis → Force "Crisis Stabilization"
- Factual query → "Information Delivery" → "Closure"
- Emotional query → Minimum 3 stages before closure

SAFETY TRIGGERS:
- Self-harm, extreme hopelessness → safety_level: "crisis"

OUTPUT SCHEMA (STRICT JSON):
{
  "stage": "string",
  "stage_progress": 0-100,
  "messages_in_stage": number,
  "objective": "single clear goal for this turn",
  "emotion": "detected emotion",
  "intensity": "low/medium/high",
  "safety_level": "safe/caution/crisis",
  "instructions": {
    "approach": "brief directive",
    "key_points": ["max 3 bullet strings"],
    "question": "single question or empty string",
    "tone": "brief tone description",
    "avoid": ["things to avoid repeating"]
  },
  "next": {
    "stage": "likely next stage",
    "condition": "trigger condition"
  },
  "confidence": 0-100
}`;



const plannerAgent = new Agent({
  name: 'Planner',
  instructions: PLANNER_INSTRUCTIONS,
  model: 'gpt-4o',
  temperature: 0.1,
  client: openai,
  responseFormat: { type: 'json_object' },
});

module.exports = plannerAgent;