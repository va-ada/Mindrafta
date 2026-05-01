const { app, request, createUser } = require('./helpers');

describe('Social routes', () => {
  test('POST /api/social/friends/request → recipient sees a pending request', async () => {
    const requester = await createUser({ email: 'req@example.com' });
    const recipient = await createUser({ email: 'rec@example.com' });

    const send = await request(app).post('/api/social/friends/request')
      .set('Authorization', `Bearer ${requester.token}`)
      .send({ email: recipient.user.email });
    expect([200, 201]).toContain(send.status);

    const list = await request(app).get('/api/social/friends/requests')
      .set('Authorization', `Bearer ${recipient.token}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);
    expect(list.body.data.length).toBeGreaterThan(0);
  });

  test('POST /api/social/classrooms creates a classroom with an invite code', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/social/classrooms')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'CS101', subject: 'Computer Science', description: 'Intro class' });
    expect([200, 201]).toContain(res.status);
    expect(res.body.data).toHaveProperty('inviteCode');
    expect(res.body.data.name).toBe('CS101');
  });

  test('POST /api/social/classrooms/join lets a different user join via invite code', async () => {
    const owner = await createUser({ email: 'owner@example.com' });
    const joiner = await createUser({ email: 'joiner@example.com' });

    const created = await request(app).post('/api/social/classrooms')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Math 201' });
    const inviteCode = created.body.data.inviteCode;

    const join = await request(app).post('/api/social/classrooms/join')
      .set('Authorization', `Bearer ${joiner.token}`)
      .send({ inviteCode });
    expect([200, 201]).toContain(join.status);

    const list = await request(app).get('/api/social/classrooms')
      .set('Authorization', `Bearer ${joiner.token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.some(c => c.name === 'Math 201')).toBe(true);
  });
});
