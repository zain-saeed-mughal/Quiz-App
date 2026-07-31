const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Quiz = require('./models/Quiz');
const LiveParticipant = require('./models/LiveParticipant');
const { DEFAULT_CAMPAIGN_RULES, DEFAULT_QUIZ_RULES } = require('./constants/quizDefaults');

dotenv.config();

async function migrate() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected. Running migration...');

  const quizzes = await Quiz.find({});
  let quizUpdated = 0;
  for (const quiz of quizzes) {
    let changed = false;
    if (!quiz.campaignRules || !quiz.campaignRules.Medicare?.length) {
      quiz.campaignRules = DEFAULT_CAMPAIGN_RULES;
      changed = true;
    }
    if (!quiz.quizRules?.length) {
      quiz.quizRules = DEFAULT_QUIZ_RULES;
      changed = true;
    }
    if (quiz.isDeleted === undefined || quiz.isDeleted === null) {
      quiz.isDeleted = false;
      changed = true;
    }
    if (changed) {
      await quiz.save();
      quizUpdated += 1;
    }
  }
  console.log(`Updated ${quizUpdated} quizzes with default rules / soft-delete flags`);

  // Drop legacy unique index on studentId if present
  try {
    await LiveParticipant.collection.dropIndex('quiz_1_studentId_1');
    console.log('Dropped legacy index quiz_1_studentId_1');
  } catch (error) {
    if (error.codeName !== 'IndexNotFound' && error.code !== 27) {
      console.log('Index drop note:', error.message);
    } else {
      console.log('Legacy studentId index not present (ok)');
    }
  }

  // Backfill campaign for any legacy participants missing it
  const backfill = await LiveParticipant.updateMany(
    { $or: [{ campaign: { $exists: false } }, { campaign: null }, { campaign: '' }] },
    { $set: { campaign: 'B2C' } }
  );
  console.log(`Backfilled campaign on ${backfill.modifiedCount} participants`);

  console.log('Migration complete');
  await mongoose.disconnect();
}

migrate().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
