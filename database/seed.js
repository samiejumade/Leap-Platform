/**
 * MetaLearn — Database Seeder
 * Run while the backend is running on port 3001:
 *   node database/seed.js
 *
 * Creates:
 *  1. Admin user       (admin@metalearn.io / Admin@123)
 *  2. Instructor user  (instructor@metalearn.io / Instructor@123)
 *  3. Student user     (student@metalearn.io / Student@123)
 *  4. A sample course  "Blockchain Fundamentals"
 *  5. 3 lessons
 *  6. An exam with 5 MCQ questions (passing score 60%)
 */

const http = require('http');

const API = 'http://localhost:3001/api/v1';

function request(method, path, body, cookie) {
  return new Promise((resolve, reject) => {
    const url = new URL(API + path);
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(cookie ? { Cookie: cookie } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };

    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        const cookies = res.headers['set-cookie'] || [];
        try {
          resolve({ status: res.statusCode, data: raw ? JSON.parse(raw) : null, cookies });
        } catch {
          resolve({ status: res.statusCode, data: raw, cookies });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function extractCookie(cookies) {
  const tokenCookie = cookies.find((c) => c.startsWith('access_token='));
  return tokenCookie ? tokenCookie.split(';')[0] : '';
}

async function seed() {
  console.log('🌱 MetaLearn Seeder — Starting...\n');

  // ─── 1. Register Admin ───────────────────────────────────────────────────
  console.log('1️⃣  Registering Admin...');
  let res = await request('POST', '/auth/register', {
    email: 'admin@metalearn.io',
    password: 'Admin@123',
    fullName: 'MetaLearn Admin',
    role: 'admin',
  });
  if (res.status === 201 || res.status === 200) {
    console.log('   ✅ Admin registered');
  } else if (res.status === 409) {
    console.log('   ⚠️  Admin already exists, logging in...');
  } else {
    console.log('   ❌ Error:', res.data);
  }

  // Login as admin to get cookie
  res = await request('POST', '/auth/login', {
    email: 'admin@metalearn.io',
    password: 'Admin@123',
  });
  const adminCookie = extractCookie(res.cookies);
  if (!adminCookie) {
    console.error('   ❌ Could not get admin cookie. Response:', res.status, res.data);
    process.exit(1);
  }
  console.log('   🔑 Admin logged in (cookie stored)\n');

  // ─── 2. Register Instructor ──────────────────────────────────────────────
  console.log('2️⃣  Registering Instructor...');
  res = await request('POST', '/auth/register', {
    email: 'instructor@metalearn.io',
    password: 'Instructor@123',
    fullName: 'Dr. Sarah Chen',
    role: 'instructor',
  });
  if (res.status === 201 || res.status === 200) {
    console.log('   ✅ Instructor registered\n');
  } else if (res.status === 409) {
    console.log('   ⚠️  Instructor already exists\n');
  } else {
    console.log('   ❌ Error:', res.data, '\n');
  }

  // ─── 3. Register Student ─────────────────────────────────────────────────
  console.log('3️⃣  Registering Student...');
  res = await request('POST', '/auth/register', {
    email: 'student@metalearn.io',
    password: 'Student@123',
    fullName: 'Priya Sharma',
    role: 'student',
  });
  if (res.status === 201 || res.status === 200) {
    console.log('   ✅ Student registered\n');
  } else if (res.status === 409) {
    console.log('   ⚠️  Student already exists\n');
  } else {
    console.log('   ❌ Error:', res.data, '\n');
  }

  // ─── 4. Create Course (as Admin) ─────────────────────────────────────────
  console.log('4️⃣  Creating course: "Blockchain Fundamentals"...');
  res = await request(
    'POST',
    '/courses',
    {
      title: 'Blockchain Fundamentals',
      slug: 'blockchain-fundamentals',
      description:
        'Master the core concepts of blockchain technology — distributed ledgers, consensus mechanisms, smart contracts, and decentralized applications.',
      category: 'Technology',
      difficulty: 'beginner',
      durationHours: 10,
      isPublished: true,
      price: 0,
      completionRules: { min_lesson_pct: 100, require_exam: true, min_exam_score: 60 },
    },
    adminCookie,
  );

  let courseId;
  if (res.status === 201 || res.status === 200) {
    courseId = res.data.id;
    console.log('   ✅ Course created: ID =', courseId, '\n');
  } else if (res.status === 409) {
    console.log('   ⚠️  Course slug already exists, trying to find it...');
    const listRes = await request('GET', '/courses');
    const existing = listRes.data?.find?.((c) => c.slug === 'blockchain-fundamentals');
    if (existing) {
      courseId = existing.id;
      console.log('   Found existing course: ID =', courseId, '\n');
    } else {
      console.error('   ❌ Cannot find existing course');
      process.exit(1);
    }
  } else {
    console.log('   ❌ Error:', JSON.stringify(res.data), '\n');
    process.exit(1);
  }

  // ─── 5. Add Lessons ──────────────────────────────────────────────────────
  console.log('5️⃣  Adding lessons...');
  const lessons = [
    { title: 'What is Blockchain?', contentType: 'article', contentUrl: 'https://example.com/lesson1', description: 'Learn how distributed ledgers work.', durationMinutes: 20, orderIndex: 1 },
    { title: 'Consensus Mechanisms', contentType: 'video', contentUrl: 'https://example.com/lesson2', description: 'PoW, PoS, PBFT and more.', durationMinutes: 30, orderIndex: 2 },
    { title: 'Smart Contracts & Solidity', contentType: 'article', contentUrl: 'https://example.com/lesson3', description: 'Write your first smart contract.', durationMinutes: 45, orderIndex: 3 },
  ];

  for (const lesson of lessons) {
    res = await request('POST', `/courses/${courseId}/lessons`, lesson, adminCookie);
    if (res.status === 201 || res.status === 200) {
      console.log(`   ✅ Lesson "${lesson.title}" added`);
    } else {
      console.log(`   ⚠️  Lesson "${lesson.title}":`, res.status, JSON.stringify(res.data));
    }
  }
  console.log();

  // ─── 6. Setup Exam ───────────────────────────────────────────────────────
  console.log('6️⃣  Setting up exam...');
  res = await request(
    'POST',
    `/courses/${courseId}/exam/setup`,
    {
      title: 'Blockchain Fundamentals — Final Exam',
      description: 'Prove your understanding of blockchain concepts.',
      passingScore: 60,
      maxAttempts: 3,
      timeLimitMinutes: 30,
      questions: [
        {
          questionText: 'What is a blockchain?',
          options: [
            { id: 'a', text: 'A centralized database' },
            { id: 'b', text: 'A distributed append-only ledger' },
            { id: 'c', text: 'A programming language' },
            { id: 'd', text: 'A type of cryptocurrency' },
          ],
          correctAnswer: 'b',
          points: 1,
          orderIndex: 1,
        },
        {
          questionText: 'Which consensus mechanism does Bitcoin use?',
          options: [
            { id: 'a', text: 'Proof of Stake' },
            { id: 'b', text: 'Delegated Proof of Stake' },
            { id: 'c', text: 'Proof of Work' },
            { id: 'd', text: 'PBFT' },
          ],
          correctAnswer: 'c',
          points: 1,
          orderIndex: 2,
        },
        {
          questionText: 'What language is used to write Ethereum smart contracts?',
          options: [
            { id: 'a', text: 'JavaScript' },
            { id: 'b', text: 'Python' },
            { id: 'c', text: 'Solidity' },
            { id: 'd', text: 'Rust' },
          ],
          correctAnswer: 'c',
          points: 1,
          orderIndex: 3,
        },
        {
          questionText: 'What is a hash function used for in blockchain?',
          options: [
            { id: 'a', text: 'Data compression' },
            { id: 'b', text: 'Cryptographic linking of blocks' },
            { id: 'c', text: 'User authentication' },
            { id: 'd', text: 'Network routing' },
          ],
          correctAnswer: 'b',
          points: 1,
          orderIndex: 4,
        },
        {
          questionText: 'What makes blockchain immutable?',
          options: [
            { id: 'a', text: 'Centralized control' },
            { id: 'b', text: 'Password protection' },
            { id: 'c', text: 'Cryptographic hashing and distributed consensus' },
            { id: 'd', text: 'Firewall rules' },
          ],
          correctAnswer: 'c',
          points: 1,
          orderIndex: 5,
        },
      ],
    },
    adminCookie,
  );

  if (res.status === 201 || res.status === 200) {
    console.log('   ✅ Exam created with 5 questions\n');
  } else {
    console.log('   ⚠️  Exam setup:', res.status, JSON.stringify(res.data), '\n');
  }

  // ─── Summary ─────────────────────────────────────────────────────────────
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('🎉 Seeding complete! You can now test the full flow:\n');
  console.log('   ┌────────────────────────────────────────────────────────┐');
  console.log('   │  ADMIN      admin@metalearn.io      / Admin@123       │');
  console.log('   │  INSTRUCTOR instructor@metalearn.io / Instructor@123  │');
  console.log('   │  STUDENT    student@metalearn.io    / Student@123     │');
  console.log('   └────────────────────────────────────────────────────────┘');
  console.log('\n   Test flow:');
  console.log('   1. Login as student → Browse courses → Enroll in "Blockchain Fundamentals"');
  console.log('   2. Complete all 3 lessons');
  console.log('   3. Take the exam (all answers: b, c, c, b, c)');
  console.log('   4. Pass the exam → Certificate is issued on the blockchain!');
  console.log('   5. View certificate on /student/certificates');
  console.log('   6. Verify at /verify/CERT-xxxx (public, no login needed)\n');
  console.log('═══════════════════════════════════════════════════════════════');
}

seed().catch((err) => {
  console.error('❌ Seeder failed:', err.message);
  process.exit(1);
});
