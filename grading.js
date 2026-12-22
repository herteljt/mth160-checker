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
    const missed = res.score.categories.filter((c) => c.earned < c.max && !c.extra).map((c) => c.label);
    const flagged = missed.length > 0 || !['n/a', 'OK'].includes(status) || ['ALTERED', 'MISSING'].includes(ig.marker) || ig.trap.length > 0 || cover.issues.length > 0;
    // Reflection points: awarded when a reflection of at least CONFIG.manual.reflectionMinWords words is present (quality is scored by hand).
    const M = Checker.CONFIG.manual, reflPts = cover.present && cover.words >= M.reflectionMinWords ? M.reflection : 0;
    return { fileName, orig, res, ig, status, source, claimed, fails, missed, cover, flagged, reflPts, reflMax: M.reflection };
  }


  // ---- Student feedback (plain text the instructor can copy into SpeedGrader). Covers the automated parts only; the reflection is never mentioned. ----
  // Thank-you lines (the instructor's own wording). With no custom closing line typed, one is chosen per student (stable for a given file name).
  const CLOSINGS = ['Thank you for all of your work this semester. Have a great break!', 'Thank you for all of your work this semester. Wishing you a great break!', 'Thank you for your work this semester. Wishing you a good break.', 'Thank you for all of your work this semester!'];
  const OPENERS = ['Great work on the spreadsheet', 'Good work on the spreadsheet', 'Nice job on the spreadsheet', 'Excellent work on the spreadsheet', 'Well done on the spreadsheet'];
  let closingLine = '';
  const setClosing = (t) => { closingLine = String(t || '').trim(); };
  const hashOf = (t) => { let h = 7; for (const ch of String(t)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const pick = (arr, r, salt) => arr[(hashOf((r.orig && r.orig.name) || r.fileName || '') + salt) % arr.length];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  function firstName(r) {
    // The file name (First_Last) is who Canvas says submitted; the typed name is the fallback.
    const stem = String(r.orig.name || '').replace(/\.xlsx$/i, '');
    const cn = r.cover && r.cover.present && r.cover.name ? String(r.cover.name).trim().split(/\s+/)[0] : '';
    const n = ((stem.includes('_') ? stem.split('_')[0] : '') || cn || stem.split(/[_\s]+/)[0] || '').replace(/[^A-Za-z'\-]/g, '');
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
  }
  // Sort key: last name (from the First_Last file name, else the typed name), then first name.
  function sortKey(r) {
    const stem = String(r.orig.name || r.fileName || '').replace(/\.xlsx$/i, '');
    const parts = stem.split('_').filter(Boolean);
    let last = parts.length > 1 ? parts.slice(1).join(' ') : '', first = parts[0] || '';
    if (!last && r.cover && r.cover.present && r.cover.name) { const w = String(r.cover.name).trim().split(/\s+/); last = w.length > 1 ? w[w.length - 1] : ''; first = w[0] || first; }
    return (last || first).toLowerCase().replace(/[^a-z' -]/g, '') + '|' + first.toLowerCase();
  }
  const bySurname = (a, b) => { const x = sortKey(a), y = sortKey(b); return x < y ? -1 : x > y ? 1 : 0; };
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
  // opts: { note: personal sentence(s) to insert, scratchMissing: true to add the scratchwork line }
  function feedback(r, opts) {
    opts = opts || {};
    const res = r.res, sc = res.score, hi = firstName(r), who = hi ? ', ' + hi : '';
    const bullets = [];
    const skipped = sc.categories.filter((x) => x.earned < x.max && !x.extra && x.attempted === false);
    for (const c of sc.categories.filter((x) => x.earned < x.max && !x.extra && x.attempted !== false)) {
      const bad = [];
      for (const s of res.sections) for (const i of s.items) if (!i.ok && keyOf(s, i) === c.key) bad.push({ s, i });
      let why = '';
      if (c.key === 'ops') {
        const det = bad.map((b2) => String(b2.i.detail || '')).join('; ');
        const fn = [...new Set((det.match(/uses ([A-Za-z.]+)/g) || []).map((x) => x.slice(5).toUpperCase()))], tabs = [...new Set((det.match(/(?:^|; )([^;!]+)!/g) || []).map((x) => x.replace(/^; /, '').slice(0, -1)))];
        why = 'a function other than IF, AND, OR, LN, EXP was used' + (fn.length ? ' (found ' + fn.join(', ') + (tabs.length ? ' on ' + tabs.join(', ') : '') + ')' : '');
      } else if (c.key === 'instr') {
        const tabs = bad.map((b2) => (/"([^"]+)"/.exec(b2.i.text) || [])[1]).filter(Boolean);
        bullets.push('* Instructions on the Simple Interest through Present Value tabs' + (tabs.length ? ' (missing or too short on: ' + tabs.join(', ') + ')' : '') + '. (-' + c.max + ' points)'); continue;
      } else if (c.key === 'layout') why = bad.length ? 'did not pass: ' + short(bad.map((b2) => b2.i.text + (b2.i.detail ? ' [' + short(b2.i.detail, 50) + ']' : '')).join('; '), 170) : 'the template version or the tabs did not match';
      else {
        const tests = bad.filter((b2) => b2.s.title !== 'IF-statement logic');
        const nums = tests.map((b2) => (/^Case (\d+)/.exec(b2.i.text) || [])[1]).filter(Boolean);
        const nm = c.label.replace(/ \(.*\)$/, '');
        const lost = c.max - c.earned, pts = ' (-' + lost + (lost === 1 ? ' point)' : ' points)');
        if (c.winnerOnly) { bullets.push('* ' + nm + ' does not determine highest bank.' + pts); continue; }
        if (c.group === 'C' && nums.length && nums.length === tests.length) {
          const list = nums.length === 1 ? nums[0] : nums.slice(0, -1).join(', ') + ' and ' + nums[nums.length - 1];
          bullets.push('* ' + nm + '. Case' + (nums.length === 1 ? ' ' + list + ' is' : 's ' + list + ' are') + ' not working correctly.' + pts);
        } else bullets.push('* ' + nm.replace(/ calculator$/, '') + ' does not work correctly.' + pts);
        continue;
      }
      bullets.push('* ' + c.label.replace(/ \(.*\)$/, '') + ': ' + why + '. (-' + (c.max - c.earned) + (c.max - c.earned === 1 ? ' point)' : ' points)'));
    }
    if (r.reflPts === 0) bullets.push('* Reflection on the Submission Info tab. (-' + r.reflMax + ' points)');
    if (opts.scratchMissing) bullets.push('* Uploaded scratchwork. (-' + Checker_manualScratch() + ' points)');
    const n = bullets.length, words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], out = [];
    if (!n) out.push(pick(OPENERS, r, 0) + who + (skipped.length ? '. Everything you completed looks good.' : '. Everything looks good, and all of the automated checks passed.'));
    else {
      const lead = n <= 2 ? 'Your spreadsheet looks pretty good. However, ' + (words[n] || n) + (n === 1 ? ' thing needs' : ' things need') + ' attention:'
        : n === 3 ? 'Your spreadsheet is off to a solid start. Here are ' + words[n] + ' things to look at:' : 'There is more to do on the spreadsheet. Here is what to look at:';
      out.push(lead.replace(/^/, hi ? hi + ', ' : '').replace(/^(\S+), (Your|There)/, (m, nme, w) => nme + ', ' + w.toLowerCase()), '', ...bullets);
    }
    if (skipped.length) out.push(...(n ? [] : ['']), ...skipped.map((c) => '* ' + c.label.replace(/ \(.*\)$/, '').replace(/^Federal Income Tax Estimator$/, 'Federal Income Tax Estimator').replace(/^APY Comparison Calculator$/, 'APY Calculator') + ' (not done)'));
    if (opts.note && String(opts.note).trim()) out.push('', String(opts.note).trim());
    const close = closingLine || pick(CLOSINGS, r, 3);
    out.push('', close);
    return out.join('\n');
  }
  const Checker_manualScratch = () => 10;

  // ---- Reflection keyword scan: a reading aid for the instructor. It affects no points and is never shown to students. ----
  const TERM_GROUPS = [
    { key: 'learned', label: 'What they learned', terms: ['interest(?!ed|ing)', 'compound', 'continuous', 'present value', 'future value', 'apy\\b', 'annual percentage y\\w+', 'tax', 'bracket', 'progressive', 'credit car\\w*', 'daily balance', 'if\\b', 'and statement', 'formula', 'cell reference', 'troubleshoot', 'error', 'accura\\w*', 'attention to detail', 'drag'] },
    { key: 'tools', label: 'Tools', terms: ['excel\\w*', 'spreadsheet', 'formula', 'function', 'cells?\\b', 'certif\\w*'] },
    { key: 'career', label: 'Career and relevance', terms: ['career', 'future(?!\\s+value)', 'job', 'business', 'marketing', 'account\\w*', 'sales', 'human resources', 'hr\\b', 'payroll', 'salar\\w*', 'budget\\w*', 'spending', 'costs?\\b', 'pricing', 'profitab\\w*', 'financ\\w*', 'finac\\w*', 'money', 'moneu', 'everyday', 'personal life', 'real[- ]world'] },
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

  // Draft personal note in the instructor's voice. [TEXT] marks what he fills in by hand; the career line follows keywords in the reflection.
  function suggestNote(text) {
    const t = String(text || '');
    const has = (re) => re.test(t);
    const out = ["I'm glad [TEXT]."];
    if (has(/certif\w*/i) && has(/excel/i)) out.push("It's great that you already hold an Excel certification, and I hope this project let you use it in a new way. [TEXT]");
    if (has(/\baccount\w*/i)) out.push("I'm confident you'll be working with spreadsheets daily as an accountant.");
    else if (has(/\bmarket\w*/i)) out.push("I'm confident the skills you built will serve you well in marketing, where so many decisions come down to the numbers.");
    else if (has(/\b(?:financ\w*|finac\w*|banking|investing|investment\w*)/i)) out.push("I'm confident the skills you built will serve you well in finance.");
    else out.push("I'm confident you'll find them useful in your future career.");
    return out.join(' ');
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

  return { KEYS, COLS, HEADER, parseCsv, originalName, parseCodes, integrity, gradeOne, bySurname, feedback, setClosing, scanReflection, highlightSegments, suggestNote, TERM_GROUPS, csvHeader, csvRow, orphanRows, noCodeCount };
});
