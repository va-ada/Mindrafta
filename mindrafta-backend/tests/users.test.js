const { app, request, createUser } = require('./helpers');

describe('User routes', () => {
  test('GET /api/users/profile returns the current user', async () => {
    const { token, user } = await createUser({ email: 'pat@example.com' });
    const res = await request(app).get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(user.id);
    expect(res.body.data.email).toBe('pat@example.com');
    expect(res.body.data.password).toBeUndefined();
  });

  test('PUT /api/users/profile updates name + course + college + learningStyle', async () => {
    const { token } = await createUser();
    const res = await request(app).put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'New Name',
        course: 'Mathematics',
        college: 'New College',
        learningStyle: 'visual'
      });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('New Name');
    expect(res.body.data.course).toBe('Mathematics');
    expect(res.body.data.college).toBe('New College');
    expect(res.body.data.learningStyle).toBe('visual');
  });

  test('GET /api/users/study-plan returns focus + dueFlashcards count', async () => {
    const { token } = await createUser();
    const res = await request(app).get('/api/users/study-plan')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('focus');
    expect(res.body.data).toHaveProperty('dueFlashcards');
    expect(typeof res.body.data.dueFlashcards).toBe('number');
  });
});
