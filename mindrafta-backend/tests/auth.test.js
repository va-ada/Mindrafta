const { app, request, createUser } = require('./helpers');

describe('Auth routes', () => {
  test('POST /api/auth/signup creates a new user and returns a token', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'pass1234',
      course: 'CS'
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com' });
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/signup rejects duplicate email', async () => {
    await request(app).post('/api/auth/signup').send({
      name: 'Bob', email: 'bob@example.com', password: 'pass1234'
    });
    const res = await request(app).post('/api/auth/signup').send({
      name: 'Bob2', email: 'bob@example.com', password: 'pass1234'
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.msg).toMatch(/already exists/i);
  });

  test('POST /api/auth/signup rejects short password', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      name: 'Carol', email: 'carol@example.com', password: '12'
    });
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/at least 6/i);
  });

  test('POST /api/auth/login succeeds with correct credentials', async () => {
    const { plainPassword, user } = await createUser({
      email: 'dan@example.com', password: 'dancer42'
    });
    const res = await request(app).post('/api/auth/login').send({
      email: user.email, password: plainPassword
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
  });

  test('POST /api/auth/login rejects wrong password', async () => {
    const { user } = await createUser({ email: 'erin@example.com', password: 'real-pass' });
    const res = await request(app).post('/api/auth/login').send({
      email: user.email, password: 'wrong-pass'
    });
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/invalid credentials/i);
  });

  test('GET /api/auth/user returns user with valid token', async () => {
    const { user, token } = await createUser({ email: 'fay@example.com' });
    const res = await request(app).get('/api/auth/user')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(user.id);
    expect(res.body.data.password).toBeUndefined();
  });

  test('GET /api/auth/user rejects invalid token', async () => {
    const res = await request(app).get('/api/auth/user')
      .set('Authorization', 'Bearer not-a-valid-jwt');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/user rejects missing token', async () => {
    const res = await request(app).get('/api/auth/user');
    expect(res.status).toBe(401);
  });
});
