const http = require('http');
const API = 'http://localhost:3001/api/v1';

function req(method, path, body, cookie) {
  return new Promise((resolve, reject) => {
    const url = new URL(API + path);
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: url.hostname, port: url.port, path: url.pathname, method,
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) },
    };
    const r = http.request(opts, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        const cookies = res.headers['set-cookie'] || [];
        try { resolve({ s: res.statusCode, d: JSON.parse(raw), c: cookies }); }
        catch { resolve({ s: res.statusCode, d: raw, c: cookies }); }
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

function cookie(cookies) { const c = cookies.find(c => c.startsWith('access_token=')); return c ? c.split(';')[0] : ''; }

async function go() {
  // Login as admin
  let r = await req('POST', '/auth/login', { email: 'admin@metalearn.io', password: 'Admin@123' });
  const ac = cookie(r.c);

  // Create a fresh minimal course
  r = await req('POST', '/courses', { title: 'Debug Course', description: 'test', category: 'Test', difficulty: 'beginner', durationHours: 1, isPublished: true }, ac);
  const cid = r.d.id;
  console.log('Course:', cid);

  // Add one lesson
  r = await req('POST', `/courses/${cid}/lessons`, { title: 'Debug Lesson', contentType: 'article', contentUrl: '#', description: 'test', durationMinutes: 5, orderIndex: 1 }, ac);
  const lid = r.d.id;
  console.log('Lesson:', lid);

  // Login as student
  r = await req('POST', '/auth/login', { email: 'samir.woxsen@gmail.com', password: 'Samir@123' });
  const sc = cookie(r.c);

  // Enroll
  r = await req('POST', `/courses/${cid}/enroll`, null, sc);
  console.log('Enroll:', r.s, JSON.stringify(r.d).substring(0, 100));

  // Complete the lesson
  console.log('\nCompleting lesson...');
  r = await req('POST', `/lessons/${lid}/complete`, {}, sc);
  console.log('Complete status:', r.s);
  console.log('Complete data:', JSON.stringify(r.d, null, 2));
}

go().catch(e => console.error(e));
