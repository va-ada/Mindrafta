/**
 * Per-test-file setup: connect mongoose to the in-memory server, and after
 * every individual test wipe every collection so cases cannot pollute each
 * other. Each test file gets a fresh module context (Jest default).
 */

const mongoose = require('mongoose');

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI);
  }
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.close();
});
