const { app, request, createUser } = require('./helpers');

const SAMPLE_TEXT = `Photosynthesis is the process by which plants convert light energy into
chemical energy. The process happens in chloroplasts, which contain a pigment called chlorophyll.
The reaction requires water, carbon dioxide, and sunlight. Oxygen is released as a byproduct.
Photosynthesis is the foundation of nearly every food chain on earth.`;

describe('AI routes (heuristic tier — no API keys, no local model)', () => {
  test('GET /api/ai/status returns a tier and provider booleans', async () => {
    const res = await request(app).get('/api/ai/status');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(['cloud', 'local', 'heuristic']).toContain(res.body.data.tier);
    expect(res.body.data.cloud).toBeDefined();
    expect(res.body.data.local).toBeDefined();
    expect(res.body.data.heuristic.ok).toBe(true);
  });

  test('POST /api/ai/generate-notes returns analytical + pedagogical', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/ai/generate-notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ noteContent: SAMPLE_TEXT });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.analytical).toBeDefined();
    expect(res.body.data.pedagogical).toBeDefined();
    expect(res.body.data.analytical.summary).toBeTruthy();
    expect(Array.isArray(res.body.data.analytical.key_definitions)).toBe(true);
    expect(res.headers['x-ai-tier']).toBeDefined();
  });

  test('POST /api/ai/generate produces summary bullets', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/ai/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ prompt: SAMPLE_TEXT });
    expect(res.status).toBe(200);
    expect(res.body.data.result).toBeTruthy();
    expect(typeof res.body.data.result).toBe('string');
  });

  test('POST /api/ai/concept-map returns root + children graph', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/ai/concept-map')
      .set('Authorization', `Bearer ${token}`)
      .send({ noteText: SAMPLE_TEXT });
    expect(res.status).toBe(200);
    expect(res.body.data.root).toBeDefined();
    expect(res.body.data.root.label).toBeTruthy();
    expect(Array.isArray(res.body.data.root.children)).toBe(true);
  });

  test('POST /api/ai/explain returns three reading levels', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/ai/explain')
      .set('Authorization', `Bearer ${token}`)
      .send({ concept: 'Photosynthesis is how plants make food from sunlight.' });
    expect(res.status).toBe(200);
    expect(res.body.data.eli5).toBeTruthy();
    expect(res.body.data.intermediate).toBeTruthy();
    expect(res.body.data.expert).toBeTruthy();
  });

  test('POST /api/ai/explain rejects too-short concept', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/ai/explain')
      .set('Authorization', `Bearer ${token}`)
      .send({ concept: 'a' });
    expect(res.status).toBe(400);
  });

  test('POST /api/ai/generate-notes requires content', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/ai/generate-notes')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(400);
  });
});
