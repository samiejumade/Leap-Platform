import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';

interface CertificateData {
  certificateId: string;
  studentName:   string;
  courseName:    string;
  institution:   string;
  issuedAt:      string;
  logoUrl?:      string;
}

// Load Woxsen logo once at startup
function loadLogoBase64(): string {
  try {
    const logoPath = path.join(__dirname, '..', '..', '..', '..', 'assets', 'woxsen_logo.png');
    if (fs.existsSync(logoPath)) {
      const buf = fs.readFileSync(logoPath);
      return 'data:image/png;base64,' + buf.toString('base64');
    }
  } catch {}
  // Fallback: embedded base64 Woxsen logo
  return WOXSEN_LOGO_B64;
}

// Woxsen University logo — base64 embedded for reliable offline rendering
const WOXSEN_LOGO_B64 = `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgODAiPgogIDxzdHlsZT4KICAgIC53e2ZvbnQ6Ym9sZCA2MHB4IHNlcmlmO2ZpbGw6I0MwMjAyMDt9CiAgICAudXtmb250OmJvbGQgNjBweCBzZXJpZjtmaWxsOiMyMzIzMjM7fQogICAgLnRleHR7Zm9udDpib2xkIDEycHggc2Fucy1zZXJpZjtmaWxsOiMyMzIzMjM7bGV0dGVyLXNwYWNpbmc6M3B4O30KICAgIC5zdWJ7Zm9udDo4cHggc2Fucy1zZXJpZjtmaWxsOiM0NDQ7bGV0dGVyLXNwYWNpbmc6MnB4O30KICAgIC5nbG9iZXtmaWxsOiM5OTk7fQogIDwvc3R5bGU+CiAgPHRleHQgeD0iNSIgeT0iNjUiIGNsYXNzPSJ3Ij5XPC90ZXh0PgogIDxlbGxpcHNlIGN4PSIxNTAiIGN5PSIxNSIgcng9IjE4IiByeT0iMTgiIGNsYXNzPSJnbG9iZSIvPgogIDx0ZXh0IHg9IjExMCIgeT0iNjUiIGNsYXNzPSJ1Ij5VPC90ZXh0PgogIDx0ZXh0IHg9IjUiIHk9Ijc3IiBjbGFzcz0idGV4dCI+V09YU0VOPC90ZXh0PgogIDx0ZXh0IHg9IjUiIHk9Ijg3IiBjbGFzcz0ic3ViIj5VTklWRVJTSVRZPC90ZXh0Pgo8L3N2Zz4=`;

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly logoDataUrl: string;

  constructor(private readonly config: ConfigService) {
    this.logoDataUrl = loadLogoBase64();
  }

  async generateCertificatePdf(data: CertificateData): Promise<Buffer> {
    this.logger.log(`Generating PDF for certificate: ${data.certificateId}`);

    const html = this.buildCertificateHtml(data);

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const pdfBuffer = await page.pdf({
        format: 'A4',
        landscape: true,
        printBackground: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
      });
      this.logger.log(`PDF generated for ${data.certificateId} (${pdfBuffer.length} bytes)`);
      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }

  private buildCertificateHtml(data: CertificateData): string {
    const logoSrc = data.logoUrl || this.logoDataUrl || WOXSEN_LOGO_B64;
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;600&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 297mm; height: 210mm;
      overflow: hidden;
      page-break-inside: avoid;
    }
    body {
      background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      font-family: 'Inter', sans-serif;
      display: flex; align-items: center; justify-content: center;
      position: relative;
    }
    .border-frame {
      position: absolute; inset: 12px;
      border: 2px solid rgba(255,215,0,0.5);
      border-radius: 8px;
    }
    .inner-border {
      position: absolute; inset: 18px;
      border: 1px solid rgba(255,215,0,0.25);
      border-radius: 6px;
    }
    .content {
      text-align: center; padding: 32px 40px;
      z-index: 10; position: relative; width: 100%;
    }
    /* ── Logo ─────────────────────────────────────────── */
    .logo-wrap {
      position: absolute;
      top: 22px; right: 30px;
      z-index: 20;
      background: rgba(255,255,255,0.92);
      border-radius: 10px;
      padding: 6px 10px;
      display: flex; flex-direction: column; align-items: center;
      box-shadow: 0 2px 12px rgba(0,0,0,0.3);
    }
    .logo-wrap img {
      width: 100px;
      height: auto;
      display: block;
    }
    /* ── Text styles ──────────────────────────────────── */
    .institution {
      font-family: 'Inter', sans-serif;
      font-size: 13px; font-weight: 600; letter-spacing: 4px;
      color: rgba(255,215,0,0.8); text-transform: uppercase; margin-bottom: 16px;
    }
    .title {
      font-family: 'Playfair Display', serif;
      font-size: 42px; color: #ffffff;
      font-weight: 400; letter-spacing: 2px; margin-bottom: 6px;
    }
    .subtitle {
      font-size: 13px; color: rgba(255,255,255,0.6);
      letter-spacing: 3px; text-transform: uppercase; margin-bottom: 28px;
    }
    .presented-to {
      font-size: 12px; color: rgba(255,255,255,0.5); margin-bottom: 6px;
      text-transform: uppercase; letter-spacing: 2px;
    }
    .student-name {
      font-family: 'Playfair Display', serif;
      font-size: 38px; font-style: italic;
      color: #ffd700; margin-bottom: 18px; line-height: 1.2;
    }
    .completion-text {
      font-size: 13px; color: rgba(255,255,255,0.7); margin-bottom: 6px;
    }
    .course-name {
      font-family: 'Playfair Display', serif;
      font-size: 22px; color: #ffffff; font-weight: 700; margin-bottom: 24px;
    }
    .divider {
      width: 200px; height: 1px;
      background: linear-gradient(90deg, transparent, #ffd700, transparent);
      margin: 0 auto 18px;
    }
    .meta {
      display: flex; justify-content: center; gap: 60px; margin-bottom: 10px;
    }
    .meta-item { text-align: center; }
    .meta-label { font-size: 10px; color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 2px; }
    .meta-value { font-size: 12px; color: rgba(255,255,255,0.8); margin-top: 3px; }
    .cert-id {
      font-size: 9px; color: rgba(255,255,255,0.3); margin-top: 8px;
      letter-spacing: 1px;
    }
    .blockchain-badge {
      display: inline-block; margin-top: 8px;
      padding: 3px 12px; border-radius: 20px;
      border: 1px solid rgba(255,215,0,0.4);
      font-size: 9px; color: rgba(255,215,0,0.7);
      letter-spacing: 2px; text-transform: uppercase;
    }
    /* ── Decorations ─────────────────────────────────── */
    .circle-deco {
      position: absolute;
      border-radius: 50%;
      opacity: 0.04;
    }
    .c1 { width: 300px; height: 300px; background: #ffd700; top: -100px; right: -80px; }
    .c2 { width: 200px; height: 200px; background: #667eea; bottom: -60px; left: -40px; }
  </style>
</head>
<body>
  <div class="circle-deco c1"></div>
  <div class="circle-deco c2"></div>
  <div class="border-frame"></div>
  <div class="inner-border"></div>

  <!-- Woxsen University Logo -->
  <div class="logo-wrap">
    <img src="${logoSrc}" alt="Woxsen University" />
  </div>

  <div class="content">
    <div class="institution">✦ ${data.institution} ✦</div>
    <div class="title">Certificate of Completion</div>
    <div class="subtitle">This is to proudly certify that</div>
    <div class="presented-to">Presented to</div>
    <div class="student-name">${data.studentName}</div>
    <div class="completion-text">has successfully completed the course</div>
    <div class="course-name">${data.courseName}</div>
    <div class="divider"></div>
    <div class="meta">
      <div class="meta-item">
        <div class="meta-label">Date of Issue</div>
        <div class="meta-value">${data.issuedAt}</div>
      </div>
      <div class="meta-item">
        <div class="meta-label">Issued By</div>
        <div class="meta-value">${data.institution}</div>
      </div>
      <div class="meta-item">
        <div class="meta-label">Verification</div>
        <div class="meta-value">Blockchain Verified ✓</div>
      </div>
    </div>
    <div class="cert-id">Certificate ID: ${data.certificateId}</div>
    <div class="blockchain-badge">⛓ Hyperledger Besu · Immutable Record</div>
  </div>
</body>
</html>`;
  }
}
