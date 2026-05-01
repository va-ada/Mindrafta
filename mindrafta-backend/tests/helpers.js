/**
 * Test helpers — create users, mint JWTs, and seed minimum fixtures so
 * individual test cases stay short.
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const app = require('../app');
const User = require('../models/User');

async function createUser(overrides = {}) {
  const password = overrides.password || 'demo1234';
  const user = await User.create({
    id: uuidv4(),
    name: overrides.name || 'Test User',
    email: overrides.email || `test+${Date.now()}@example.com`,
    password: await bcrypt.hash(password, 10),
    course: overrides.course || 'Computer Science',
    college: overrides.college || 'Test College',
    university: overrides.university || 'Test U',
    learningStyle: overrides.learningStyle || 'balanced',
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  });
  const token = jwt.sign({ user: { id: user.id } }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return { user, token, plainPassword: password };
}

function authed(token) {
  return (req) => req.set('Authorization', `Bearer ${token}`);
}

module.exports = { app, request, createUser, authed };
