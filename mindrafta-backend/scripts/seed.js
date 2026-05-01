/**
 * Seed script — populates the database with a fully-realised demo user so a
 * fresh clone can show recruiters something interesting on first run.
 *
 * Usage:
 *   npm run seed              prompts before wiping existing data
 *   npm run seed:force        wipes without prompting (use in CI / containers)
 *
 * The four subject notes use plain technical descriptions of well-known
 * concepts (Quicksort, OS scheduling, ACID, TCP/IP) — facts that are
 * general computer-science knowledge. Wikipedia is cited as topic source
 * via `metadata.source` per CLAUDE.md's "source everything" rule.
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const readline = require('readline');

const connectDB = require('../config/db');
const mongoose = require('mongoose');

const User = require('../models/User');
const Note = require('../models/Note');
const Flashcard = require('../models/Flashcard');
const Quiz = require('../models/Quiz');
const Gamification = require('../models/Gamification');
const History = require('../models/History');
const Friendship = require('../models/Friendship');
const FriendRequest = require('../models/FriendRequest');
const Classroom = require('../models/Classroom');

const HeuristicAIService = require('../services/HeuristicAIService');

const FORCE = process.argv.includes('--force');

const NOTES = [
  {
    subject: 'Data Structures & Algorithms',
    title: 'Quicksort — divide and conquer sorting',
    source: 'https://en.wikipedia.org/wiki/Quicksort',
    text: `Quicksort is a divide-and-conquer sorting algorithm developed by Tony Hoare in 1959.
The core idea is to pick one element from the array, called the pivot, and rearrange the array
so that every element less than the pivot is to its left, and every element greater than the
pivot is to its right. This rearrangement is called partitioning. After partitioning, the
pivot is in its final sorted position. The algorithm then recursively applies the same
procedure to the left subarray and the right subarray. Quicksort has an average time
complexity of O(n log n) but a worst case of O(n squared) when the pivot is consistently the
smallest or largest element. Choosing the pivot well is therefore the key engineering
decision. Common strategies are picking a random element, using the median of the first,
middle, and last elements, or applying the median-of-medians algorithm for guaranteed
linear-time pivot selection. Quicksort is in-place and cache-friendly, which is why it is
typically faster in practice than other O(n log n) algorithms despite the worst-case bound.`
  },
  {
    subject: 'Operating Systems',
    title: 'Process scheduling — choosing what runs next',
    source: 'https://en.wikipedia.org/wiki/Scheduling_(computing)',
    text: `An operating system scheduler is the component that decides which process or thread
runs on a CPU at any given moment. Modern systems use preemptive multitasking, meaning the
scheduler can interrupt a running process and switch to another one. The simplest scheduler
is first-come first-served, which runs processes in the order they arrive. This is fair but
suffers from the convoy effect when a long process delays many short ones. Round-robin
gives each process a fixed time slice, called a quantum, before moving to the next. Priority
scheduling assigns each process a priority and always runs the highest-priority ready
process; without aging, low-priority processes can starve. Multilevel feedback queues
combine these ideas: processes start in a high-priority short-quantum queue, and processes
that use their quantum fully drop to lower-priority longer-quantum queues. Real-time
schedulers add deadlines: rate-monotonic and earliest-deadline-first guarantee deadlines are
met if the system is not overloaded. Choosing the right scheduler is a tradeoff between
throughput, latency, fairness, and predictability.`
  },
  {
    subject: 'Database Management Systems',
    title: 'ACID — the four guarantees of transactions',
    source: 'https://en.wikipedia.org/wiki/ACID',
    text: `ACID is an acronym describing four properties that database transactions are
expected to provide. Atomicity means a transaction is all-or-nothing: either every change
inside it is applied, or none of them are. Consistency means a transaction takes the
database from one valid state to another, preserving every declared invariant such as
foreign keys, unique constraints, and check constraints. Isolation means concurrent
transactions appear to run one after another even though they execute in parallel under the
hood; the standard SQL isolation levels are read uncommitted, read committed, repeatable
read, and serializable, with stronger levels preventing more concurrency anomalies at the
cost of throughput. Durability means once a transaction commits, its effects survive crashes
and power loss; databases achieve this with write-ahead logs, replication, and group commit.
Together these properties give application developers a contract: as long as each individual
transaction is correct, the database will not corrupt under concurrency or failure. Modern
distributed databases relax some of these guarantees in exchange for availability, leading
to the BASE model and the CAP theorem.`
  },
  {
    subject: 'Computer Networks',
    title: 'The TCP/IP protocol stack',
    source: 'https://en.wikipedia.org/wiki/Internet_protocol_suite',
    text: `The TCP/IP protocol suite organises networking into four layers, each with a clear
job. The link layer moves frames between two physically connected machines using protocols
like Ethernet and Wi-Fi; it cares about MAC addresses and physical links. The internet
layer, dominated by IP, moves packets across many networks; it cares about IP addresses and
routing decisions made hop by hop. The transport layer offers two main services: TCP, which
gives a reliable, ordered byte stream by acknowledging each segment, retransmitting lost
ones, and controlling congestion via algorithms like Reno and Cubic; and UDP, which is
connectionless and gives the application complete control over reliability. The application
layer is where protocols like HTTP, DNS, and SMTP live; it is where most software actually
spends its time. The strength of this layered design is that each layer hides its details
from the layers above: HTTP does not need to know whether the underlying link is Wi-Fi or
fibre, and IP does not need to know whether the application is sending video or email. The
cost is some overhead per layer, which is acceptable in exchange for modularity.`
  }
];

async function confirmIfNeeded() {
  if (FORCE) return true;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(
      `\nThis will WIPE the database "${process.env.MONGO_URI?.split('/').pop()?.split('?')[0]}" before seeding.\nType YES to continue: `,
      (answer) => { rl.close(); resolve(answer.trim() === 'YES'); }
    );
  });
}

async function seed() {
  const ok = await confirmIfNeeded();
  if (!ok) {
    console.log('Aborted. Pass --force to skip the prompt.');
    process.exit(0);
  }

  await connectDB();
  console.log('Connected. Wiping previous demo data…');

  await Promise.all([
    User.deleteMany({}),
    Note.deleteMany({}),
    Flashcard.deleteMany({}),
    Quiz.deleteMany({}),
    Gamification.deleteMany({}),
    History.deleteMany({}),
    Friendship.deleteMany({}),
    FriendRequest.deleteMany({}),
    Classroom.deleteMany({})
  ]);

  // Demo user (the recruiter logs in as this)
  const demoId = uuidv4();
  const demo = await User.create({
    id: demoId,
    name: 'Demo User',
    email: 'demo@mindrafta.com',
    password: await bcrypt.hash('demo1234', 10),
    course: 'Computer Science',
    college: 'Mindrafta Demo College',
    university: 'Mindrafta Open University',
    learningStyle: 'visual',
    createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
    lastLogin: new Date().toISOString()
  });

  // Two friend users so /friends has content
  const friendA = await User.create({
    id: uuidv4(),
    name: 'Aria Kapoor',
    email: 'aria@mindrafta.com',
    password: await bcrypt.hash('demo1234', 10),
    course: 'Computer Science',
    college: 'Mindrafta Demo College',
    learningStyle: 'auditory',
    createdAt: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString(),
    lastLogin: new Date().toISOString()
  });
  const friendB = await User.create({
    id: uuidv4(),
    name: 'Ravi Mehta',
    email: 'ravi@mindrafta.com',
    password: await bcrypt.hash('demo1234', 10),
    course: 'Mathematics',
    college: 'Mindrafta Demo College',
    learningStyle: 'reading',
    createdAt: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
    lastLogin: new Date().toISOString()
  });

  // Notes — each one gets a real concept map generated from its own text
  const notes = [];
  for (const item of NOTES) {
    const conceptMap = HeuristicAIService.generateConceptMap(item.text);
    const noteId = uuidv4();
    const note = await Note.create({
      id: noteId,
      userId: demoId,
      title: item.title,
      subject: item.subject,
      description: `Demo note for ${item.subject}`,
      type: 'text',
      extractedText: item.text,
      content: item.text,
      processingStatus: 'processed',
      aiProcessed: true,
      aiData: { conceptMap, source: item.source },
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 14) * 24 * 3600 * 1000),
      updatedAt: new Date()
    });
    notes.push(note);
  }

  // Flashcards — 5 per subject, mixed schedule (some due now, some later)
  let totalCards = 0;
  for (const note of notes) {
    const cards = HeuristicAIService.generateFlashcards(note.content, 5, { subject: note.subject });
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      // Spread schedule: half due today, others 1d/3d/7d out
      const offsetDays = i === 0 ? -1 : i === 1 ? 0 : i === 2 ? 1 : i === 3 ? 3 : 7;
      await Flashcard.create({
        ...card,
        userId: demoId,
        noteId: note.id,
        nextReviewDate: new Date(Date.now() + offsetDays * 24 * 3600 * 1000),
        createdAt: new Date(Date.now() - 7 * 24 * 3600 * 1000)
      });
      totalCards++;
    }
  }

  // Two quizzes, real questions from real notes
  for (const note of notes.slice(0, 2)) {
    const quiz = HeuristicAIService.generateQuiz(note.content, 5, { subject: note.subject });
    await Quiz.create({
      ...quiz,
      userId: demoId,
      title: `${note.subject} review`,
      subject: note.subject,
      createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000)
    });
  }

  // Gamification — 4-day streak, some XP, two badges
  await Gamification.create({
    userId: demoId,
    currentStreak: 4,
    longestStreak: 11,
    totalXP: 420,
    lastActivityDate: new Date().toISOString().slice(0, 10),
    badges: [
      { id: uuidv4(), name: 'First Note', description: 'Uploaded your first note', earnedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000) },
      { id: uuidv4(), name: 'Week Warrior', description: 'Studied 7 days in a row', earnedAt: new Date(Date.now() - 14 * 24 * 3600 * 1000) }
    ],
    activities: []
  });

  // History — recent activity entries spanning the last week
  const actions = [
    { action: 'note_uploaded', delta: 0 },
    { action: 'note_uploaded', delta: 1 },
    { action: 'flashcards_generated', delta: 1 },
    { action: 'quiz_completed', delta: 2 },
    { action: 'note_uploaded', delta: 3 },
    { action: 'concept_map_generated', delta: 4 },
    { action: 'flashcards_reviewed', delta: 5 },
    { action: 'quiz_completed', delta: 6 }
  ];
  for (const a of actions) {
    await History.create({
      id: uuidv4(),
      userId: demoId,
      action: a.action,
      details: { source: 'seed' },
      timestamp: new Date(Date.now() - a.delta * 24 * 3600 * 1000)
    });
  }

  // Friendship — demo is friends with friendA, friendB has a pending request
  await Friendship.create({ id: uuidv4(), userId: demoId, friendId: friendA.id, status: 'accepted' });
  await Friendship.create({ id: uuidv4(), userId: friendA.id, friendId: demoId, status: 'accepted' });
  await FriendRequest.create({
    id: uuidv4(), fromUserId: friendB.id, toUserId: demoId, status: 'pending'
  });

  // Classroom — demo owns one, friendA is a member
  await Classroom.create({
    id: uuidv4(),
    name: 'CS Study Group',
    description: 'A study group for first-year CS students',
    subject: 'Computer Science',
    createdBy: demoId,
    members: [demoId, friendA.id],
    isPrivate: false,
    inviteCode: 'DEMO-CS-' + Math.random().toString(36).slice(2, 8).toUpperCase()
  });

  console.log('\nSeed complete:');
  console.log(`  Users:        3 (demo + 2 friends)`);
  console.log(`  Notes:        ${notes.length}`);
  console.log(`  Flashcards:   ${totalCards}`);
  console.log(`  Quizzes:      2`);
  console.log(`  Concept maps: ${notes.length} (one per subject)`);
  console.log(`  History:      ${actions.length} entries`);
  console.log(`  Classroom:    1 (CS Study Group)`);
  console.log('\nDemo login:');
  console.log('  email:    demo@mindrafta.com');
  console.log('  password: demo1234');
  console.log('');

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
