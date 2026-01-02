// agents/coordinator.js
const { run } = require('@openai/agents');
const plannerAgent = require('./planner');
const responderAgent = require('./responder');
const summarizerAgent = require('./summarizer');

async function runChatAgents({
  userMessage,
  history,                    // last 2 Q&A pairs (array of {user: string, assistant: string})
  sessionSummary,             // previous summary object (or {})
  userPatterns,               // long-term patterns (or {})
  messagesInSession,          // total user messages in session (including current one)
  messagesInStage,            // messages in current stage (before this turn)
  previousPlan,               // previous planner output (or {})
}) {
  try {
    // 1. Planner Agent – input is a JSON string of all context
    const plannerInput = JSON.stringify({
      user_current_query: userMessage,
      last_2_qa: history || [],
      session_conversation_summary: sessionSummary || {},
      user_profile: userPatterns || {},
      messages_in_current_session: messagesInSession,
      total_previous_sessions: 0, // you can enhance this if you track it separately
      previous_planner_output: previousPlan || {}
    });

    const plannerResult = await run(plannerAgent, plannerInput);
    console.log('Planner Result:', plannerResult);
    const plan = JSON.parse(plannerResult.finalOutput); // Planner returns strict JSON

    // 2. Responder Agent – we pass the full plan + user message as a single string prompt
    const responderInput = `PLANNER FULL OUTPUT (follow exactly):\n${JSON.stringify(plan, null, 2)}

User's latest message: ${userMessage}

Remember: Output ONLY the user-facing message in Shri Krishna's voice. No JSON, no explanations.`;

    const responderResult = await run(responderAgent, responderInput);
    const aiMessage = responderResult.finalOutput.trim(); // Responder returns pure text

    // 3. Summarizer Agent – input is JSON of latest messages + previous summary
    const summarizerInput = JSON.stringify({
      latest_user_message: userMessage,
      latest_ai_message: aiMessage,
      previous_summary: sessionSummary || {}
    });

    const summarizerResult = await run(summarizerAgent, summarizerInput);
    console.log('Summarizer Result:', summarizerResult);
    const newSummary = JSON.parse(summarizerResult.finalOutput); // Summarizer returns strict JSON

    return {
      plan,
      aiMessage,
      summary: newSummary,
    };
  } catch (error) {
    console.error('Coordinator Error:', error);
    throw error; // Let the route handler catch and respond with 500
  }
}

module.exports = { runChatAgents };