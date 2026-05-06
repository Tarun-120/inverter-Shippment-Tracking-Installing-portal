const fs = require('fs');
const path = require('path');
const data = require('./data.json');

// Read and convert logo to base64
const logoPath = path.join(__dirname, '..', 'assets', 'Unity Logo Black.png');
const logoBase64 = fs.readFileSync(logoPath).toString('base64');
const unityLogo = `data:image/png;base64,${logoBase64}`;

function formatDate(isoString) {
  if (!isoString || isoString === '-') return '-';
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    target: "Indian/Mauritius", // close enough fallback
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function generateHtml() {
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    body {
      font-family: 'Inter', sans-serif;
      background-color: #f8fafc;
      color: #0f172a;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      background: white;
      width: 210mm;
      min-height: 297mm;
      display: block;
      margin: 0 auto;
      margin-bottom: 0.5cm;
      box-shadow: 0 0 0.5cm rgba(0,0,0,0.1);
      padding: 20mm;
      box-sizing: border-box;
      position: relative;
    }
    @page {
      size: A4;
      margin: 0;
    }
    @media print {
      body { margin: 0; background-color: white; }
      .page {
        margin: 0;
        box-shadow: none;
        page-break-after: always;
      }
      .no-break { page-break-inside: avoid; }
    }
    h1, h2, h3 { color: #065f46; margin-top: 0; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #10b981;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .logo-container {
      display: flex;
      align-items: center;
      height: 45px;
    }
    .logo {
      height: 45px;
      width: auto;
      object-fit: contain;
    }
    .title-block {
      text-align: center;
      margin-bottom: 30px;
    }
    .main-title {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    .sub-title {
      font-size: 14px;
      color: #64748b;
    }
    
    .section-title {
      font-size: 16px;
      font-weight: 700;
      text-transform: uppercase;
      background-color: #ecfdf5;
      color: #047857;
      padding: 8px 12px;
      border-left: 4px solid #10b981;
      margin-bottom: 15px;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 25px;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #e2e8f0;
      padding: 10px 12px;
      text-align: left;
    }
    th {
      background-color: #f8fafc;
      font-weight: 600;
      color: #475569;
      width: 35%;
    }
    td { color: #1e293b; font-weight: 500; }
    
    .status-badge {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 9999px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      background-color: #d1fae5;
      color: #047857;
    }
    
    .checklist-table { width: 100%; }
    .checklist-table th { background-color: #10b981; color: white; border-color: #059669; }
    .checklist-table td { border-color: #cbd5e1; vertical-align: top; }
    
    .stage-summary th { text-transform: uppercase; font-size: 11px; }
    
      /* .photo-box and children removed */

    
    .signatures-box {
      display: flex;
      justify-content: space-between;
      margin-top: 50px;
      gap: 30px;
    }
    .signature-card {
      flex: 1;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 20px;
      text-align: center;
    }
      /* .signature-image removed */

    .signature-name {
      font-weight: 700;
      font-size: 14px;
      margin-bottom: 2px;
    }
    .signature-role {
      font-size: 12px;
      color: #64748b;
      margin-bottom: 10px;
    }
    .signature-date {
      font-size: 11px;
      color: #94a3b8;
    }
    
    .footer {
      position: absolute;
      bottom: 20px;
      left: 20px;
      right: 20px;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #94a3b8;
      border-top: 1px solid #e2e8f0;
      padding-top: 10px;
    }
    
    .qr-box {
      text-align: center;
      margin-top: 40px;
    }
    .qr-placeholder {
      display: inline-block;
      width: 100px;
      height: 100px;
      background-color: #f8fafc;
      border: 2px dashed #cbd5e1;
      border-radius: 8px;
      padding: 10px;
    }
  `;

  let html = `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Handover Document - ${data.bess.serial_number}</title>
    <style>${css}</style>
  </head>
  <body>
  `;

  // PAGE 1: COVER & SUMMARY
  html += `
  <div class="page">
    <div class="header">
      <div class="logo-container">
        <img src="${unityLogo}" class="logo" alt="Logo" />
      </div>
      <div class="logo-container text-right">
        <h2 style="color: #64748b; margin: 0; font-size: 14px;">BESS Handover</h2>
      </div>
    </div>
    
    <div class="title-block">
      <div class="main-title">BESS FINAL HANDOVER CERTIFICATE</div>
      <div class="sub-title">Date: ${formatDate(data.generated_at)}</div>
    </div>
    
    
    <div class="section-title">1. Equipment & Site Details</div>
    <table>
      <tr>
        <th>Serial Number</th>
        <td>${data.bess.serial_number}</td>
        <th>Model Number</th>
        <td>${data.bess.model_number}</td>
      </tr>
      <tr>
        <th>Capacity</th>
        <td>${data.bess.model_capacity_kwh} kWh</td>
        <th>Final Status</th>
        <td><span class="status-badge">${data.bess.current_stage.replace(/_/g, ' ')}</span></td>
      </tr>
      <tr>
        <th>Location</th>
        <td>${data.bess.city}, ${data.bess.country}</td>
        <th>Site Coordinates</th>
        <td>${data.bess.site_latitude || '-'} / ${data.bess.site_longitude || '-'}</td>
      </tr>
    </table>
    
    <div class="section-title">2. Stage Completion Summary</div>
    <table class="stage-summary">
      <tr>
        <th>Installation Stage</th>
        <th style="width:15%; text-align:center;">Total Steps</th>
        <th style="width:15%; text-align:center;">Completed</th>
        <th style="width:20%; text-align:center;">Status</th>
      </tr>
      ${data.qr_payload.stage_summary.map(s => `
      <tr>
        <td style="font-weight: 600;">${s.stage.replace(/_/g, ' ')}</td>
        <td style="text-align:center;">${s.total_items}</td>
        <td style="text-align:center;">${s.completed_items}</td>
        <td style="text-align:center;">
          <span class="status-badge" style="background-color: ${s.pending_items === 0 ? '#d1fae5' : '#fef3c7'}; color: ${s.pending_items === 0 ? '#047857' : '#d97706'};">
            ${s.pending_items === 0 ? 'COMPLETED' : 'PENDING'}
          </span>
        </td>
      </tr>
      `).join('')}
    </table>
    
    <div class="signatures-box">
      ${data.signatures.map(sig => `
      <div class="signature-card">
        <div class="signature-role">${sig.role.replace(/_/g, ' ')}</div>
        <div class="signature-name">${sig.signed_by_name}</div>
        <!-- Signature image removed -->

      </div>
      `).join('')}
    </div>
    
    <div class="qr-box">
      <div class="sub-title" style="margin-bottom: 10px;">Verify Authenticity</div>
      <div class="qr-placeholder">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="#94a3b8" class="w-10 h-10" style="width: 100%; height: 100%;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75v-.75zM16.5 6.75h.75v.75h-.75v-.75zM13.5 13.5h.75v.75h-.75v-.75zM13.5 19.5h.75v.75h-.75v-.75zM19.5 13.5h.75v.75h-.75v-.75zM19.5 19.5h.75v.75h-.75v-.75zM16.5 16.5h.75v.75h-.75v-.75z" />
        </svg>
      </div>
    </div>
    
    <div class="footer">
      <div>BESS Delivery Platform</div>
      <div>Page 1</div>
    </div>
  </div>
  `;

  // PAGE 2+: DETAILED CHECKLIST
  let pageNum = 2;

  data.stages.forEach(stage => {
    html += `
    <div class="page no-break">
      <div class="header">
        <div class="logo-container">
          <img src="${unityLogo}" class="logo" alt="Logo" style="height: 30px;" />
        </div>
        <div class="logo-container text-right">
          <span style="color: #64748b; font-size: 11px;">Serial: ${data.bess.serial_number}</span>
        </div>
      </div>
      
      <div class="section-title">Detailed Checklist - ${stage.stage.replace(/_/g, ' ')}</div>
      
      <table class="checklist-table">
        <tr>
          <th style="width: 5%;">#</th>
          <th style="width: 40%;">Task / Requirement</th>
          <th style="width: 15%;">Status</th>
          <th style="width: 25%;">Notes</th>
          <!-- Evidence column removed -->
        </tr>
      ${stage.items.map((item, index) => {
      const isCompleted = item.is_checked === true || item.status === 'COMPLETED';
      return `
        <tr>
          <td>${index + 1}</td>
          <td style="font-weight: 500;">${item.item_text || item.task_name || '-'}</td>
          <td>
            <span class="status-badge" style="background-color: ${isCompleted ? '#d1fae5' : '#fef3c7'}; color: ${isCompleted ? '#047857' : '#d97706'};">
              ${isCompleted ? 'COMPLETED' : 'PENDING'}
            </span>
          </td>
          <td style="font-size: 11px; color: #475569;">${item.notes || '-'}</td>
        </tr>
      `}).join('')}

      </table>
      
      <div class="footer">
        <div>BESS Delivery Platform</div>
        <div>Page ${pageNum++}</div>
      </div>
    </div>
    `;
  });

  html += `
  </body>
  </html>
  `;

  fs.writeFileSync(path.join(__dirname, 'handover_document.html'), html);
  console.log('Successfully generated handover_document.html');
}

generateHtml();

// --- PDF Generation ---
const puppeteer = require('puppeteer');

(async () => {
  try {
    console.log('Generating PDF using Puppeteer...');
    const browser = await puppeteer.launch({
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none']
    });
    const page = await browser.newPage();

    const fileUrl = 'file:///' + path.join(__dirname, 'handover_document.html').replace(/\\\\/g, '/');
    await page.goto(fileUrl, { waitUntil: 'networkidle0' });

    await page.evaluateHandle('document.fonts.ready');

    const pdfPath = path.join(__dirname, 'handover_document.pdf');
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' }
    });

    console.log('Successfully generated handover_document.pdf');

    await browser.close();
  } catch (e) {
    console.error('Error generating PDF:', e);
  }
})();
