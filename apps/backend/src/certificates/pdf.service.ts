import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as puppeteer from 'puppeteer';

interface CertificateData {
  certificateId: string;
  studentName:   string;
  courseName:    string;
  institution:   string;
  issuedAt:      string;
  logoUrl?:      string;
}

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);

  constructor(private readonly config: ConfigService) {}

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
      text-align: center; padding: 40px;
      z-index: 10; position: relative;
    }
    .institution {
      font-family: 'Inter', sans-serif;
      font-size: 13px; font-weight: 600; letter-spacing: 4px;
      color: rgba(255,215,0,0.8); text-transform: uppercase; margin-bottom: 20px;
    }
    .title {
      font-family: 'Playfair Display', serif;
      font-size: 42px; color: #ffffff;
      font-weight: 400; letter-spacing: 2px; margin-bottom: 8px;
    }
    .subtitle {
      font-size: 13px; color: rgba(255,255,255,0.6);
      letter-spacing: 3px; text-transform: uppercase; margin-bottom: 32px;
    }
    .presented-to {
      font-size: 12px; color: rgba(255,255,255,0.5); margin-bottom: 8px;
      text-transform: uppercase; letter-spacing: 2px;
    }
    .student-name {
      font-family: 'Playfair Display', serif;
      font-size: 38px; font-style: italic;
      color: #ffd700; margin-bottom: 20px; line-height: 1.2;
    }
    .completion-text {
      font-size: 13px; color: rgba(255,255,255,0.7); margin-bottom: 6px;
    }
    .course-name {
      font-family: 'Playfair Display', serif;
      font-size: 22px; color: #ffffff; font-weight: 700; margin-bottom: 28px;
    }
    .divider {
      width: 200px; height: 1px;
      background: linear-gradient(90deg, transparent, #ffd700, transparent);
      margin: 0 auto 20px;
    }
    .meta {
      display: flex; justify-content: center; gap: 60px; margin-bottom: 12px;
    }
    .meta-item { text-align: center; }
    .meta-label { font-size: 10px; color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 2px; }
    .meta-value { font-size: 12px; color: rgba(255,255,255,0.8); margin-top: 3px; }
    .cert-id {
      font-size: 9px; color: rgba(255,255,255,0.3); margin-top: 10px;
      letter-spacing: 1px;
    }
    .stars { position: absolute; width: 100%; height: 100%; }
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
  </div>
</body>
</html>`;
  }
}
