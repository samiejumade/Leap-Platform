/**
 * MetaLearn — Extended Database Seeder (adds 4 more courses)
 * Run while the backend is running on port 3001:
 *   node database/seed-courses.js
 *
 * Adds:
 *  1. Smart Contract Development (Technology, intermediate)
 *  2. DeFi & Web3 Finance       (Finance, beginner)
 *  3. NFT & Digital Assets      (Technology, beginner)
 *  4. Blockchain in Healthcare  (Healthcare, advanced)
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

const NEW_COURSES = [
  // ── Course 2 ──────────────────────────────────────────────────────────────
  {
    course: {
      title:       'Smart Contract Development',
      slug:        'smart-contract-development',
      description: 'Write, deploy, and audit production-ready smart contracts with Solidity. Covers ERC standards, security patterns, and gas optimisation.',
      category:    'Technology',
      difficulty:  'intermediate',
      durationHours: 12,
      isPublished:  true,
      price:        0,
      completionRules: { min_lesson_pct: 100, require_exam: true, min_exam_score: 60 },
    },
    lessons: [
      { title: 'Solidity Basics & Data Types',      contentType: 'article', contentUrl: 'https://docs.soliditylang.org', description: 'Variables, types, and control structures.',       durationMinutes: 25, orderIndex: 1 },
      { title: 'Writing ERC-20 & ERC-721 Tokens',  contentType: 'video',   contentUrl: 'https://example.com/erc',       description: 'Build fungible and NFT token contracts.',       durationMinutes: 35, orderIndex: 2 },
      { title: 'Security Patterns & Common Hacks',  contentType: 'article', contentUrl: 'https://example.com/security',  description: 'Reentrancy, overflow, access control bugs.',     durationMinutes: 40, orderIndex: 3 },
    ],
    exam: {
      title:            'Smart Contract Development — Final Exam',
      description:      'Test your Solidity and security knowledge.',
      passingScore:     60,
      maxAttempts:      3,
      timeLimitMinutes: 30,
      questions: [
        { questionText: 'Which keyword makes a function externally visible in Solidity?',      options: [{id:'a',text:'private'},{id:'b',text:'internal'},{id:'c',text:'public'},{id:'d',text:'view'}],           correctAnswer: 'c', points: 1, orderIndex: 1 },
        { questionText: 'What is the ERC-20 standard used for?',                               options: [{id:'a',text:'NFTs'},{id:'b',text:'Fungible tokens'},{id:'c',text:'Governance'},{id:'d',text:'Staking'}],  correctAnswer: 'b', points: 1, orderIndex: 2 },
        { questionText: 'Which attack re-enters a contract before state is updated?',          options: [{id:'a',text:'Phishing'},{id:'b',text:'Overflow'},{id:'c',text:'Reentrancy'},{id:'d',text:'DoS'}],         correctAnswer: 'c', points: 1, orderIndex: 3 },
        { questionText: 'What does the `payable` modifier indicate?',                          options: [{id:'a',text:'Free gas'},{id:'b',text:'Function can receive Ether'},{id:'c',text:'View-only'},{id:'d',text:'Only owner'}], correctAnswer: 'b', points: 1, orderIndex: 4 },
        { questionText: 'What Solidity version pragma ensures compiler compatibility?',        options: [{id:'a',text:'pragma compiler'},{id:'b',text:'use strict'},{id:'c',text:'pragma solidity'},{id:'d',text:'version lock'}], correctAnswer: 'c', points: 1, orderIndex: 5 },
      ],
    },
  },

  // ── Course 3 ──────────────────────────────────────────────────────────────
  {
    course: {
      title:       'DeFi & Web3 Finance',
      slug:        'defi-web3-finance',
      description: 'Explore decentralized finance protocols, yield farming, liquidity pools, and the Web3 financial ecosystem. No prior finance background needed.',
      category:    'Finance',
      difficulty:  'beginner',
      durationHours: 8,
      isPublished:  true,
      price:        0,
      completionRules: { min_lesson_pct: 100, require_exam: true, min_exam_score: 60 },
    },
    lessons: [
      { title: 'What is DeFi?',                 contentType: 'article', contentUrl: 'https://example.com/defi-intro',   description: 'Introduction to decentralised finance.',       durationMinutes: 20, orderIndex: 1 },
      { title: 'Liquidity Pools & AMMs',        contentType: 'video',   contentUrl: 'https://example.com/amm',          description: 'Uniswap, Curve and how AMMs work.',             durationMinutes: 30, orderIndex: 2 },
      { title: 'Risks & Regulations in DeFi',  contentType: 'article', contentUrl: 'https://example.com/defi-risk',    description: 'Smart contract risk, rug pulls, compliance.',  durationMinutes: 25, orderIndex: 3 },
    ],
    exam: {
      title:            'DeFi & Web3 Finance — Final Exam',
      description:      'Test your DeFi knowledge.',
      passingScore:     60,
      maxAttempts:      3,
      timeLimitMinutes: 30,
      questions: [
        { questionText: 'What does DeFi stand for?',                             options: [{id:'a',text:'Digital Finance'},{id:'b',text:'Decentralized Finance'},{id:'c',text:'Direct Finance'},{id:'d',text:'Deflation Finance'}], correctAnswer: 'b', points: 1, orderIndex: 1 },
        { questionText: 'What is an AMM?',                                        options: [{id:'a',text:'Automated Market Maker'},{id:'b',text:'Asset Management Module'},{id:'c',text:'Annual Margin Model'},{id:'d',text:'Assigned Market Mediator'}], correctAnswer: 'a', points: 1, orderIndex: 2 },
        { questionText: 'What is impermanent loss?',                              options: [{id:'a',text:'Loss from hacking'},{id:'b',text:'Opportunity cost from providing liquidity'},{id:'c',text:'Transaction fee'},{id:'d',text:'Network penalty'}], correctAnswer: 'b', points: 1, orderIndex: 3 },
        { questionText: 'Which protocol pioneered decentralized exchange (DEX)?', options: [{id:'a',text:'Bitcoin'},{id:'b',text:'Ethereum'},{id:'c',text:'Uniswap'},{id:'d',text:'Solana'}], correctAnswer: 'c', points: 1, orderIndex: 4 },
        { questionText: 'What is a yield farm in DeFi?',                         options: [{id:'a',text:'A physical farm'},{id:'b',text:'Staking LP tokens to earn rewards'},{id:'c',text:'A hardware wallet'},{id:'d',text:'A centralized exchange'}], correctAnswer: 'b', points: 1, orderIndex: 5 },
      ],
    },
  },

  // ── Course 4 ──────────────────────────────────────────────────────────────
  {
    course: {
      title:       'NFT & Digital Assets',
      slug:        'nft-digital-assets',
      description: 'Master the world of Non-Fungible Tokens. Learn how to create, mint, trade, and value digital assets on the blockchain.',
      category:    'Technology',
      difficulty:  'beginner',
      durationHours: 6,
      isPublished:  true,
      price:        0,
      completionRules: { min_lesson_pct: 100, require_exam: true, min_exam_score: 60 },
    },
    lessons: [
      { title: 'Understanding NFTs',             contentType: 'article', contentUrl: 'https://example.com/nft-intro',   description: 'What makes a token non-fungible.',             durationMinutes: 20, orderIndex: 1 },
      { title: 'Minting & Marketplaces',         contentType: 'video',   contentUrl: 'https://example.com/nft-mint',    description: 'OpenSea, Rarible, and the mint process.',      durationMinutes: 25, orderIndex: 2 },
      { title: 'NFT Valuation & Future Trends',  contentType: 'article', contentUrl: 'https://example.com/nft-value',   description: 'How NFTs are priced and where the market is headed.', durationMinutes: 20, orderIndex: 3 },
    ],
    exam: {
      title:            'NFT & Digital Assets — Final Exam',
      description:      'Prove your NFT expertise.',
      passingScore:     60,
      maxAttempts:      3,
      timeLimitMinutes: 30,
      questions: [
        { questionText: 'What does NFT stand for?',                   options: [{id:'a',text:'New Financial Token'},{id:'b',text:'Non-Fungible Token'},{id:'c',text:'Network File Transfer'},{id:'d',text:'Null Function Type'}], correctAnswer: 'b', points: 1, orderIndex: 1 },
        { questionText: 'Which ERC standard defines NFTs?',           options: [{id:'a',text:'ERC-20'},{id:'b',text:'ERC-721'},{id:'c',text:'ERC-1155'},{id:'d',text:'ERC-777'}], correctAnswer: 'b', points: 1, orderIndex: 2 },
        { questionText: 'On which blockchain were NFTs popularized?',  options: [{id:'a',text:'Bitcoin'},{id:'b',text:'Solana'},{id:'c',text:'Ethereum'},{id:'d',text:'Cardano'}], correctAnswer: 'c', points: 1, orderIndex: 3 },
        { questionText: 'What does "minting" an NFT mean?',           options: [{id:'a',text:'Burning a token'},{id:'b',text:'Sending cryptocurrency'},{id:'c',text:'Recording a new token on the blockchain'},{id:'d',text:'Staking tokens'}], correctAnswer: 'c', points: 1, orderIndex: 4 },
        { questionText: 'Where is NFT ownership stored?',             options: [{id:'a',text:'On a central server'},{id:'b',text:'In IPFS only'},{id:'c',text:'On the blockchain'},{id:'d',text:'In a database'}], correctAnswer: 'c', points: 1, orderIndex: 5 },
      ],
    },
  },

  // ── Course 5 ──────────────────────────────────────────────────────────────
  {
    course: {
      title:       'Blockchain in Healthcare',
      slug:        'blockchain-healthcare',
      description: 'Discover how blockchain is transforming medical records, drug traceability, clinical trials, and patient data privacy in the healthcare sector.',
      category:    'Healthcare',
      difficulty:  'advanced',
      durationHours: 14,
      isPublished:  true,
      price:        0,
      completionRules: { min_lesson_pct: 100, require_exam: true, min_exam_score: 60 },
    },
    lessons: [
      { title: 'Healthcare Data Challenges',      contentType: 'article', contentUrl: 'https://example.com/health-data',   description: 'Fragmentation, privacy, and interoperability.',   durationMinutes: 30, orderIndex: 1 },
      { title: 'Electronic Health Records (EHR) on Blockchain', contentType: 'video', contentUrl: 'https://example.com/ehr', description: 'Self-sovereign patient records.',                durationMinutes: 40, orderIndex: 2 },
      { title: 'Drug Supply Chain Traceability', contentType: 'article', contentUrl: 'https://example.com/drug-trace',    description: 'Combating counterfeit medicines with blockchain.', durationMinutes: 35, orderIndex: 3 },
    ],
    exam: {
      title:            'Blockchain in Healthcare — Final Exam',
      description:      'Demonstrate your healthcare blockchain expertise.',
      passingScore:     60,
      maxAttempts:      3,
      timeLimitMinutes: 30,
      questions: [
        { questionText: 'What is a primary challenge with traditional EHR systems?',              options: [{id:'a',text:'Too fast'},{id:'b',text:'Low cost'},{id:'c',text:'Fragmentation and lack of interoperability'},{id:'d',text:'Overly decentralized'}], correctAnswer: 'c', points: 1, orderIndex: 1 },
        { questionText: 'How does blockchain improve drug supply chains?',                         options: [{id:'a',text:'Faster shipping'},{id:'b',text:'Lower prices'},{id:'c',text:'Immutable traceability of each supply step'},{id:'d',text:'Automated dosage'}], correctAnswer: 'c', points: 1, orderIndex: 2 },
        { questionText: 'What is self-sovereign identity in healthcare?',                          options: [{id:'a',text:'Hospital controls patient data'},{id:'b',text:'Government controls patient data'},{id:'c',text:'Patients control their own data'},{id:'d',text:'Doctors manage records'}], correctAnswer: 'c', points: 1, orderIndex: 3 },
        { questionText: 'Which regulatory standard governs patient data privacy in the US?',       options: [{id:'a',text:'GDPR'},{id:'b',text:'HIPAA'},{id:'c',text:'SOX'},{id:'d',text:'PCI-DSS'}], correctAnswer: 'b', points: 1, orderIndex: 4 },
        { questionText: 'Blockchain clinical trials benefit from which key property?',             options: [{id:'a',text:'Speed'},{id:'b',text:'Cost'},{id:'c',text:'Immutability ensuring trial data integrity'},{id:'d',text:'Anonymity only'}], correctAnswer: 'c', points: 1, orderIndex: 5 },
      ],
    },
  },
];

async function seedCourses() {
  console.log('🌱 MetaLearn — Adding 4 New Courses\n');

  // Login as admin
  console.log('🔑 Logging in as admin...');
  const loginRes = await request('POST', '/auth/login', {
    email: 'admin@metalearn.io', password: 'Admin@123',
  });
  const adminCookie = extractCookie(loginRes.cookies);
  if (!adminCookie) {
    console.error('❌ Could not log in as admin. Is the backend running? Run seed.js first.');
    process.exit(1);
  }
  console.log('   ✅ Admin logged in\n');

  for (const { course, lessons, exam } of NEW_COURSES) {
    console.log(`📚 Creating course: "${course.title}"...`);

    // Create course
    let res = await request('POST', '/courses', course, adminCookie);
    let courseId;

    if (res.status === 201 || res.status === 200) {
      courseId = res.data.id;
      console.log(`   ✅ Course created: ID = ${courseId}`);
    } else if (res.status === 409) {
      console.log(`   ⚠️  Course already exists, fetching ID...`);
      const listRes = await request('GET', '/courses');
      const existing = listRes.data?.find?.((c) => c.slug === course.slug);
      if (existing) { courseId = existing.id; console.log(`   Found: ID = ${courseId}`); }
      else { console.log(`   ❌ Cannot find existing course`); continue; }
    } else {
      console.log(`   ❌ Error: ${JSON.stringify(res.data)}`); continue;
    }

    // Add lessons
    for (const lesson of lessons) {
      res = await request('POST', `/courses/${courseId}/lessons`, lesson, adminCookie);
      if (res.status === 201 || res.status === 200) console.log(`   ✅ Lesson: "${lesson.title}"`);
      else console.log(`   ⚠️  Lesson "${lesson.title}": ${res.status} ${JSON.stringify(res.data)}`);
    }

    // Create exam
    res = await request('POST', `/courses/${courseId}/exam/setup`, exam, adminCookie);
    if (res.status === 201 || res.status === 200) console.log(`   ✅ Exam created with ${exam.questions.length} questions`);
    else console.log(`   ⚠️  Exam: ${res.status} ${JSON.stringify(res.data)}`);

    console.log();
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log('🎉 All 4 courses added! Total courses on platform: 5+\n');
  console.log('   Next step for demo: node database/demo-complete.js');
  console.log('═══════════════════════════════════════════════════════════');
}

seedCourses().catch((err) => {
  console.error('❌ Seeder failed:', err.message);
  process.exit(1);
});
