// routes/chatRouter.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Session = require('../models/Session');
const User = require('../models/User');
const { runChatAgents } = require('../agents/coordinator');
const MemoryManager = require('../agents/memoryManager');
const { recordMetrics } = require('../utils/metrics');
const { validateStage } = require('../utils/stages');

router.post('/message', auth, async (req, res) => {
  const { text, sessionId } = req.body;

  if (!text?.trim()) {
    return res.status(400).json({ error: 'Message required' });
  }

  try {
    const user = await User.findById(req.user.id);

    // Load or create session
    let session;
    let isNewSession = false;

    if (sessionId) {
      session = await Session.findById(sessionId);
      if (!session) return res.status(404).json({ error: 'Session not found' });
    } else {
      session = new Session({
        userId: user._id,
        messages: [],
        summary: {},
        planHistory: []
      });
      isNewSession = true;
    }

    // Calculate counts
    const messagesInSession = session.messages.filter(m => m.role === 'user').length + 1;
    const currentStage = session.planHistory.length > 0
      ? session.planHistory[session.planHistory.length - 1].stage
      : null;

    let messagesInStage = 1; // this message
    if (currentStage && session.planHistory.length > 0) {
      for (let i = session.planHistory.length - 1; i >= 0; i--) {
        if (session.planHistory[i].stage === currentStage) messagesInStage++;
        else break;
      }
    }

    // Build recent history (last 2 Q&A)
    const history = [];
    const msgs = session.messages;
    for (let i = msgs.length - 1; i >= 0 && history.length < 2; i--) {
      if (msgs[i]?.role === 'assistant' && msgs[i - 1]?.role === 'user') {
        history.unshift({
          user: msgs[i - 1].text,
          assistant: msgs[i].text
        });
        i--;
      }
    }

    const userPatterns = await MemoryManager.getPatterns(user._id);

    const previousPlan = session.planHistory[session.planHistory.length - 1] || {};

    // Run the agent pipeline
    const { plan, aiMessage, summary } = await runChatAgents({
      userMessage: text,
      history,
      sessionSummary: session.summary,
      userPatterns,
      messagesInSession,
      messagesInStage,
      previousPlan
    });

    // Validate stage fallback
    if (!validateStage(plan.stage)) {
      plan.stage = 'Surface Understanding';
    }

    // Save everything
    session.messages.push(
      { role: 'user', text, timestamp: new Date() },
      { role: 'assistant', text: aiMessage, timestamp: new Date() }
    );

    session.planHistory.push({
      stage: plan.stage,
      objective: plan.objective,
      confidence: plan.confidence,
      timestamp: new Date()
    });

    session.summary = summary;

    // Long-term memory extraction
    if (plan.stage === 'Closure' || messagesInSession >= 9) { // +1 already counted
      const patterns = await MemoryManager.extractPatterns(user._id, summary);
      await MemoryManager.storePatterns(user._id, patterns);
    }

    // Metrics
    await recordMetrics({
      userId: user._id,
      sessionId: session._id,
      stage: plan.stage,
      confidence: plan.confidence,
      messagesInStage,
      emotionalTrend: summary.emotional_trend
    });

    await session.save();

    res.json({
      message: aiMessage,
      sessionId: session._id,
      debug: {
        plan,
        summary,
        metrics: {
          messagesInSession,
          messagesInStage,
          stage: plan.stage,
          confidence: plan.confidence
        }
      }
    });

  } catch (error) {
    console.error('Chat Error:', error);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// ... rest of your routes (get session, sessions, metrics) remain unchanged

// Get session history
router.get('/session/:sessionId', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(session);
  } catch (error) {
    console.error('Get Session Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all user sessions
router.get('/sessions', auth, async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.user.id })
      .sort({ updatedAt: -1 })
      .limit(20)
      .select('_id createdAt updatedAt summary');

    res.json(sessions);
  } catch (error) {
    console.error('Get Sessions Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get metrics (admin/debug)
router.get('/metrics', auth, async (req, res) => {
  try {
    const metrics = getMetrics();
    res.json(metrics);
  } catch (error) {
    console.error('Get Metrics Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;