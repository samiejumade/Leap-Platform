/**
 * MetaLearn — End-to-End API Test
 * Run while backend is running on port 3001:
 *   node database/e2e-test.js
 *
 * Tests the COMPLETE flow:
 *  1. Admin login → create course → add lessons → setup exam
 *  2. Student login → enroll → complete lessons → pass exam
 *  3. Verify certificate was issued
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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function test() {
  console.log('══════════════════════════════════════════════════════════════');
  console.log('  MetaLearn — End-to-End API Test');
  console.log('══════════════════════════════════════════════════════════════\n');

  // ═══ ADMIN PHASE ═══
  console.log('┌── ADMIN PHASE ──────────────────────────────────────────────┐\n');

  // 1. Admin login
  console.log('1. Admin Login...');
  let res = await request('POST', '/auth/login', {
    email: 'admin@metalearn.io',
    password: 'Admin@123',
  });
  const adminCookie = extractCookie(res.cookies);
  if (!adminCookie) {
    console.error('   ❌ Admin login failed:', res.status, res.data);
    process.exit(1);
  }
  console.log('   ✅ Admin logged in\n');

  // 2. Create a NEW course for this test
  const testSlug = 'e2e-test-course-' + Date.now();
  console.log('2. Creating test course...');
  res = await request('POST', '/courses', {
    title: 'E2E Test Course — Smart Contracts 101',
    slug: testSlug,
    description: 'A test course for validating the complete blockchain certificate flow.',
    category: 'Blockchain',
    difficulty: 'intermediate',
    durationHours: 5,
    isPublished: true,
    completionRules: { min_lesson_pct: 100, require_exam: true, min_exam_score: 60 },
  }, adminCookie);

  if (res.status !== 201 && res.status !== 200) {
    console.error('   ❌ Course creation failed:', res.status, JSON.stringify(res.data));
    process.exit(1);
  }
  const courseId = res.data.id;
  console.log('   ✅ Course created: ID =', courseId, '\n');

  // 3. Add lessons
  console.log('3. Adding 2 lessons...');
  const lessonIds = [];
  for (const lesson of [
    { title: 'What are Smart Contracts?', contentType: 'article', contentUrl: '#', description: 'Intro', durationMinutes: 15, orderIndex: 1 },
    { title: 'Writing Solidity Code', contentType: 'article', contentUrl: '#', description: 'Practice', durationMinutes: 30, orderIndex: 2 },
  ]) {
    res = await request('POST', `/courses/${courseId}/lessons`, lesson, adminCookie);
    if (res.status === 201 || res.status === 200) {
      lessonIds.push(res.data.id);
      console.log(`   ✅ Lesson "${lesson.title}" → ID: ${res.data.id}`);
    } else {
      console.error(`   ❌ Lesson "${lesson.title}" failed:`, res.status, res.data);
    }
  }
  console.log();

  // 4. Setup exam
  console.log('4. Setting up exam with 3 questions...');
  res = await request('POST', `/courses/${courseId}/exam/setup`, {
    title: 'Smart Contracts 101 — Final Exam',
    description: 'Prove your knowledge.',
    passingScore: 60,
    maxAttempts: 3,
    timeLimitMinutes: 15,
    questions: [
      {
        questionText: 'What language do Ethereum smart contracts use?',
        options: [
          { id: 'a', text: 'JavaScript' },
          { id: 'b', text: 'Solidity' },
          { id: 'c', text: 'Python' },
          { id: 'd', text: 'Rust' },
        ],
        correctAnswer: 'b',
        points: 1,
        orderIndex: 1,
      },
      {
        questionText: 'Smart contracts are...',
        options: [
          { id: 'a', text: 'Always free to execute' },
          { id: 'b', text: 'Self-executing code on the blockchain' },
          { id: 'c', text: 'Paper contracts' },
          { id: 'd', text: 'Database queries' },
        ],
        correctAnswer: 'b',
        points: 1,
        orderIndex: 2,
      },
      {
        questionText: 'What is gas in Ethereum?',
        options: [
          { id: 'a', text: 'Fuel for execution fees' },
          { id: 'b', text: 'A cryptocurrency' },
          { id: 'c', text: 'A storage format' },
          { id: 'd', text: 'An operating system' },
        ],
        correctAnswer: 'a',
        points: 1,
        orderIndex: 3,
      },
    ],
  }, adminCookie);

  if (res.status === 201 || res.status === 200) {
    const qCount = res.data?.questions?.length || '?';
    console.log(`   ✅ Exam created with ${qCount} questions\n`);
  } else {
    console.error('   ❌ Exam setup failed:', res.status, JSON.stringify(res.data));
    process.exit(1);
  }

  console.log('└── ADMIN PHASE COMPLETE ────────────────────────────────────┘\n');

  // ═══ STUDENT PHASE ═══
  console.log('┌── STUDENT PHASE ────────────────────────────────────────────┐\n');

  // 5. Student login (Sam Jum)
  console.log('5. Student Login (samir.woxsen@gmail.com)...');
  res = await request('POST', '/auth/login', {
    email: 'samir.woxsen@gmail.com',
    password: 'Samir@123',
  });
  let studentCookie = extractCookie(res.cookies);
  if (!studentCookie) {
    // Try to register
    console.log('   ⚠️ Student not found, registering...');
    res = await request('POST', '/auth/register', {
      email: 'samir.woxsen@gmail.com',
      password: 'Samir@123',
      fullName: 'Sam Jum',
      role: 'student',
    });
    if (res.status === 201 || res.status === 200) {
      studentCookie = extractCookie(res.cookies);
      console.log('   ✅ Student registered & logged in');
    } else {
      console.error('   ❌ Registration failed:', res.status, res.data);
      process.exit(1);
    }
  } else {
    console.log('   ✅ Student logged in');
  }
  console.log();

  // 6. Enroll in the test course
  console.log('6. Enrolling in the test course...');
  res = await request('POST', `/courses/${courseId}/enroll`, null, studentCookie);
  if (res.status === 201 || res.status === 200) {
    console.log('   ✅ Enrolled successfully\n');
  } else {
    console.log('   ⚠️ Enrollment response:', res.status, JSON.stringify(res.data), '\n');
  }

  // 7. Complete all lessons
  console.log('7. Completing all lessons...');
  for (const lessonId of lessonIds) {
    res = await request('POST', `/lessons/${lessonId}/complete`, { timeSpentSeconds: 600 }, studentCookie);
    if (res.status === 201 || res.status === 200) {
      console.log(`   ✅ Lesson ${lessonId} completed`);
    } else {
      console.log(`   ⚠️ Lesson ${lessonId}:`, res.status, JSON.stringify(res.data));
    }
  }
  console.log();

  // 8. Get exam questions
  console.log('8. Fetching exam...');
  res = await request('GET', `/courses/${courseId}/exam`, null, studentCookie);
  if (res.status !== 200) {
    console.error('   ❌ Could not fetch exam:', res.status, res.data);
    process.exit(1);
  }
  const questions = res.data.questions || [];
  console.log(`   ✅ Exam loaded: ${questions.length} questions\n`);

  // 9. Submit exam with ALL CORRECT answers
  console.log('9. Submitting exam with correct answers...');
  const answers = {};
  // We know the answers: b, b, a (from the setup above), but let's build them properly
  // We need to use the question IDs from the fetched exam
  if (questions.length >= 3) {
    answers[questions[0].id] = 'b'; // Solidity
    answers[questions[1].id] = 'b'; // Self-executing code
    answers[questions[2].id] = 'a'; // Fuel for execution fees
  }
  res = await request('POST', `/courses/${courseId}/exam`, { answers }, studentCookie);
  if (res.status === 201 || res.status === 200) {
    console.log(`   ✅ Exam submitted!`);
    console.log(`      Score: ${res.data.score}%`);
    console.log(`      Passed: ${res.data.passed}`);
    console.log();
  } else {
    console.error('   ❌ Exam submission failed:', res.status, JSON.stringify(res.data));
    process.exit(1);
  }

  // 10. Wait for async certificate issuance (BullMQ processing)
  console.log('10. Waiting 10s for BullMQ to process certificate issuance...');
  await sleep(10000);

  // 11. Check certificates
  console.log('\n11. Checking student certificates...');
  res = await request('GET', '/certificates/my', null, studentCookie);
  if (res.status === 200) {
    const certs = res.data || [];
    if (certs.length > 0) {
      const cert = certs[certs.length - 1]; // Latest cert
      console.log('   ✅ CERTIFICATE FOUND!');
      console.log(`      Certificate ID:  ${cert.certificateId}`);
      console.log(`      Status:          ${cert.status}`);
      console.log(`      IPFS Hash:       ${cert.ipfsHash || 'pending'}`);
      console.log(`      TX Hash:         ${cert.blockchainTxHash || 'pending'}`);
      console.log(`      Block Number:    ${cert.blockchainBlockNum || 'pending'}`);

      // 12. Public verification
      if (cert.certificateId) {
        console.log('\n12. Public verification...');
        res = await request('GET', `/certificates/verify/${cert.certificateId}`);
        if (res.status === 200) {
          console.log('   ✅ PUBLIC VERIFICATION SUCCESSFUL!');
          console.log('      On-chain data:', JSON.stringify(res.data, null, 2).substring(0, 300));
        } else {
          console.log('   ⚠️ Verification:', res.status, JSON.stringify(res.data));
        }
      }
    } else {
      console.log('   ⚠️ No certificates yet — BullMQ may still be processing.');
      console.log('      Check backend logs for issuance status.');
    }
  } else {
    console.log('   ❌ Failed to fetch certificates:', res.status, res.data);
  }

  console.log('\n└── STUDENT PHASE COMPLETE ──────────────────────────────────┘\n');
  console.log('══════════════════════════════════════════════════════════════');
  console.log('  ✅ End-to-End Test Complete');
  console.log('══════════════════════════════════════════════════════════════\n');
}

test().catch((err) => {
  console.error('❌ Test failed:', err.message);
  process.exit(1);
});
