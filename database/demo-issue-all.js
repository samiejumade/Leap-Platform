/**
 * MetaLearn — Bulk Demo Certificate Issuance
 * ════════════════════════════════════════════════════════
 * Issues 5 blockchain certificates (one per new course)
 * for DIFFERENT demo students so admin panel shows a rich
 * certificate management dashboard for the management demo.
 *
 * Run:  node database/demo-issue-all.js
 * ════════════════════════════════════════════════════════
 */

const http = require('http');
const API  = 'http://localhost:3001/api/v1';

function request(method, path, body, cookie) {
  return new Promise((resolve, reject) => {
    const url  = new URL(API + path);
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: url.hostname,
      port:     url.port,
      path:     url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(cookie ? { Cookie: cookie } : {}),
        ...(data   ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };
    const req = http.request(opts, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        const cookies = res.headers['set-cookie'] || [];
        try   { resolve({ status: res.statusCode, data: raw ? JSON.parse(raw) : null, cookies }); }
        catch { resolve({ status: res.statusCode, data: raw, cookies }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function extractCookie(cookies) {
  const c = cookies.find((c) => c.startsWith('access_token='));
  return c ? c.split(';')[0] : '';
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// 5 demo students — one per course
const DEMO_STUDENTS = [
  { email: 'arjun.mehta@woxsen.edu.in',   password: 'Demo@1234', fullName: 'Arjun Mehta',    role: 'student' },
  { email: 'priya.sharma@woxsen.edu.in',  password: 'Demo@1234', fullName: 'Priya Sharma',   role: 'student' },
  { email: 'rahul.gupta@woxsen.edu.in',   password: 'Demo@1234', fullName: 'Rahul Gupta',    role: 'student' },
  { email: 'sneha.patel@woxsen.edu.in',   password: 'Demo@1234', fullName: 'Sneha Patel',    role: 'student' },
  { email: 'vikram.singh@woxsen.edu.in',  password: 'Demo@1234', fullName: 'Vikram Singh',   role: 'student' },
];

// Target course titles (partial match)
const TARGET_TITLES = [
  'Smart Contract Development',
  'DeFi & Web3 Finance',
  'NFT & Digital Assets',
  'Blockchain in Healthcare',
  'Blockchain Fundamentals',  // original course (5th slot)
];

async function issueAll() {
  console.log('\n🚀 MetaLearn — Bulk Demo Certificate Issuance');
  console.log('═'.repeat(58));
  console.log('Issuing 5 blockchain certificates for admin panel demo...\n');

  // ── Login as admin ────────────────────────────────────────
  process.stdout.write('🔑 Admin login... ');
  const adminLogin = await request('POST', '/auth/login', {
    email: 'admin@metalearn.io', password: 'Admin@123',
  });
  const adminCookie = extractCookie(adminLogin.cookies);
  if (!adminCookie) { console.error('❌ Admin login failed'); process.exit(1); }
  console.log('✅\n');

  // ── Fetch all courses ─────────────────────────────────────
  process.stdout.write('📚 Fetching courses... ');
  const courseRes = await request('GET', '/courses', null, adminCookie);
  const allCourses = Array.isArray(courseRes.data) ? courseRes.data : [];
  console.log(`Found ${allCourses.length} courses ✅\n`);

  // Match by title keyword (case-insensitive)
  function findCourse(titleKey) {
    return allCourses.find(c => c.title && c.title.toLowerCase().includes(titleKey.toLowerCase().split('&')[0].trim()));
  }

  const results = [];

  for (let i = 0; i < DEMO_STUDENTS.length; i++) {
    const student   = DEMO_STUDENTS[i];
    const titleKey  = TARGET_TITLES[i];
    const course  = findCourse(titleKey);

    console.log(`─── ${i + 1}/5 ───────────────────────────────────────────`);
    console.log(`👤 Student : ${student.fullName} (${student.email})`);

    if (!course) {
      console.log(`❌ Course not found for slug key: ${slugKey}\n`);
      results.push({ student: student.fullName, course: slugKey, status: 'course_not_found' });
      continue;
    }
    console.log(`📚 Course  : ${course.title}`);

    // Step A: Register student (skip if exists)
    let res = await request('POST', '/auth/register', student);
    if (res.status === 409) {
      console.log(`   Student already exists, logging in...`);
    } else if (res.status === 201 || res.status === 200) {
      console.log(`   ✅ Student registered`);
    } else {
      console.log(`   ⚠️  Register: ${res.status}`);
    }

    // Step B: Login as student
    res = await request('POST', '/auth/login', { email: student.email, password: student.password });
    const studentCookie = extractCookie(res.cookies);
    if (!studentCookie) {
      console.log(`   ❌ Student login failed\n`);
      results.push({ student: student.fullName, course: course.title, status: 'login_failed' });
      continue;
    }
    const studentId = res.data?.user?.id || res.data?.id;

    // Get student ID via /auth/me if not in login response
    let studentDbId = studentId;
    if (!studentDbId) {
      const meRes = await request('GET', '/auth/me', null, studentCookie);
      studentDbId = meRes.data?.id;
    }
    console.log(`   ✅ Student ID: ${studentDbId}`);

    // Step C: Enroll
    res = await request('POST', `/courses/${course.id}/enroll`, {}, studentCookie);
    let enrollmentId = res.data?.id;
    if (res.status === 409 || (res.data?.message || '').toLowerCase().includes('already')) {
      // already enrolled — get enrollment
      const enrRes = await request('GET', '/courses/my-enrollments', null, studentCookie);
      const enr = enrRes.data?.find?.(e => e.courseId === course.id);
      enrollmentId = enr?.id;
      console.log(`   ⚠️  Already enrolled (ID: ${enrollmentId})`);
    } else if (res.status === 201 || res.status === 200) {
      enrollmentId = res.data?.id || res.data?.enrollmentId;
      console.log(`   ✅ Enrolled (ID: ${enrollmentId})`);
    } else {
      console.log(`   ⚠️  Enroll: ${res.status} — proceeding to manual issue`);
    }

    // Step D: Mark all lessons complete
    const lessonsRes = await request('GET', `/courses/${course.id}/lessons`, null, studentCookie);
    const lessons = Array.isArray(lessonsRes.data) ? lessonsRes.data
                  : Array.isArray(course.lessons)  ? course.lessons : [];
    for (const lesson of lessons) {
      await request('POST', `/lessons/${lesson.id}/complete`, { timeSpentSeconds: 600 }, studentCookie);
    }
    console.log(`   ✅ Completed ${lessons.length} lessons`);

    // Step E: Check if cert already issued for this student+course
    const existingCerts = await request('GET', '/certificates/my', null, studentCookie);
    const existing = existingCerts.data?.find?.(c => c.courseId === course.id);
    if (existing && existing.status === 'issued' && existing.blockchainTxHash) {
      console.log(`   ✅ Certificate already issued: ${existing.certificateId}`);
      console.log(`   ⛓  TX: ${existing.blockchainTxHash}\n`);
      results.push({ student: student.fullName, course: course.title, certId: existing.certificateId, txHash: existing.blockchainTxHash, status: 'already_issued' });
      continue;
    }

    // Step F: Admin manual issue
    console.log(`   ⛓  Issuing certificate on Hyperledger Besu...`);
    const issueRes = await request('POST', '/certificates/issue', {
      studentId: studentDbId,
      courseId: course.id,
      enrollmentId: enrollmentId || 'demo',
    }, adminCookie);

    if (issueRes.status === 201 || issueRes.status === 200) {
      const certData = issueRes.data;
      console.log(`   ✅ Issued: ${certData.certificateId}`);

      // Wait for blockchain TX (poll for up to 30s)
      let finalCert = certData;
      if (!certData.blockchainTxHash) {
        process.stdout.write('   ⏳ Waiting for Besu TX');
        for (let t = 0; t < 15; t++) {
          await sleep(2000);
          process.stdout.write('.');
          const poll = await request('GET', `/certificates/${certData.id}`, null, adminCookie);
          if (poll.data?.blockchainTxHash) { finalCert = poll.data; break; }
        }
        console.log();
      }

      const txHash = finalCert.blockchainTxHash || certData.blockchainTxHash;
      console.log(`   ⛓  TX Hash: ${txHash || '(still processing)'}`);
      results.push({ student: student.fullName, course: course.title, certId: finalCert.certificateId, txHash, status: 'issued' });
    } else {
      console.log(`   ❌ Issue failed: ${issueRes.status} ${JSON.stringify(issueRes.data)?.substring(0, 200)}`);
      results.push({ student: student.fullName, course: course.title, status: 'issue_failed' });
    }
    console.log();
  }

  // ── Summary ──────────────────────────────────────────────
  console.log('═'.repeat(58));
  console.log('📊 SUMMARY — Admin Certificate Management Panel\n');
  console.log(' Student              | Course                        | CertID           | Status');
  console.log('─'.repeat(90));
  for (const r of results) {
    const name   = r.student.padEnd(20);
    const course = (r.course || '').substring(0, 28).padEnd(30);
    const certId = (r.certId || '—').padEnd(18);
    const status = r.status;
    console.log(` ${name} | ${course} | ${certId} | ${status}`);
  }
  console.log('\n✅ Done! Open http://localhost:3000 → Login as admin → Admin → Certificate Management');
  console.log('   You will see all 5 certificates with ⛓ On-Chain badges!\n');
}

issueAll().catch(err => {
  console.error('\n❌ Script failed:', err.message);
  process.exit(1);
});
