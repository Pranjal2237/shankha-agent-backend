const STAGES = [
  'Surface Understanding',
  'Emotional Exploration',
  'Root Cause Exploration',
  'Spiritual Perspective',
  'Practical Tools',
  'Reinforcement',
  'Closure',
  'Crisis Stabilization',
  'Information Delivery'
];

const STAGE_TRANSITIONS = {
  'Surface Understanding': ['Emotional Exploration', 'Information Delivery', 'Crisis Stabilization'],
  'Emotional Exploration': ['Root Cause Exploration', 'Crisis Stabilization', 'Practical Tools'],
  'Root Cause Exploration': ['Spiritual Perspective', 'Practical Tools'],
  'Spiritual Perspective': ['Practical Tools', 'Reinforcement'],
  'Practical Tools': ['Reinforcement', 'Closure'],
  'Reinforcement': ['Closure'],
  'Closure': [],
  'Crisis Stabilization': ['Emotional Exploration', 'Closure'],
  'Information Delivery': ['Closure']
};

const MAX_MESSAGES_PER_STAGE = 3;

function validateStage(stage) {
  return STAGES.includes(stage);
}

function canTransition(fromStage, toStage) {
  return STAGE_TRANSITIONS[fromStage]?.includes(toStage) || false;
}

function shouldForceTransition(messagesInStage, stageProgress) {
  return messagesInStage >= MAX_MESSAGES_PER_STAGE && stageProgress < 60;
}

module.exports = {
  STAGES,
  STAGE_TRANSITIONS,
  MAX_MESSAGES_PER_STAGE,
  validateStage,
  canTransition,
  shouldForceTransition
};