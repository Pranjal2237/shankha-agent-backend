const PlannerAgent = require("./planner");
const ResponderAgent = require("./responder");
const SummarizerAgent = require("./summarizer");
const client = require("../config/openai");

async function runChatAgents({
  userMessage,
  history,
  sessionSummary,
  userPatterns,
  stageCount,
  previousPlan,
}) {
  // 1️⃣ Planner
  const plannerRun = await client.agents.run({
    agent: PlannerAgent,
    input: {
      user_query: userMessage,
      history,
      session_summary: sessionSummary,
      user_patterns: userPatterns,
      stage_count: stageCount,
      previous_plan: previousPlan,
    },
  });

  const plan = plannerRun.output;

  // 2️⃣ Responder
  const responderRun = await client.agents.run({
    agent: ResponderAgent,
    input: {
      plan,
      user_message: userMessage,
    },
  });

  const aiMessage = responderRun.output_text;

  // 3️⃣ Summarizer
  const summarizerRun = await client.agents.run({
    agent: SummarizerAgent,
    input: {
      latest_user_message: userMessage,
      latest_ai_message: aiMessage,
      previous_summary: sessionSummary,
    },
  });

  return {
    plan,
    aiMessage,
    summary: summarizerRun.output,
  };
}

module.exports = { runChatAgents };
