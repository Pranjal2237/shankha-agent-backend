const Memory = require('../models/Memory');

class MemoryManager {
  // Extract patterns (no raw messages)
  static async extractPatterns(userId, sessionSummary) {
    const patterns = {
      emotional: [],
      behavioral: [],
      preferences: [],
      triggers: []
    };

    // Emotional patterns
    if (sessionSummary.dominant_emotion && sessionSummary.dominant_emotion !== 'neutral') {
      patterns.emotional.push({
        pattern: sessionSummary.dominant_emotion,
        frequency: 1,
        lastSeen: new Date()
      });
    }

    // Behavioral patterns (from emotional_trend)
    if (sessionSummary.emotional_trend === 'worsening') {
      const topic = sessionSummary.topics ? Object.keys(sessionSummary.topics)[0] : 'unknown';
      patterns.behavioral.push({
        pattern: 'struggles_with_resolution',
        context: topic,
        frequency: 1,
        lastSeen: new Date()
      });
    } else if (sessionSummary.emotional_trend === 'improving') {
      patterns.behavioral.push({
        pattern: 'responds_well_to_guidance',
        context: 'general',
        frequency: 1,
        lastSeen: new Date()
      });
    }

    // Preferences from AI approach
    if (sessionSummary.topics) {
      for (const [topic, data] of Object.entries(sessionSummary.topics)) {
        if (data.progress > 70 && data.ai_approach) {
          patterns.preferences.push({
            pattern: `effective_approach: ${data.ai_approach}`,
            context: topic,
            frequency: 1,
            lastSeen: new Date()
          });
        }
      }
    }

    return patterns;
  }

  // Store patterns (NEVER store raw messages)
  static async storePatterns(userId, patterns) {
    try {
      let memory = await Memory.findOne({ userId });
      
      if (!memory) {
        memory = new Memory({ userId, patterns });
      } else {
        // Merge patterns intelligently
        for (const [key, values] of Object.entries(patterns)) {
          if (!memory.patterns[key]) memory.patterns[key] = [];
          
          // Add new patterns
          for (const newPattern of values) {
            const existing = memory.patterns[key].find(p => p.pattern === newPattern.pattern);
            if (existing) {
              existing.frequency++;
              existing.lastSeen = new Date();
            } else {
              memory.patterns[key].push(newPattern);
            }
          }
          
          // Keep only recent patterns (last 10 per category)
          if (memory.patterns[key].length > 10) {
            memory.patterns[key].sort((a, b) => b.lastSeen - a.lastSeen);
            memory.patterns[key] = memory.patterns[key].slice(0, 10);
          }
        }
      }

      await memory.save();
      return memory;
    } catch (error) {
      console.error('Memory Store Error:', error);
      return null;
    }
  }

  // Retrieve anonymized patterns for Planner
  static async getPatterns(userId) {
    try {
      const memory = await Memory.findOne({ userId }).lean();
      
      if (!memory) return {};

      // Return summary patterns only
      return {
        common_emotions: memory.patterns.emotional?.slice(-3).map(p => p.pattern) || [],
        preferences: memory.patterns.preferences?.map(p => p.pattern) || [],
        known_triggers: memory.patterns.triggers?.map(p => p.pattern) || [],
        behavioral_notes: memory.patterns.behavioral?.slice(-2).map(p => p.pattern) || []
      };
    } catch (error) {
      console.error('Memory Retrieve Error:', error);
      return {};
    }
  }
}

module.exports = MemoryManager;