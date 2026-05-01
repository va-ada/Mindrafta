const { app, request, createUser } = require('./helpers');
const Flashcard = require('../models/Flashcard');

const TEXT = `Quicksort is a divide-and-conquer sorting algorithm. It picks a pivot element and
partitions the array into elements less than the pivot and elements greater than the pivot.
The algorithm then recursively sorts each partition. The average time complexity is O(n log n),
but the worst case is O(n squared) when the pivot is poorly chosen. Choosing a random pivot
or the median of three elements helps avoid the worst case.`;

describe('Study routes (flashcards + quizzes)', () => {
  test('POST /api/study/flashcards/generate stores cards in DB', async () => {
    const { token, user } = await createUser();
    const res = await request(app).post('/api/study/flashcards/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ noteContent: TEXT, count: 5, difficulty: 'medium', subject: 'Algorithms' });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
    const stored = await Flashcard.find({ userId: user.id });
    expect(stored.length).toBe(res.body.data.length);
  });

  test('POST /api/study/flashcards/generate rejects too-short content', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/study/flashcards/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ noteContent: 'too short' });
    expect(res.status).toBe(400);
  });

  test('GET /api/study/flashcards/due returns cards whose nextReview is in the past', async () => {
    const { token, user } = await createUser();
    await Flashcard.create({
      id: 'card-due', userId: user.id, front: 'Q', back: 'A',
      difficulty: 'easy', subject: 'X',
      nextReviewDate: new Date(Date.now() - 24 * 3600 * 1000),
      interval: 0, repetitions: 0, easeFactor: 2.5,
      reviewCount: 0, correctCount: 0, createdAt: new Date()
    });
    await Flashcard.create({
      id: 'card-future', userId: user.id, front: 'Q2', back: 'A2',
      difficulty: 'easy', subject: 'X',
      nextReviewDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      interval: 0, repetitions: 0, easeFactor: 2.5,
      reviewCount: 0, correctCount: 0, createdAt: new Date()
    });
    const res = await request(app).get('/api/study/flashcards/due')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].id).toBe('card-due');
  });

  test('POST /api/study/flashcards/:id/review schedules the next review (SM-2)', async () => {
    const { token, user } = await createUser();
    await Flashcard.create({
      id: 'card-1', userId: user.id, front: 'Q', back: 'A',
      difficulty: 'easy', subject: 'X',
      nextReviewDate: new Date(Date.now() - 1000),
      interval: 0, repetitions: 0, easeFactor: 2.5,
      reviewCount: 0, correctCount: 0, createdAt: new Date()
    });
    const res = await request(app).post('/api/study/flashcards/card-1/review')
      .set('Authorization', `Bearer ${token}`)
      .send({ quality: 4 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.nextReview.date).toBeTruthy();
    expect(res.body.nextReview.interval).toBeGreaterThan(0);
  });

  test('POST /api/study/quizzes/generate creates a quiz with questions', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/study/quizzes/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ noteContent: TEXT, questionCount: 4, difficulty: 'easy' });
    expect(res.status).toBe(200);
    expect(res.body.data.questions.length).toBeGreaterThan(0);
    expect(res.body.data.questions.length).toBeLessThanOrEqual(4);
    expect(res.body.data.questions[0]).toHaveProperty('options');
    expect(Array.isArray(res.body.data.questions[0].options)).toBe(true);
  });
});
