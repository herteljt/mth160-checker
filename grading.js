/* MTH 160 grading helpers shared by the command-line script (cli.js) and the instructor page (grader.html).
   Contains no secrets: the grading seed, template marker, and trap word are always passed in at run time. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Grading = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  const KEYS = ['layout', 'ops', 'instr', 'Simple Interest', 'Compound Interest', 'Continuous Compounded Interest', 'Future Value', 'Present Value', 'Income Tax Estimator', 'APY Calculator', 'Extra Credit - Card Interest'];
  const COLS = ['layout', 'ops', 'instr', 'SI', 'CI', 'CC', 'FV', 'PV', 'tax', 'apy', 'ec'];
  const HEADER = ['file', 'student_id', 'auto_score', 'max', ...COLS, 'failed_checks', 'code_status', 'code_source', 'claimed_score', 'marker', 'trap_word', 'checker_version', 'template_version', 'minutes', 'worked_with', 'ai_use', 'reflection_words', 'cover_issues', 'failures', 'reflection_pts', 'feedback'];

  const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';

  function parseCsv(text) {
    const rows = []; let row = [], cell = '', inq = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inq) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inq = false; } else cell += c; }
      else if (c === '"') inq = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  // Canvas renames uploads: [lastfirst_][LATE_]userid_submissionid_OriginalName[-N].xlsx
  function originalName(file) {
    const base = String(file).split(/[\\/]/).pop();
    const m = base.match(/^(?:[^_]*_)?(?:LATE_)?(\d+)_(\d+)_(.+)$/);
    if (!m) return { name: base, userId: null };
    return { name: m[3].replace(/-\d+(\.xlsx)$/i, '$1'), userId: m[1] };
  }

  // Quiz Student Analysis CSV -> one entry per row, with the submission code found in any cell
  function parseCodes(Checker, csvText) {
    const rows = parseCsv(String(csvText).replace(/^﻿/, ''));
    const head = (rows[0] || []).map((h) => String(h).trim().toLowerCase());
    const idCol = head.indexOf('id'), nameCol = head.indexOf('name');
    return rows.slice(1).map((r) => {
      let code = null;
      for (const cell of r) { code = Checker.parseCode(cell); if (code) break; }
      return { id: idCol >= 0 ? String(r[idCol]).trim() : null, name: nameCol >= 0 ? r[nameCol] : '', code, used: false };
    });
  }

  // Optional template checks. Values are supplied by the instructor at run time,
  // and may each hold several values separated by commas (old and new, for example).
  const list = (v) => String(v == null ? '' : v).split(/[\s,;]+/).filter(Boolean);
  function integrity(XLSX, data, opts) {
    const tokens = list(opts && opts.token), words = list(opts && opts.trap);
    const trapRe = words.length ? new RegExp('\\b(?:' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i') : null;
    const wb = XLSX.read(data, { type: 'array', cellFormula: true, sheetStubs: true });
    let intact = 0, altered = 0; const trap = [];
    if (tokens.length) {
      const dn = ((wb.Workbook && wb.Workbook.Names) || []).find((n) => n.Name === 'TPL_ID');
      if (dn) (tokens.some((t) => String(dn.Ref).includes(t)) ? intact++ : altered++);
    }
    for (const s of wb.SheetNames) {
      const ws = wb.Sheets[s];
      const m = ws['AA1'];
      if (tokens.length && m && m.v !== undefined && m.v !== null && String(m.v) !== '') (tokens.includes(String(m.v)) ? intact++ : altered++);
      if (trapRe) for (const a of Object.keys(ws)) {
        if (a[0] === '!' || a === 'AA1' || a === 'AA2') continue;
        const v = ws[a].v;
        if (typeof v === 'string' && trapRe.test(v)) trap.push(s + '!' + a);
      }
    }
    const marker = !tokens.length ? 'n/a' : intact > 0 ? 'OK' : altered > 0 ? 'ALTERED' : 'MISSING';
    return { marker, intact, altered, trap };
  }

  // Grade one file. codes (optional) is the array from parseCodes; matching entries are marked used.
  function gradeOne({ XLSX, HyperFormula, Checker, fileName, data, seed, codes, token, trap }) {
    const orig = originalName(fileName);
    const res = Checker.run({ XLSX, HyperFormula, data, fileName: orig.name, seed });
    const ig = integrity(XLSX, data, { token, trap });
    // The submission code is read from the spreadsheet itself. A code from the quiz export is used only when the file has none.
    const san = (t) => String(t).replace(/\.xlsx$/i, '').replace(/[^A-Za-z_'\-]/g, '').toLowerCase();
    const stem = san(orig.name);
    let entry = null;
    if (codes) {
      entry = codes.find((e) => orig.userId && e.id === orig.userId) || codes.find((e) => e.code && san(e.code.student) === stem) || null;
      if (entry) entry.used = true;
    }
    const fileCode = res.codeInFile ? res.codeInFile.parsed : null;
    const c = fileCode || (entry && entry.code) || null;
    const source = fileCode ? 'file' : c ? 'quiz' : '';
    let status, claimed = '';
    if (!c) status = 'NO_CODE';
    else if (!c.valid) status = 'BAD_CHECKSUM';
    else {
      claimed = c.points;
      const again = Checker.run({ XLSX, HyperFormula, data, fileName: orig.name, seed: c.seed });
      if (again.fingerprint !== c.fp) status = 'FILE_CHANGED';
      else if (again.flags !== c.flags || again.score.total !== c.points) status = 'CLAIM_MISMATCH';
      else if (san(c.student) !== stem) status = 'NAME_MISMATCH';
      else status = res.flags === c.flags ? 'OK' : 'OK_GRADING_SEED_DIFFERS';
    }
    const COVER_TITLE = 'Submission Info tab';
    const fails = res.sections.filter((s) => s.title !== COVER_TITLE && s.title !== 'File').flatMap((s) => s.items.filter((i) => !i.ok).map((i) => s.title + ' - ' + i.text));
    const cover = res.cover || { present: false, issues: [] };
    const missed = res.score.categories.filter((c) => !c.ok && !c.extra).map((c) => c.label);
    const flagged = missed.length > 0 || !['n/a', 'OK'].includes(status) || ['ALTERED', 'MISSING'].includes(ig.marker) || ig.trap.length > 0 || cover.issues.length > 0;
    // Reflection points: awarded when a reflection of at least CONFIG.manual.reflectionMinWords words is present (quality is scored by hand).
    const M = Checker.CONFIG.manual, reflPts = cover.present && cover.words >= M.reflectionMinWords ? M.reflection : 0;
    return { fileName, orig, res, ig, status, source, claimed, fails, missed, cover, flagged, reflPts, reflMax: M.reflection };
  }


  // ---- Student feedback (plain text the instructor can copy into SpeedGrader). Covers the automated parts only; the reflection is never mentioned. ----
  const DEFAULT_CLOSING = 'Thank you for all of your work this semester. Have a great break!';
  let closingLine = DEFAULT_CLOSING;
  const setClosing = (t) => { closingLine = String(t || '').trim(); };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  function firstName(r) {
    // The file name (First_Last) is who Canvas says submitted; the typed name is the fallback.
    const stem = String(r.orig.name || '').replace(/\.xlsx$/i, '');
    const cn = r.cover && r.cover.present && r.cover.name ? String(r.cover.name).trim().split(/\s+/)[0] : '';
    const n = ((stem.includes('_') ? stem.split('_')[0] : '') || cn || stem.split(/[_\s]+/)[0] || '').replace(/[^A-Za-z'\-]/g, '');
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
  }
  // Which scored category a failed check belongs to.
  function keyOf(section, item) {
    const t = section.title;
    if (t === 'File') return null;   // file name is not scored
    if (t === 'Template version') return 'layout';
    if (t === 'Tabs and instructions') return /written instructions/.test(item.text) ? 'instr' : 'layout';
    if (t === 'Allowed functions') return 'ops';
    if (t === 'IF-statement logic') return /APY/i.test(item.text) ? 'APY Calculator' : /Card/i.test(item.text) ? 'Extra Credit - Card Interest' : 'Income Tax Estimator';
    const m = /^Tests: (.*?)( \(extra credit\))?$/.exec(t);
    return m ? m[1] : null;
  }
  const short = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '...' : t; };
  function feedback(r) {
    const res = r.res, sc = res.score, hi = firstName(r);
    const out = [];
    const nLost = sc.categories.filter((c) => !c.ok && !c.extra).length, who = hi ? ', ' + hi : '';
    out.push(nLost === 0 ? 'Great work on the spreadsheet' + who + '. Everything looks good, and all of the automated checks passed.'
      : nLost === 1 ? 'Nice work' + who + '. Your spreadsheet is close. One thing to fix:'
      : nLost <= 3 ? 'Thanks' + who + '. Your spreadsheet has a solid start. Here is what to look at:'
      : 'Thanks' + who + '. There is more to do on the spreadsheet. Start with the items below:');
    out.push('Automated checks: ' + sc.core + ' of ' + sc.max + ' points' + (sc.extra ? ' (+' + sc.extra + ' extra credit)' : '') + '.');
    const lost = sc.categories.filter((c) => !c.ok);
    const coreLost = lost.filter((c) => !c.extra);
    if (coreLost.length) {
      out.push('Points lost:');
      for (const c of coreLost) {
        const bad = [];
        for (const s of res.sections) for (const i of s.items) if (!i.ok && keyOf(s, i) === c.key) bad.push({ s, i });
        let why = '';
        if (c.key === 'ops') {
          const det = bad.map((b2) => String(b2.i.detail || '')).join('; ');
          const fn = [...new Set((det.match(/uses ([A-Za-z.]+)/g) || []).map((x) => x.slice(5).toUpperCase()))], tabs = [...new Set((det.match(/(?:^|; )([^;!]+)!/g) || []).map((x) => x.replace(/^; /, '').slice(0, -1)))];
          why = 'a function other than IF, AND, OR, LN, EXP was used' + (fn.length ? ' (found ' + fn.join(', ') + (tabs.length ? ' on ' + tabs.join(', ') : '') + ')' : '') + '.';
        }
        else if (c.key === 'instr') { const tabs = bad.map((b) => (/"([^"]+)"/.exec(b.i.text) || [])[1]).filter(Boolean); why = 'written instructions are missing or too short in ' + (tabs.length ? tabs.join(', ') : 'at least one tab') + '.'; }
        else if (c.key === 'layout') why = bad.length ? 'did not pass: ' + short(bad.map((b) => b.i.text + (b.i.detail ? ' [' + short(b.i.detail, 50) + ']' : '')).join('; '), 170) + '.' : 'the file name, template version, or tabs did not match.';
        else {
          const logic = bad.filter((b) => b.s.title === 'IF-statement logic'), tests = bad.filter((b) => b.s.title !== 'IF-statement logic');
          const parts = [];
          if (tests.length) {
            const total = res.sections.filter((s) => keyOf(s, { text: '' }) === c.key && s.title.startsWith('Tests:')).reduce((a, s) => a + s.items.length, 0);
            const firstDetail = String(tests[0].i.detail || tests[0].i.text).split('[')[0].trim();
            parts.push(tests.length + (total ? ' of ' + total : '') + ' test cases did not match' + (firstDetail ? ' (e.g., ' + short(firstDetail, 80) + ')' : ''));
          }
          if (logic.length) parts.push('the logic area is short of the required IF formulas (' + short(logic[0].i.text, 70) + ')');
          why = (parts.join('; ') || 'a check did not pass') + '.';
        }
        out.push('- ' + c.label.replace(/ \(.*\)$/, '') + ' (-' + c.max + '): ' + why);
      }
    }
    const ci = (r.cover && r.cover.present ? (r.cover.issues || []) : ['Submission Info tab missing']).filter((x) => !/^reflection/i.test(x));
    if (ci.length) out.push('Submission Info tab needs attention: ' + ci.join('; ') + '.');
    if (r.status === 'NO_CODE') out.push('No submission code was found in your file.');
    if (closingLine) out.push(closingLine);
    return out.join('\n');
  }


  // ---- Reflection keyword scan: a reading aid for the instructor. It affects no points and is never shown to students. ----
  const TERM_GROUPS = [
    { key: 'learned', label: 'What they learned', terms: ['interest(?!ed|ing)', 'compound', 'continuous', 'present value', 'future value', 'apy\\b', 'annual percentage y\\w+', 'tax', 'bracket', 'progressive', 'credit car\\w*', 'daily balance', 'if\\b', 'and statement', 'formula', 'cell reference', 'troubleshoot', 'error', 'accura\\w*', 'attention to detail', 'drag'] },
    { key: 'tools', label: 'Tools', terms: ['excel\\w*', 'spreadsheet', 'formula', 'function', 'cells?\\b'] },
    { key: 'career', label: 'Career and relevance', terms: ['career', 'future(?!\\s+value)', 'job', 'business', 'marketing', 'sales', 'human resources', 'hr\\b', 'payroll', 'salar\\w*', 'budget\\w*', 'spending', 'costs?\\b', 'pricing', 'profitab\\w*', 'financ\\w*', 'finac\\w*', 'money', 'moneu', 'everyday', 'personal life', 'real[- ]world'] },
    { key: 'growth', label: 'Struggle and growth', terms: ['struggl\\w*', 'difficult', 'challeng\\w*', 'before this project', '(?:did not|didn.?t|was not|wasn.?t) (?:fully )?(?:understand|familiar)', 'familiar'] }
  ];
  const termRe = (g) => new RegExp('\\b(?:' + g.terms.join('|') + ')', 'gi');
  function scanReflection(text) {
    const t = String(text || '');
    return TERM_GROUPS.map((g) => {
      const hits = (t.match(termRe(g)) || []).map((x) => x.toLowerCase());
      return { key: g.key, label: g.label, count: hits.length, terms: [...new Set(hits)] };
    });
  }
  // Non-overlapping highlight segments [{text, group|null}] across all groups (earlier groups win ties).
  function highlightSegments(text) {
    const t = String(text || ''), marks = [];
    TERM_GROUPS.forEach((g, gi) => { const re = termRe(g); let m; while ((m = re.exec(t))) { if (m[0].length) marks.push({ s: m.index, e: m.index + m[0].length, gi }); else re.lastIndex++; } });
    marks.sort((a, b) => a.s - b.s || b.e - a.e || a.gi - b.gi);
    const segs = []; let pos = 0;
    for (const m of marks) { if (m.s < pos) continue; if (m.s > pos) segs.push({ text: t.slice(pos, m.s), group: null }); segs.push({ text: t.slice(m.s, m.e), group: TERM_GROUPS[m.gi].key }); pos = m.e; }
    if (pos < t.length) segs.push({ text: t.slice(pos), group: null });
    return segs;
  }

  const csvHeader = () => HEADER.join(',');
  function csvRow(r) {
    const earned = Object.fromEntries(r.res.score.categories.map((c) => [c.key, c.earned]));
    return [q(r.fileName.split(/[\\/]/).pop()), r.orig.userId || '', r.res.score.total + r.reflPts, r.res.score.max + r.reflMax, ...KEYS.map((k) => earned[k]), r.res.failed, r.status, r.source, r.claimed,
      r.ig.marker, q(r.ig.trap.join(' ')), r.res.version, r.res.templateVersion || 'none',
      r.cover.minutes == null ? '' : r.cover.minutes, q(r.cover.people || ''), r.cover.ai || '', r.cover.present ? r.cover.words : '', q((r.cover.present ? r.cover.issues : ['Submission Info tab missing']).join(' | ')), q(r.fails.join(' | ')), r.reflPts, q(feedback(r))].join(',');
  }
  const orphanRows = (codes) => (codes || []).filter((e) => !e.used && e.code)
    .map((e) => [q('(no file found)'), e.id || '', '', '', ...COLS.map(() => ''), '', 'CODE_NO_FILE', 'quiz', e.code.points, '', '', '', '', '', '', '', '', '', q(e.code.student), '', ''].join(','));
  const noCodeCount = (codes) => (codes || []).filter((e) => !e.code && (e.id || e.name)).length;

  return { KEYS, COLS, HEADER, parseCsv, originalName, parseCodes, integrity, gradeOne, feedback, setClosing, DEFAULT_CLOSING, scanReflection, highlightSegments, TERM_GROUPS, csvHeader, csvRow, orphanRows, noCodeCount };
});
