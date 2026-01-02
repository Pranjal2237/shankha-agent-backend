const metrics = {
  sessions: [],
  stages: {},
  emotions: {}
};

async function recordMetrics(data) {
  const { userId, sessionId, stage, confidence, messagesInStage, emotionalTrend } = data;

  // Record session metric
  metrics.sessions.push({
    userId: userId.toString(),
    sessionId: sessionId.toString(),
    timestamp: new Date(),
    stage,
    confidence,
    messagesInStage,
    emotionalTrend
  });

  // Track stage metrics
  if (!metrics.stages[stage]) {
    metrics.stages[stage] = {
      count: 0,
      avgConfidence: 0,
      avgMessages: 0
    };
  }

  metrics.stages[stage].count++;
  metrics.stages[stage].avgConfidence = 
    (metrics.stages[stage].avgConfidence * (metrics.stages[stage].count - 1) + confidence) / 
    metrics.stages[stage].count;
  metrics.stages[stage].avgMessages = 
    (metrics.stages[stage].avgMessages * (metrics.stages[stage].count - 1) + messagesInStage) / 
    metrics.stages[stage].count;

  // Track emotional trends
  if (emotionalTrend) {
    if (!metrics.emotions[emotionalTrend]) {
      metrics.emotions[emotionalTrend] = 0;
    }
    metrics.emotions[emotionalTrend]++;
  }

  // Keep only last 1000 sessions in memory
  if (metrics.sessions.length > 1000) {
    metrics.sessions = metrics.sessions.slice(-1000);
  }
}

function getMetrics() {
  return {
    totalSessions: metrics.sessions.length,
    stageMetrics: metrics.stages,
    emotionalTrends: metrics.emotions,
    recentSessions: metrics.sessions.slice(-10)
  };
}

module.exports = { recordMetrics, getMetrics };