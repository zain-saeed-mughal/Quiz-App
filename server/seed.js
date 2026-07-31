const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('./models/User');
const Quiz = require('./models/Quiz');

dotenv.config();

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await User.deleteMany({});
  await Quiz.deleteMany({});

  const admin = new User({
    name: 'Admin User',
    email: 'admin@example.com',
    password: await bcrypt.hash('admin123', 10),
    role: 'admin',
  });
  await admin.save();

  const student = new User({
    name: 'Student User',
    email: 'student@example.com',
    password: await bcrypt.hash('student123', 10),
    role: 'student',
  });
  await student.save();

  const quiz = new Quiz({
    title: 'Online Quiz Basics',
    topic: 'Online Quizzes',
    description: 'Starter quiz for general online quiz concepts',
    questionCount: 5,
    timePerQuestion: 15,
    createdBy: admin._id,
    assignedTo: [student._id],
    questions: [
      { question: 'What does AI stand for?', options: ['Artificial Intelligence', 'Automated Interface', 'Advanced Input', 'Artificial Internet'], correctAnswer: 'Artificial Intelligence' },
      { question: 'Which is a common use of chatbots?', options: ['Cooking', 'Customer support', 'Farming', 'Swimming'], correctAnswer: 'Customer support' },
      { question: 'What is a bot?', options: ['A human assistant', 'An automated software program', 'A database', 'A printer'], correctAnswer: 'An automated software program' },
      { question: 'What makes a bot “intelligent”?', options: ['Color', 'Ability to learn and reason', 'Battery', 'Keyboard'], correctAnswer: 'Ability to learn and reason' },
      { question: 'Which field heavily uses AI bots?', options: ['Music only', 'Healthcare and business', 'Only gardening', 'Only painting'], correctAnswer: 'Healthcare and business' },
    ],
  });
  await quiz.save();

  console.log('Seed data created');
  mongoose.disconnect();
}

seed().catch((err) => console.error(err));
