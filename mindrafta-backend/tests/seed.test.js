/**
 * Smoke test for the seed script logic. We can't `npm run seed` in jest (it
 * tries to dotenv-config and connect via the real driver), so we re-execute
 * the seed-style inserts here against the in-memory DB and assert the
 * resulting collection counts. This catches schema drift in the seed.
 */

const { app, request, createUser } = require('./helpers');
const HeuristicAIService = require('../services/HeuristicAIService');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Note = require('../models/Note');
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const Gamification = require('../models/Gamification');

const SAMPLE = `Quicksort is a divide-and-conquer sorting algorithm. The pivot is selected
and the array is partitioned. The algorithm recurses on each partition. Average complexity
is O(n log n).`;

describe('Seed shape', () => {
  test('Heuristic-generated demo data fits every model schema', async () => {
    const demoId = uuidv4();
    await User.create({
      id: demoId,
      name: 'Demo',
      email: 'demo@mindrafta.com',
      password: await bcrypt.hash('demo1234', 10),
      learningStyle: 'visual',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    });

    const conceptMap = HeuristicAIService.generateConceptMap(SAMPLE);
    expect(conceptMap.root).toBeDefined();

    const note = await Note.create({
      id: uuidv4(),
      userId: demoId,
      title: 'Quicksort',
      subject: 'DSA',
      type: 'text',
      content: SAMPLE,
      extractedText: SAMPLE,
      aiProcessed: true,
      aiData: { conceptMap }
    });
    expect(note.aiData.conceptMap.root.label).toBeTruthy();

    const cards = HeuristicAIService.generateFlashcards(SAMPLE, 5, { subject: 'DSA' });
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      await Flashcard.create({ ...c, userId: demoId, noteId: note.id });
    }
    const storedCards = await Flashcard.countDocuments({ userId: demoId });
    expect(storedCards).toBe(cards.length);

    const quiz = HeuristicAIService.generateQuiz(SAMPLE, 4, { subject: 'DSA' });
    await Quiz.create({ ...quiz, userId: demoId });
    const storedQuiz = await Quiz.findOne({ userId: demoId });
    expect(storedQuiz.questions.length).toBe(quiz.questions.length);

    const gam = await Gamification.create({
      userId: demoId,
      currentStreak: 4, longestStreak: 11, totalXP: 420,
      badges: [{ id: uuidv4(), name: 'First Note', description: 'Test' }]
    });
    expect(gam.totalXP).toBe(420);

    // Demo can log in with the seeded password
    const login = await request(app).post('/api/auth/login').send({
      email: 'demo@mindrafta.com', password: 'demo1234'
    });
    expect(login.status).toBe(200);
    expect(login.body.success).toBe(true);
  });
});
