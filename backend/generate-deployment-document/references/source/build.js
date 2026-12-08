const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, Header, Footer,
  AlignmentType, WidthType, BorderStyle, ShadingType, PageNumber, TabStopType, ExternalHyperlink,
  VerticalAlign, PageBreak, TableLayoutType,
} = require('docx');

const MEDIA = path.join(__dirname, '..', 'assets');
const OUT = process.argv[2] || path.join(__dirname, '..', 'deployment-document-reference.docx');

// Lean brand colors, sampled from the logo
const NAVY = '111C4E', BLUE = '244392';
const INK = '1F2433', MUTED = '6B7085', LINE = 'D7DBE8', ZEBRA = 'F5F6FA', TINT = 'EEF1F8';
const GREEN_BG = 'E6F4EA', GREEN = '1E7B3C', AMBER_BG = 'FFF4D6', AMBER = '8A5A00', RED_BG = 'FBE9EB', RED = 'A3242F';
const FONT = 'Arial', MONO = 'Courier New';

const PAGE_W = 11906, MARGIN = 1134; // A4, 2 cm margins
const W = PAGE_W - 2 * MARGIN;       // 9638 DXA content width

const img = (f, w, h, type = 'png') => new ImageRun({ type, data: fs.readFileSync(path.join(MEDIA, f)), transformation: { width: w, height: h } });

const t = (text, o = {}) => new TextRun({ text, font: o.mono ? MONO : FONT, size: o.size || 20, bold: o.bold, italics: o.italics, color: o.color || INK });
// Missing or unknown value: bold dark-orange text on an orange highlight, so the PM spots it at a glance.
const MISS_BG = 'FFD9A8', MISS_INK = '7A3300';
const miss = (what, o = {}) => new TextRun({ text: ` MISSING: ${what} `, font: o.mono ? MONO : FONT, size: o.size || 18, bold: true, color: MISS_INK, shading: { type: ShadingType.CLEAR, fill: MISS_BG, color: 'auto' } });
const link = (text, url, o = {}) => new ExternalHyperlink({ link: url, children: [new TextRun({ text, font: FONT, size: o.size || 20, color: BLUE, underline: {} })] });

const p = (children, o = {}) => new Paragraph({
  children: Array.isArray(children) ? children : [children],
  alignment: o.align, spacing: { before: o.before ?? 0, after: o.after ?? 0, line: o.line ?? 264 },
  keepNext: o.keepNext, keepLines: true,
});

const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const thin = { style: BorderStyle.SINGLE, size: 4, color: LINE };

// Section heading: "01  Scope" with a blue number and a navy rule underneath
function h1(num, title, sub) {
  const out = [new Paragraph({
    keepNext: true, spacing: { before: 360, after: sub ? 40 : 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: NAVY, space: 4 } },
    children: [
      new TextRun({ text: String(num).padStart(2, '0') + '   ', font: FONT, size: 26, bold: true, color: BLUE }),
      new TextRun({ text: title, font: FONT, size: 26, bold: true, color: NAVY }),
    ],
  })];
  if (sub) out.push(p(t(sub, { size: 18, color: MUTED, italics: true }), { before: 100, after: 180, keepNext: true }));
  return out;
}
const h2 = (text, o = {}) => new Paragraph({
  keepNext: true, spacing: { before: o.before ?? 200, after: 80 },
  children: [new TextRun({ text, font: FONT, size: 21, bold: true, color: o.color || BLUE })],
});

// Callout box: a shaded single-cell table with a colored left bar
function callout(runs, color = BLUE, bg = TINT) {
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: [W], layout: TableLayoutType.FIXED,
    rows: [new TableRow({ cantSplit: true, children: [new TableCell({
      width: { size: W, type: WidthType.DXA },
      shading: { fill: bg, type: ShadingType.CLEAR, color: 'auto' },
      margins: { top: 100, bottom: 100, left: 180, right: 180 },
      borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 24, color } },
      children: [p(runs)],
    })] })],
  });
}

// Standard data table: navy header, zebra rows, light grid, rows never split across pages
function table(cols, rows, o = {}) {
  const widths = cols.map(c => Math.round(W * c.w));
  widths[widths.length - 1] = W - widths.slice(0, -1).reduce((a, b) => a + b, 0);
  const cell = (content, i, r, isHead, keep) => {
    const c = cols[i];
    let children, fill = isHead ? (o.headFill || NAVY) : (r % 2 ? ZEBRA : 'FFFFFF');
    if (isHead) children = [p(t(content, { bold: true, color: 'FFFFFF', size: 18 }), { align: c.align, keepNext: true })];
    else if (content && content.dd) {
      // Fixed-choice value: plain text with a §kind§ marker that postprocess.py turns into a Word dropdown.
      // One neutral style for every choice, since Word won't restyle the cell when the choice changes.
      children = [p(t(`§${content.dd}§${content.v}`, { color: NAVY, size: 18, bold: !!content.bold }), { align: AlignmentType.CENTER, keepNext: keep })];
    } else if (content instanceof Paragraph) children = [content];
    else if (Array.isArray(content)) children = [p(content, { align: c.align, keepNext: keep })];
    else children = [p(t(content ?? '', { mono: c.mono, size: c.mono ? 17 : 19, color: content ? (c.color || INK) : MUTED, bold: c.bold }), { align: c.align, keepNext: keep })];
    return new TableCell({
      width: { size: widths[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
      shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      borders: { top: thin, bottom: thin, left: thin, right: thin },
      children,
    });
  };
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: cols.map((c, i) => cell(c.h, i, 0, true)) }),
      // Keep short tables in one piece so the header never sits alone at the bottom of a page
      // (otherwise it repeats on the next page and some viewers show it twice).
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => cell(v, i, ri, false, rows.length <= 15 ? ri < rows.length - 1 : ri < 2)) })),
    ],
  });
}
const dd = (kind, v, o = {}) => ({ dd: kind, v, ...o });
const gap = (after = 120) => p(t(''), { after });
const NUM = { h: 'No.', w: 0.07, align: AlignmentType.CENTER };

// ---------- Content (from "Deployment Plan - Provider SP 11 V4.0") ----------
const JIRA = 'https://leansa.atlassian.net/browse/';
const stories = [
  ['PRPJ-1004', 'Add "Returned for Modifications to Provider" to Request Filters'],
  ['PRPJ-1006', 'Add Accepted Requests Tab'],
  ['PRPJ-1007', 'Update the "تم إعادة التقديم بعد الإبطال" Status'],
  ['PRPJ-1005', 'Update Certificate Expiry Handling'],
  ['PRPJ-1225', 'Include the Attached Cover When Exporting the Committee Evaluation Form'],
  ['PRPJ-1232', 'Updates Provider Facility Lists API'],
];
const envVars = [
  ['EMAILOUTBOX__DISPATCHERENABLED', 'true'], ['EMAILOUTBOX__POLLINTERVALSECONDS', '30'],
  ['EMAILOUTBOX__BATCHSIZE', '20'], ['EMAILOUTBOX__MAXATTEMPTS', '6'], ['EMAILOUTBOX__LEASEMINUTES', '5'],
  ['EMAILOUTBOX__SENTRETENTIONDAYS', '30'], ['EMAILOUTBOX__FAILEDRETENTIONDAYS', '90'],
  ['EMAILOUTBOX__BREAKERFAILURETHRESHOLD', '5'], ['EMAILOUTBOX__BACKOFFMINUTES__0', '1'],
  ['EMAILOUTBOX__BACKOFFMINUTES__1', '5'], ['EMAILOUTBOX__BACKOFFMINUTES__2', '15'],
  ['EMAILOUTBOX__BACKOFFMINUTES__3', '60'], ['EMAILOUTBOX__BACKOFFMINUTES__4', '360'],
];
const SP = 'https://leansa-my.sharepoint.com/:u:/g/personal/e-b_mohammed_lean_sa/';

// One block per environment: title row, then label row + one code cell for New / Updated / Removed.
// Every KEY=value is its own line in a single cell, so the whole set copies and pastes in one go.
// Each group's code cell is a lighter tint of its own label color, with the same left bar.
const CODE_INK = '1F2430', GREEN_TINT = 'F3FAF5', AMBER_TINT = 'FFFBEE', RED_TINT = 'FDF4F5';
function envBlock(envName, sets) {
  const full = (children, fill, o = {}) => new TableRow({ cantSplit: true, children: [new TableCell({
    width: { size: W, type: WidthType.DXA },
    shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
    margins: { top: o.pad ?? 90, bottom: o.pad ?? 90, left: 180, right: 180 },
    borders: { top: thin, bottom: thin, left: o.bar ? { style: BorderStyle.SINGLE, size: 18, color: o.bar } : thin, right: thin },
    children,
  })] });
  const label = (text, note, bg, fg) => full([p([t(text, { bold: true, size: 19, color: fg }), ...(note ? [t('   ' + note, { size: 17, italics: true, color: fg })] : [])], { keepNext: true })], bg, { bar: fg });
  const code = (lines, tint, bar, last) => full(lines.length
    ? lines.map(([k, v], i) => p(v && v.missing ? [t(`${k}=`, { mono: true, size: 17, color: CODE_INK }), miss(v.missing, { mono: true, size: 16 })] : t(`${k}=${v}`, { mono: true, size: 17, color: CODE_INK }), { line: 276, keepNext: !(last && i === lines.length - 1) }))
    : [p(t('None in this release', { size: 18, italics: true, color: MUTED }), { keepNext: !last })], lines.length ? tint : 'FFFFFF', { pad: 140, bar });
  return [new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: [W], layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({ cantSplit: true, tableHeader: true, children: [new TableCell({
        width: { size: W, type: WidthType.DXA }, shading: { fill: NAVY, type: ShadingType.CLEAR, color: 'auto' },
        margins: { top: 90, bottom: 90, left: 180, right: 180 }, borders: { top: thin, bottom: thin, left: thin, right: thin },
        children: [p(t(envName, { bold: true, size: 21, color: 'FFFFFF' }), { keepNext: true })],
      })] }),
      label('New parameters', null, GREEN_BG, GREEN), code(sets.add, GREEN_TINT, GREEN),
      label('Updated parameters', null, AMBER_BG, AMBER), code(sets.update, AMBER_TINT, AMBER),
      label('Removed parameters', null, RED_BG, RED), code(sets.remove, RED_TINT, RED, true),
    ],
  }), gap(200)];
}

// ---------- Cover ----------
const cover = [
  p(img('lean-logo.png', 92, 162), { after: 1100 }),
  p(t('DEPLOYMENT DOCUMENT', { size: 20, bold: true, color: BLUE }), { after: 120 }),
  p(t('Product Release', { size: 60, bold: true, color: NAVY }), { line: 240 }),
  p(t('Specification', { size: 60, bold: true, color: NAVY }), { line: 240, after: 240 }),
  new Paragraph({ spacing: { after: 480 }, border: { bottom: { style: BorderStyle.SINGLE, size: 24, color: BLUE, space: 1 } }, indent: { right: W - 1300 }, children: [] }),
  new Table({
    width: { size: 6000, type: WidthType.DXA }, columnWidths: [1800, 4200], layout: TableLayoutType.FIXED,
    rows: [['Project', 'Provider Portal'], ['Product', 'Eligibility Engine'], ['Version', 'Sprint 11']].map(([k, v]) => new TableRow({ children: [
      new TableCell({ width: { size: 1800, type: WidthType.DXA }, borders: { top: none, left: none, right: none, bottom: thin }, margins: { top: 90, bottom: 90, left: 0, right: 120 }, children: [p(t(k.toUpperCase(), { size: 16, bold: true, color: MUTED }))] }),
      new TableCell({ width: { size: 4200, type: WidthType.DXA }, borders: { top: none, left: none, right: none, bottom: thin }, margins: { top: 90, bottom: 90, left: 0, right: 0 }, children: [p(t(v, { size: 22, bold: true, color: NAVY }))] }),
    ] })),
  }),
  p(t(''), { after: 3900 }),
  p(img('lean-lines.png', 300, 48), { align: AlignmentType.RIGHT, after: 120 }),
  p([t('Lean Business Services', { size: 18, bold: true, color: NAVY }), t('   ·   www.lean.sa', { size: 18, color: MUTED })]),
  new Paragraph({ children: [new PageBreak()] }),
];

const prodEnvVars = envVars.map(([k, v]) => k === 'EMAILOUTBOX__LEASEMINUTES' ? [k, { missing: 'Production value' }] : [k, v]);
// ---------- Body ----------
const body = [
  ...h1(1, 'Scope', 'The user stories included in this release.'),
  table([{ h: 'Story', w: 0.17, bold: true, color: NAVY }, { h: 'User Story', w: 0.83 }],
    stories.map(([k, s]) => [[new ExternalHyperlink({ link: JIRA + k, children: [new TextRun({ text: k, font: FONT, size: 19, bold: true, color: BLUE, underline: {} })] })], [k === 'PRPJ-1007' ? new ExternalHyperlink({ link: JIRA + k, children: [
      new TextRun({ text: 'Update the “', font: FONT, size: 19, color: BLUE, underline: {} }),
      new TextRun({ text: 'تم إعادة التقديم بعد الإبطال', font: FONT, size: 19, color: BLUE, underline: {}, rightToLeft: true }),
      new TextRun({ text: '” Status', font: FONT, size: 19, color: BLUE, underline: {} })] }) : link(s, JIRA + k, { size: 19 })]])),

  ...h1(2, 'Release Tags', 'Product: Eligibility Engine'),
  table([{ h: 'Application', w: 0.6, bold: true, color: NAVY }, { h: 'Version', w: 0.4, mono: true }],
    [['frontend', '0.0.100'], ['Provider-api', '0.0.208']]),

  ...h1(3, 'DNS'),
  table([NUM, { h: 'DNS', w: 0.73 }, { h: 'Status', w: 0.2, align: AlignmentType.CENTER }], [['', [t('No DNS changes in this release', { size: 19, color: MUTED, italics: true })], '']]),

  ...h1(4, 'Integrations Required', 'New access to an API or a service.'),
  h2('Base URLs', { before: 0 }),
  table([{ h: 'Environment', w: 0.25, bold: true, color: NAVY }, { h: 'Base URL', w: 0.75 }],
    [['Staging', [link('https://internal-api.leanstg.io', 'https://internal-api.leanstg.io', { size: 19 })]],
     ['Production', [link('https://internal-api.lean.sa', 'https://internal-api.lean.sa', { size: 19 })]]]),
  h2('Services'),
  table([NUM, { h: 'Service', w: 0.3 }, { h: 'Service Path', w: 0.47, mono: true }, { h: 'Status', w: 0.16, align: AlignmentType.CENTER }],
    [['1', [miss('service name')], [miss('service path')], dd('status', 'New', { bold: true })]]),
  h2('Endpoints'),
  table([NUM, { h: 'Endpoint', w: 0.77, mono: true }, { h: 'Status', w: 0.16, align: AlignmentType.CENTER }],
    [['1', [miss('endpoint path')], dd('status', 'New', { bold: true })], ['2', [miss('endpoint path')], dd('status', 'New', { bold: true })]]),

  ...h1(5, 'Database Scripts'),
  callout([t('Run the scripts in the order listed, ', { size: 19, color: NAVY }), t('only on the environments shown', { size: 19, bold: true, color: NAVY }), t(' for each one.', { size: 19, color: NAVY })]),
  gap(),
  table([NUM, { h: 'File Name', w: 0.29 }, { h: 'Type', w: 0.15, align: AlignmentType.CENTER }, { h: 'Database', w: 0.24, mono: true }, { h: 'Environments', w: 0.25, align: AlignmentType.CENTER }], [
    ['1', [link('Sprint11_Schema.sql', SP + 'IQDbFGdh7PmOTJQlVUHoN4X5Af5yX2OQ57k8HSSnXuaQ4m4?e=26sqWg', { size: 19 })], dd('scriptType', 'Schema'), 'EligibilityEngine', dd('env', 'Staging and Production')],
    ['2', [link('Sprint11_Seed.sql', SP + 'IQDf9-2aOjVyT4ONPS1I_V5IAQ73bDDmfy6vtfAgGeDZbjE?e=0cYQZa', { size: 19 })], dd('scriptType', 'Seed Data'), 'EligibilityEngine', dd('env', 'Production only')],
  ]),

  ...h1(6, 'Environment Variables', 'Only new, changed or removed keys for this release, per application and environment.'),
  callout([t('Application: ', { size: 19, color: NAVY }), t('Provider-api', { size: 19, bold: true, color: NAVY }), t('   ·   Product: Eligibility Engine', { size: 19, color: MUTED })]),
  gap(),
  ...envBlock('Staging', { add: envVars, update: [], remove: [] }),
  ...envBlock('Production', { add: prodEnvVars, update: [], remove: [] }),

  ...h1(7, 'Deployment Plan', 'Steps in order. Each step is done by its owner before the next one starts.'),
  table([NUM, { h: 'Task', w: 0.68 }, { h: 'Owner', w: 0.25, align: AlignmentType.CENTER }], [
    ['1', 'Stop current services', dd('owner', 'Integration', { bold: true })],
    ['2', 'Run the scripts in section 05 (Database Scripts), each on its listed environments', dd('owner', 'DBA', { bold: true })],
    ['3', 'Update Coderz versions (section 02)', dd('owner', 'SRE', { bold: true })],
    ['4', 'Publish APIs to Staging and Production, if any (section 09)', dd('owner', 'Integration', { bold: true })],
    ['5', 'Start services again', dd('owner', 'Integration', { bold: true })],
    ['6', 'Test integration', dd('owner', 'Operation', { bold: true })],
  ]),

  ...h1(8, 'Rollback Plan'),
  table([NUM, { h: 'Task', w: 0.68 }, { h: 'Owner', w: 0.25, align: AlignmentType.CENTER }], [
    ['1', 'Revert Coderz versions', dd('owner', 'SRE', { bold: true })],
    ['2', [t('Run ', { size: 19 }), link('Sprint11_Rollback.sql', SP + 'IQB0fSqQqy5gSKd6eydw_RpsAe996D75OF3DO94zoyObSvU?e=L5ElPx', { size: 19 })], dd('owner', 'DBA', { bold: true })],
  ]),

  ...h1(9, 'APIs to Publish', 'New APIs to publish to Staging and Production, or existing APIs to update.'),
  table([NUM, { h: 'API', w: 0.55 }, { h: 'Environments', w: 0.22 }, { h: 'Action', w: 0.16, align: AlignmentType.CENTER }],
    [['', [t('None in this release', { size: 19, color: MUTED, italics: true })], '', '']]),
];

// ---------- Header / footer ----------
// Header/footer as a borderless two-column table: left content in one cell, right-aligned content in the other.
// Works the same in Word and LibreOffice, whatever tab stops the Header/Footer styles define.
const HF_LEFT = 4500;
function hfRow(left, right, rule) {
  const cell = (children, w, align) => new TableCell({
    width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.BOTTOM,
    margins: { top: 0, bottom: 60, left: 0, right: 0 },
    borders: { top: rule === 'top' ? thin : none, bottom: rule === 'bottom' ? thin : none, left: none, right: none },
    children: [new Paragraph({ alignment: align, spacing: { before: rule === 'top' ? 80 : 0, after: 0 }, children: left === children ? left : children })],
  });
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: [HF_LEFT, W - HF_LEFT], layout: TableLayoutType.FIXED,
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: [new TableRow({ children: [cell(left, HF_LEFT, AlignmentType.LEFT), cell(right, W - HF_LEFT, AlignmentType.RIGHT)] })],
  });
}
const header = new Header({ children: [
  hfRow([img('lean-mark.png', 26, 26)], [new TextRun({ text: 'Deployment Document  ·  Provider Portal  ·  Sprint 11', font: FONT, size: 16, color: MUTED })], 'bottom'),
  new Paragraph({ spacing: { after: 0 }, children: [] }),
] });
const footer = new Footer({ children: [
  hfRow([new TextRun({ text: 'Lean Business Services', font: FONT, size: 16, color: MUTED })],
        [new TextRun({ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], font: FONT, size: 16, color: MUTED })], 'top'),
  new Paragraph({ spacing: { after: 0 }, children: [] }),
] });

const doc = new Document({
  creator: 'Lean Business Services', title: 'Product Release Specification',
  styles: { default: { document: { run: { font: FONT, size: 20, color: INK } } } },
  sections: [{
    properties: { titlePage: true, page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1474, bottom: 1418, left: MARGIN, right: MARGIN, header: 567, footer: 567 } } },
    headers: { default: header, first: new Header({ children: [new Paragraph({ children: [] })] }) },
    footers: { default: footer, first: new Footer({ children: [new Paragraph({ children: [] })] }) },
    children: [...cover, ...body],
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('wrote', OUT); });
