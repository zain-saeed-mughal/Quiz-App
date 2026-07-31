const DEFAULT_CAMPAIGN_RULES = {
  Medicare: [
    'Follow Medicare compliance and approved-call guidelines.',
    'Do not disclose private customer information.',
    'Use only approved scripts and processes.',
    'Select one answer before the timer ends.',
  ],
  B2B: [
    'Focus on professional business-to-business communication.',
    'Verify business information carefully.',
    'Follow the approved sales and qualification process.',
    'Select one answer before the timer ends.',
  ],
  B2C: [
    'Maintain a clear and professional consumer-facing approach.',
    'Respect customer privacy and communication rules.',
    'Follow the approved campaign script.',
    'Select one answer before the timer ends.',
  ],
};

const DEFAULT_QUIZ_RULES = [
  'Only one option can be selected.',
  'Each question has the configured time limit.',
  'The quiz cannot be paused after starting.',
  'Participants cannot return to previous questions.',
  'Unanswered questions will automatically move forward when time ends.',
  'The quiz submits automatically after the final question.',
  'Refreshing the page must not restart the attempt.',
];

const CAMPAIGN_OPTIONS = ['Medicare', 'B2B', 'B2C'];

module.exports = {
  DEFAULT_CAMPAIGN_RULES,
  DEFAULT_QUIZ_RULES,
  CAMPAIGN_OPTIONS,
};
