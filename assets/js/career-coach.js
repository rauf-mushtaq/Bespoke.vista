/* Bespoke Vista Career Coach
   A guided assessment: your story (CV, LinkedIn PDF, links), coaching questions,
   a coach's challenge, an alignment report with career options, and a tailored CV.
   Talks to the Career Coach API (firebase/). With no API configured it runs in
   preview mode with sample results for a fictional person. */
(function () {
  'use strict';

  var root = document.querySelector('.cc-app');
  if (!root) return;

  var API = (root.getAttribute('data-api') || '').replace(/\/+$/, '');
  var DEMO = !API;
  var STORE = 'bv-career-coach-v1';
  var MAX_FILE = 3 * 1024 * 1024;
  var STEPS = ['start', 'story', 'questions', 'challenge', 'report', 'cv'];

  // ------------------------------------------------------------------ helpers
  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function list(items, cls) {
    items = (items || []).filter(Boolean);
    if (!items.length) return '';
    return '<ul' + (cls ? ' class="' + cls + '"' : '') + '>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
  }
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  // ------------------------------------------------------------------ state
  var state = load();
  function blank() {
    return { step: 'start', consent: false, healthConsent: false, files: [], urls: ['', '', ''], notes: '',
      profile: null, corrections: '', answers: {}, qSection: 0, challenge: null, report: null,
      pathId: '', cvNotes: '', cv: null, template: 'classic' };
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (s && typeof s === 'object') { var b = blank(); for (var k in b) if (!(k in s)) s[k] = b[k]; s.files = []; return s; }
    } catch (e) { /* ignore */ }
    return blank();
  }
  function save() {
    try {
      var copy = Object.assign({}, state, { files: [] }); // uploaded files stay in memory only
      if (!state.healthConsent) copy.answers = stripHealth(state.answers);
      localStorage.setItem(STORE, JSON.stringify(copy));
    } catch (e) { /* storage full or disabled: carry on without saving */ }
  }
  function reset() {
    try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ }
    state = blank();
    renderAll();
    go('start');
  }

  // ------------------------------------------------------------------ questionnaire
  var VALUES = ['Financial security', 'Freedom and autonomy', 'Creativity', 'Helping others', 'Recognition',
    'Learning', 'Stability', 'Adventure', 'Time with family', 'Leadership and influence', 'Mastery of a craft',
    'Purpose and impact', 'Work-life balance', 'Working from anywhere', 'Community and belonging', 'Building something of my own'];

  var SECTIONS = [
    { id: 'now', title: 'Where you are now', intro: 'An honest starting point. Nobody else sees these answers.', qs: [
      { id: 'situation', type: 'select', q: 'Which best describes your situation today?', options: ['Employed full-time', 'Employed part-time', 'Self-employed or freelance', 'Running my own business', 'Between roles', 'Studying or recently graduated', 'On a career break or returning to work'] },
      { id: 'satisfaction', type: 'scale', q: 'How satisfied are you with your work right now?', low: 'Not at all', high: 'Completely' },
      { id: 'energises', type: 'text', q: 'What parts of your work give you energy?', hint: 'Specific tasks, moments or kinds of problem. When do you lose track of time?' },
      { id: 'drains', type: 'text', q: 'What drains you?', hint: 'Be specific. Is it the work itself, the people, the pace, the commute, the culture?' },
      { id: 'trigger', type: 'text', q: 'Why are you thinking about your career now?', hint: 'What has changed, or what is about to?' }
    ] },
    { id: 'values', title: 'What matters to you', intro: 'Your values are the test every option has to pass.', qs: [
      { id: 'values', type: 'chips', q: 'Choose up to five things that matter most to you in work and life.', options: VALUES, max: 5 },
      { id: 'great_day', type: 'text', q: 'Describe a working day you would love, from morning to evening.', hint: 'Where are you? Who with? What are you doing? When do you finish?' },
      { id: 'proud', type: 'text', q: 'What are you most proud of, in or outside work?' }
    ] },
    { id: 'life', title: 'Life and lifestyle', intro: 'A career has to fit around a life, not the other way round.', qs: [
      { id: 'pattern', type: 'select', q: 'How would you most like to work?', options: ['Full-time in a workplace', 'Hybrid', 'Fully remote', 'Part-time or flexible hours', 'A portfolio of projects or clients', 'Not sure yet'] },
      { id: 'location', type: 'line', q: 'Where do you want to live and work?', hint: 'For example "Manchester, open to remote" or "Anywhere in the UK"' },
      { id: 'income', type: 'select', q: 'What is the minimum yearly income you need?', options: ['Under £25,000', '£25,000 to £35,000', '£35,000 to £50,000', '£50,000 to £75,000', '£75,000 to £100,000', 'Over £100,000', 'Prefer not to say'] },
      { id: 'commitments', type: 'text', q: 'Are there commitments your work needs to fit around?', hint: 'Optional. For example caring responsibilities, school runs, study or a partner\'s job.' },
      { id: 'change_size', type: 'select', q: 'How much change are you ready for?', options: ['A small step: better role, same field', 'A moderate move: new role or sector using my experience', 'A big leap: something quite different', 'Working for myself', 'I don\'t know yet'] },
      { id: 'time', type: 'select', q: 'How much time a week could you put into a change (learning, networking, building)?', options: ['Under 2 hours', '2 to 5 hours', '5 to 10 hours', 'More than 10 hours'] }
    ] },
    { id: 'health', title: 'Health and wellbeing', optional: true, intro: 'Optional. How you feel affects which options will really work for you.', qs: [
      { id: 'wellbeing', type: 'scale', q: 'How would you rate your energy and wellbeing at the moment?', low: 'Very low', high: 'Excellent' },
      { id: 'health_goals', type: 'text', q: 'What do you want for your health and wellbeing over the next five years?', hint: 'For example fitness, sleep, stress, more time outdoors.' },
      { id: 'work_health', type: 'text', q: 'How does your current work affect your health, for better or worse?' }
    ] },
    { id: 'future', title: 'Your future', intro: 'Think past the next job. Where do you want your life to be?', qs: [
      { id: 'career_5', type: 'text', q: 'Where do you want your career to be in five years?' },
      { id: 'personal_5', type: 'text', q: 'What do you want your personal life to look like in five years?', hint: 'Home, relationships, family, interests, where you live.' },
      { id: 'day_10', type: 'text', q: 'Describe an ordinary day in ten years\' time, if things go the way you hope.' },
      { id: 'regret', type: 'text', q: 'What would you regret never having tried?' },
      { id: 'routes', type: 'chips', q: 'Which routes are you open to?', options: ['Employed role', 'Contract or interim work', 'Freelance or consulting', 'Starting a business', 'Retraining', 'Further study'], max: 6 }
    ] },
    { id: 'honest', title: 'The honest check', intro: 'The questions people usually skip. These are the ones that make the difference.', qs: [
      { id: 'stopped', type: 'text', q: 'What has stopped you making a change before?' },
      { id: 'non_negotiable', type: 'text', q: 'What will you not compromise on?' },
      { id: 'give_up', type: 'text', q: 'What would you be willing to give up to get what you want?', hint: 'Money for a while? Status? Evenings for a year of study? Certainty?' },
      { id: 'commitment', type: 'scale', q: 'How committed are you to changing something in the next 12 months?', low: 'Just curious', high: 'Absolutely' }
    ] }
  ];

  function stripHealth(answers) {
    var out = {};
    var health = {};
    SECTIONS.forEach(function (s) { if (s.id === 'health') s.qs.forEach(function (q) { health[q.id] = true; }); });
    for (var k in answers) if (!health[k]) out[k] = answers[k];
    return out;
  }
  function activeSections() {
    return SECTIONS.filter(function (s) { return s.id !== 'health' || state.healthConsent; });
  }
  function answerList() {
    var out = [];
    activeSections().forEach(function (s) {
      s.qs.forEach(function (q) {
        var a = state.answers[q.id];
        if (Array.isArray(a)) a = a.join(', ');
        if (q.type === 'scale' && a !== undefined && a !== '') a = a + ' out of 10';
        if (a !== undefined && String(a).trim()) out.push({ section: s.title, question: q.q, answer: String(a) });
      });
    });
    return out;
  }
  function profileForApi() {
    var p = state.profile ? Object.assign({}, state.profile) : { note: 'No CV or profile was shared. Use the questionnaire only.' };
    if (state.corrections.trim()) p.corrections_from_person = state.corrections.trim();
    if (state.notes.trim() && !state.profile) p.own_notes = state.notes.trim();
    return p;
  }

  // ------------------------------------------------------------------ API
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function demoData() {
    if (window.BV_CC_DEMO) return Promise.resolve(window.BV_CC_DEMO);
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'assets/js/career-coach-demo.js';
      s.onload = function () { resolve(window.BV_CC_DEMO); };
      s.onerror = function () { reject(new Error('Sample results could not be loaded.')); };
      document.head.appendChild(s);
    });
  }
  function api(path, body) {
    if (DEMO) {
      return Promise.all([demoData(), wait(1600)]).then(function (r) {
        var d = r[0];
        return JSON.parse(JSON.stringify({ profile: d.profile, challenge: d.challenge, report: d.report, cv: d.cv }[path]));
      });
    }
    return fetch(API + '/api/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
        return data;
      });
    }, function () { throw new Error('We couldn\'t reach the coach. Check your connection and try again.'); });
  }

  var LOADING = {
    profile: ['Reading your documents…', 'Mapping your experience…', 'Spotting patterns in your career…', 'Building your profile…'],
    challenge: ['Reading your answers…', 'Looking for what doesn\'t add up…', 'Preparing your coach\'s questions…'],
    report: ['Checking how your goals line up…', 'Weighing your strengths against the market…', 'Exploring career options…', 'Looking for niche opportunities…', 'Writing your action plan…', 'Nearly there: this is the big one…'],
    cv: ['Choosing what to emphasise…', 'Rewriting your experience for this path…', 'Laying out your CV…']
  };
  function busy(panel, kind, on) {
    var box = $('.cc-busy', panel);
    if (!box) return;
    clearInterval(box._t);
    $$('button', panel).forEach(function (b) { b.disabled = on; });
    if (!on) { box.hidden = true; return; }
    var msgs = LOADING[kind], i = 0;
    box.hidden = false;
    $('.cc-busy-text', box).textContent = msgs[0];
    box._t = setInterval(function () { i = Math.min(i + 1, msgs.length - 1); $('.cc-busy-text', box).textContent = msgs[i]; }, 9000);
  }
  function showError(panel, msg) {
    var e = $('.cc-error', panel);
    if (!e) return;
    e.textContent = msg || '';
    e.hidden = !msg;
    if (msg) e.focus();
  }

  // ------------------------------------------------------------------ navigation
  function reached(step) {
    switch (step) {
      case 'start': return true;
      case 'story': return state.consent;
      case 'questions': return state.consent;
      case 'challenge': return !!state.challenge;
      case 'report': return !!state.report;
      case 'cv': return !!state.report;
    }
    return false;
  }
  function go(step, noScroll) {
    if (!reached(step)) step = 'start';
    state.step = step;
    save();
    STEPS.forEach(function (s) {
      var p = $('[data-panel="' + s + '"]');
      if (p) p.hidden = s !== step;
    });
    $$('.cc-steps button').forEach(function (b) {
      var s = b.getAttribute('data-go');
      b.disabled = !reached(s);
      if (s === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('done', STEPS.indexOf(s) < STEPS.indexOf(step) && reached(s));
    });
    if (step === 'questions') renderQuestions();
    if (!noScroll) {
      var top = root.getBoundingClientRect().top + window.pageYOffset - 90;
      window.scrollTo({ top: top, behavior: 'smooth' });
      var h = $('[data-panel="' + step + '"] h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    track('career_coach_step', { step: step });
  }

  // ------------------------------------------------------------------ step 1: start
  function initStart() {
    var p = $('[data-panel="start"]');
    var c1 = $('#cc-consent', p), c2 = $('#cc-age', p);
    c1.checked = c2.checked = state.consent;
    function upd() { $('.cc-begin', p).disabled = !(c1.checked && c2.checked); }
    c1.addEventListener('change', upd); c2.addEventListener('change', upd); upd();
    $('.cc-begin', p).addEventListener('click', function () {
      state.consent = true;
      go(state.profile ? 'questions' : 'story');
    });
    var resume = $('.cc-resume', p);
    if (state.consent && (state.profile || Object.keys(state.answers).length)) {
      resume.hidden = false;
      $('.cc-continue', resume).addEventListener('click', function () { go(state.step === 'start' ? 'story' : state.step); });
    }
  }

  // ------------------------------------------------------------------ step 2: your story
  function readAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { reject(new Error('Couldn\'t read ' + file.name)); };
      r.readAsDataURL(file);
    });
  }
  function readAsText(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result)); };
      r.onerror = function () { reject(new Error('Couldn\'t read ' + file.name)); };
      r.readAsText(file);
    });
  }
  // Pulls the text out of a Word .docx file in the browser (a .docx is a zip of XML files).
  function docxText(file) {
    return file.arrayBuffer().then(function (buf) {
      var v = new DataView(buf), u8 = new Uint8Array(buf);
      var eocd = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
        if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      }
      if (eocd < 0) throw new Error(file.name + ' doesn\'t look like a Word document.');
      var count = v.getUint16(eocd + 10, true), p = v.getUint32(eocd + 16, true);
      for (var n = 0; n < count; n++) {
        var method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
        var nameLen = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), comment = v.getUint16(p + 32, true);
        var local = v.getUint32(p + 42, true);
        var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen));
        if (name === 'word/document.xml') {
          var start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
          var data = u8.subarray(start, start + size);
          var out = method === 0 ? Promise.resolve(data) : inflate(data);
          return out.then(function (bytes) {
            var xml = new TextDecoder().decode(bytes);
            return xml.replace(/<w:tab\/>/g, '\t').replace(/<\/w:p>/g, '\n').replace(/<w:br[^>]*\/>/g, '\n')
              .replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
              .replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
          });
        }
        p += 46 + nameLen + extra + comment;
      }
      throw new Error(file.name + ' doesn\'t look like a Word document.');
    });
  }
  function inflate(data) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Your browser can\'t read Word files. Save it as a PDF and upload that instead.'));
    var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(stream).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function prepareFile(file) {
    var name = file.name, lower = name.toLowerCase();
    if (file.size > MAX_FILE) return Promise.reject(new Error(name + ' is over 3 MB. Please use a smaller file.'));
    if (lower.endsWith('.pdf')) return readAsBase64(file).then(function (d) { return { name: name, kind: 'pdf', data: d }; });
    if (lower.endsWith('.docx')) return docxText(file).then(function (t) { return { name: name, kind: 'text', data: t }; });
    if (/\.(txt|md|rtf)$/.test(lower)) return readAsText(file).then(function (t) { return { name: name, kind: 'text', data: t }; });
    if (lower.endsWith('.doc')) return Promise.reject(new Error(name + ' is an older Word format. Save it as .docx or PDF and try again.'));
    return Promise.reject(new Error(name + ' isn\'t a supported file. Use PDF, Word (.docx) or text.'));
  }
  function renderFiles() {
    var ul = $('.cc-files');
    ul.innerHTML = state.files.map(function (f, i) {
      return '<li><span>' + esc(f.name) + '</span><button type="button" class="linklike" data-remove="' + i + '">Remove<span class="sr-only"> ' + esc(f.name) + '</span></button></li>';
    }).join('');
  }
  function initStory() {
    var p = $('[data-panel="story"]');
    var input = $('#cc-files', p), drop = $('.cc-drop', p);
    function add(files) {
      showError(p, '');
      var todo = Array.prototype.slice.call(files).slice(0, Math.max(0, 3 - state.files.length));
      if (files.length > todo.length) showError(p, 'You can add up to three files.');
      Promise.all(todo.map(function (f) {
        return prepareFile(f).then(function (x) { state.files.push(x); }, function (e) { showError(p, e.message); });
      })).then(renderFiles);
    }
    input.addEventListener('change', function () { add(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer) add(e.dataTransfer.files); });
    $('.cc-files', p).addEventListener('click', function (e) {
      var i = e.target.closest('[data-remove]');
      if (i) { state.files.splice(+i.getAttribute('data-remove'), 1); renderFiles(); }
    });
    $$('.cc-url', p).forEach(function (el, i) {
      el.value = state.urls[i] || '';
      el.addEventListener('input', function () { state.urls[i] = el.value.trim(); save(); });
    });
    var notes = $('#cc-notes', p);
    notes.value = state.notes;
    notes.addEventListener('input', function () { state.notes = notes.value; save(); });
    var corr = $('#cc-corrections', p);
    corr.value = state.corrections;
    corr.addEventListener('input', function () { state.corrections = corr.value; save(); });

    $('.cc-build-profile', p).addEventListener('click', function () {
      showError(p, '');
      var urls = state.urls.filter(Boolean);
      if (!state.files.length && !urls.length && !state.notes.trim() && !DEMO) {
        showError(p, 'Add at least one file, link or a few lines about your experience, or choose "Continue without a CV".');
        return;
      }
      busy(p, 'profile', true);
      api('profile', { files: state.files, urls: urls, text: state.notes }).then(function (profile) {
        state.profile = profile;
        save();
        renderProfile();
        track('career_coach_profile', { files: state.files.length, links: urls.length });
      }, function (e) { showError(p, e.message); }).then(function () { busy(p, 'profile', false); });
    });
    $('.cc-skip-story', p).addEventListener('click', function () { go('questions'); });
    $('.cc-to-questions', p).addEventListener('click', function () { go('questions'); });
    renderProfile();
  }
  function renderProfile() {
    var box = $('.cc-profile'), pr = state.profile;
    $('.cc-profile-wrap').hidden = !pr;
    if (!pr) return;
    var exp = (pr.experience || []).map(function (x) {
      return '<li><strong>' + esc(x.title) + '</strong>' + (x.organisation ? ', ' + esc(x.organisation) : '') +
        '<span class="cc-dates">' + esc([x.start, x.end].filter(Boolean).join(' to ')) + '</span>' + list(x.highlights.slice(0, 3)) + '</li>';
    }).join('');
    box.innerHTML =
      '<div class="cc-profile-head"><h3>' + esc(pr.name || 'Your profile') + '</h3><p>' + esc(pr.headline) + '</p>' +
      (pr.location ? '<p class="small muted">' + esc(pr.location) + (pr.years_experience ? ' · ' + esc(pr.years_experience) + ' experience' : '') + '</p>' : '') + '</div>' +
      (pr.summary ? '<p>' + esc(pr.summary) + '</p>' : '') +
      '<div class="cc-cols"><div><h4>Experience</h4>' + (exp ? '<ol class="cc-exp">' + exp + '</ol>' : '<p class="muted small">None found.</p>') + '</div>' +
      '<div><h4>Skills</h4>' + ((pr.skills || []).length ? '<ul class="chips">' + pr.skills.slice(0, 18).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p class="muted small">None found.</p>') +
      ((pr.education || []).length ? '<h4>Education</h4>' + list(pr.education.map(function (e) { return [e.qualification, e.institution, e.year].filter(Boolean).join(', '); })) : '') +
      '</div></div>' +
      ((pr.coach_observations || []).length ? '<div class="cc-note"><h4>What your coach noticed</h4>' + list(pr.coach_observations) + '</div>' : '') +
      ((pr.missing_information || []).length ? '<h4>Worth adding</h4>' + list(pr.missing_information, 'small') : '') +
      ((pr.source_notes || []).length ? '<p class="small muted">' + pr.source_notes.map(esc).join(' ') + '</p>' : '');
  }

  // ------------------------------------------------------------------ step 3: questions
  function fieldHtml(q) {
    var v = state.answers[q.id];
    var id = 'ccq-' + q.id;
    var hint = q.hint ? '<p class="cc-hint" id="' + id + '-h">' + esc(q.hint) + '</p>' : '';
    var desc = q.hint ? ' aria-describedby="' + id + '-h"' : '';
    if (q.type === 'text') return '<div class="field"><label for="' + id + '">' + esc(q.q) + '</label>' + hint + '<textarea id="' + id + '" data-q="' + q.id + '" rows="4"' + desc + '>' + esc(v || '') + '</textarea></div>';
    if (q.type === 'line') return '<div class="field"><label for="' + id + '">' + esc(q.q) + '</label>' + hint + '<input id="' + id + '" data-q="' + q.id + '" type="text" value="' + esc(v || '') + '"' + desc + '></div>';
    if (q.type === 'select') return '<div class="field"><label for="' + id + '">' + esc(q.q) + '</label>' + hint + '<select id="' + id + '" data-q="' + q.id + '"' + desc + '><option value="">Choose…</option>' +
      q.options.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>';
    if (q.type === 'scale') {
      var opts = '';
      for (var i = 0; i <= 10; i++) opts += '<label><input type="radio" name="' + id + '" value="' + i + '" data-q="' + q.id + '"' + (String(v) === String(i) ? ' checked' : '') + '><span>' + i + '</span></label>';
      return '<fieldset class="field cc-scale"><legend>' + esc(q.q) + '</legend><div class="cc-scale-row">' + opts + '</div><div class="cc-scale-ends"><span>' + esc(q.low) + '</span><span>' + esc(q.high) + '</span></div></fieldset>';
    }
    if (q.type === 'chips') {
      var sel = Array.isArray(v) ? v : [];
      return '<fieldset class="field cc-chips" data-max="' + q.max + '"><legend>' + esc(q.q) + '</legend><div class="cc-chip-row">' +
        q.options.map(function (o) { return '<label><input type="checkbox" value="' + esc(o) + '" data-q="' + q.id + '"' + (sel.indexOf(o) > -1 ? ' checked' : '') + '><span>' + esc(o) + '</span></label>'; }).join('') +
        '</div></fieldset>';
    }
    return '';
  }
  function renderQuestions() {
    var p = $('[data-panel="questions"]');
    var secs = activeSections();
    if (state.qSection >= secs.length) state.qSection = secs.length - 1;
    var s = secs[state.qSection];
    $('.cc-q-progress span', p).style.width = Math.round((state.qSection + 1) / secs.length * 100) + '%';
    $('.cc-q-count', p).textContent = 'Part ' + (state.qSection + 1) + ' of ' + secs.length;
    $('.cc-q-body', p).innerHTML = '<h3>' + esc(s.title) + '</h3><p class="muted">' + esc(s.intro) + '</p>' + s.qs.map(fieldHtml).join('');
    $('.cc-q-prev', p).hidden = state.qSection === 0;
    $('.cc-q-next', p).textContent = state.qSection === secs.length - 1 ? 'Send to my coach' : 'Next';
  }
  function collect() {
    var p = $('[data-panel="questions"]');
    $$('[data-q]', p).forEach(function (el) {
      var id = el.getAttribute('data-q');
      if (el.type === 'radio') { if (el.checked) state.answers[id] = el.value; }
      else if (el.type === 'checkbox') {
        state.answers[id] = $$('[data-q="' + id + '"]:checked', p).map(function (c) { return c.value; });
      } else state.answers[id] = el.value;
    });
    save();
  }
  function initQuestions() {
    var p = $('[data-panel="questions"]');
    p.addEventListener('change', function (e) {
      var box = e.target.closest('.cc-chips');
      if (box) {
        var max = +box.getAttribute('data-max');
        var checked = $$('input:checked', box);
        if (checked.length > max) e.target.checked = false;
      }
      collect();
    });
    p.addEventListener('input', function (e) { if (e.target.matches('textarea, input[type=text]')) collect(); });
    var hc = $('#cc-health', p);
    hc.checked = state.healthConsent;
    hc.addEventListener('change', function () {
      state.healthConsent = hc.checked;
      if (!hc.checked) state.answers = stripHealth(state.answers);
      save();
      renderQuestions();
    });
    $('.cc-q-prev', p).addEventListener('click', function () { collect(); state.qSection = Math.max(0, state.qSection - 1); renderQuestions(); go('questions'); });
    $('.cc-q-next', p).addEventListener('click', function () {
      collect();
      var secs = activeSections();
      if (state.qSection < secs.length - 1) { state.qSection++; renderQuestions(); go('questions'); return; }
      if (answerList().length < 6) { showError(p, 'Answer a few more questions first. The more honest detail you give, the more useful your coach can be.'); return; }
      showError(p, '');
      busy(p, 'challenge', true);
      api('challenge', { profile: profileForApi(), answers: answerList() }).then(function (ch) {
        var old = {};
        (state.challenge && state.challenge.questions || []).forEach(function (q) { old[q.question] = q.answer; });
        ch.questions.forEach(function (q) { q.answer = old[q.question] || ''; });
        state.challenge = ch;
        save();
        renderChallenge();
        go('challenge');
      }, function (e) { showError(p, e.message); }).then(function () { busy(p, 'challenge', false); });
    });
  }

  // ------------------------------------------------------------------ step 4: challenge
  function renderChallenge() {
    var ch = state.challenge, p = $('[data-panel="challenge"]');
    if (!ch) return;
    $('.cc-reflection', p).textContent = ch.reflection;
    $('.cc-challenges', p).innerHTML = ch.questions.map(function (q, i) {
      return '<div class="cc-challenge"><span class="cc-theme">' + esc(q.theme) + '</span>' +
        '<label for="ccc-' + i + '">' + esc(q.question) + '</label><p class="cc-hint">' + esc(q.why) + '</p>' +
        '<textarea id="ccc-' + i + '" data-c="' + i + '" rows="4">' + esc(q.answer || '') + '</textarea></div>';
    }).join('');
  }
  function initChallenge() {
    var p = $('[data-panel="challenge"]');
    p.addEventListener('input', function (e) {
      var i = e.target.getAttribute('data-c');
      if (i !== null && state.challenge) { state.challenge.questions[+i].answer = e.target.value; save(); }
    });
    $('.cc-back-questions', p).addEventListener('click', function () { go('questions'); });
    $('.cc-build-report', p).addEventListener('click', function () {
      showError(p, '');
      busy(p, 'report', true);
      api('report', { profile: profileForApi(), answers: answerList(), challenge: state.challenge }).then(function (r) {
        state.report = r;
        state.cv = null;
        save();
        renderReport();
        go('report');
        track('career_coach_report', { score: r.alignment && r.alignment.score });
      }, function (e) { showError(p, e.message); }).then(function () { busy(p, 'report', false); });
    });
    renderChallenge();
  }

  // ------------------------------------------------------------------ step 5: report
  var TYPE_LABEL = { same_track: 'Same track', step_up: 'Step up', career_pivot: 'Career pivot', freelance: 'Freelance', business: 'Business idea', emerging_niche: 'Emerging niche' };
  var STATUS_LABEL = { aligned: 'Aligned', tension: 'Some tension', conflict: 'In conflict', unclear: 'Not enough to go on' };

  function boards(kw) {
    var q = encodeURIComponent(kw || '');
    var loc = encodeURIComponent((state.answers.location || '').split(/[,;(]/)[0].trim());
    return [
      ['Indeed', 'https://uk.indeed.com/jobs?q=' + q + (loc ? '&l=' + loc : '')],
      ['Reed', 'https://www.reed.co.uk/jobs?keywords=' + q + (loc ? '&location=' + loc : '')],
      ['LinkedIn Jobs', 'https://www.linkedin.com/jobs/search/?keywords=' + q + '&location=' + (loc || 'United%20Kingdom')],
      ['Adzuna', 'https://www.adzuna.co.uk/jobs/search?q=' + q + (loc ? '&w=' + loc : '')]
    ];
  }
  function gauge(score) {
    score = Math.max(0, Math.min(100, +score || 0));
    var c = 2 * Math.PI * 52, off = c * (1 - score / 100);
    return '<div class="cc-gauge"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ccg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7941D"/><stop offset="1" stop-color="#EE2A24"/></linearGradient></defs>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#EDE5DA" stroke-width="10"/>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="url(#ccg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>' +
      '<div><strong>' + score + '</strong><small>alignment</small></div></div>';
  }
  function renderReport() {
    var r = state.report, box = $('.cc-report');
    if (!r) { box.innerHTML = ''; return; }
    var al = r.alignment || {};
    var areas = (al.areas || []).map(function (a) {
      return '<li class="cc-area cc-s-' + esc(a.status) + '"><span class="cc-status">' + esc(STATUS_LABEL[a.status] || a.status) + '</span><strong>' + esc(a.area) + '</strong><p>' + esc(a.comment) + '</p></li>';
    }).join('');
    var tensions = (al.tensions || []).map(function (t) {
      return '<div class="cc-tension"><h4>' + esc(t.between) + '</h4><p>' + esc(t.explanation) + '</p><p class="cc-ask">' + esc(t.question) + '</p></div>';
    }).join('');
    var paths = (r.paths || []).map(function (pa) {
      var links = boards(pa.search_keywords).map(function (b) { return '<a href="' + esc(b[1]) + '" target="_blank" rel="noopener">' + esc(b[0]) + '</a>'; }).join('');
      return '<article class="cc-path">' +
        '<div class="cc-path-top"><span class="cc-type">' + esc(TYPE_LABEL[pa.type] || pa.type) + '</span><span class="cc-fit">' + esc(pa.fit_score) + '% fit</span></div>' +
        '<h3>' + esc(pa.title) + '</h3><p>' + esc(pa.summary) + '</p>' +
        '<dl class="cc-facts"><div><dt>Why it fits</dt><dd>' + esc(pa.why_fit) + '</dd></div>' +
        '<div><dt>Fit with your life</dt><dd>' + esc(pa.alignment_note) + '</dd></div>' +
        '<div><dt>Pay</dt><dd>' + esc(pa.salary_range) + '</dd></div>' +
        '<div><dt>Demand</dt><dd>' + esc(pa.demand) + '</dd></div>' +
        '<div><dt>Time to get there</dt><dd>' + esc(pa.time_to_transition) + '</dd></div>' +
        '<div><dt>Risks</dt><dd>' + esc(pa.risks) + '</dd></div></dl>' +
        ((pa.roles || []).length ? '<h4>Job titles to search</h4><ul class="chips">' + pa.roles.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="cc-cols"><div><h4>Gaps to close</h4>' + list(pa.gaps_to_close) + '</div><div><h4>First steps</h4>' + list(pa.first_steps) + '</div></div>' +
        '<div class="cc-boards"><span>Live jobs for "' + esc(pa.search_keywords) + '":</span>' + links + '</div>' +
        '<div class="cc-path-actions"><button type="button" class="btn btn-primary btn-sm" data-cv="' + esc(pa.id) + '">Build my CV for this</button></div>' +
        '</article>';
    }).join('');
    var plan = r.action_plan || {};
    box.innerHTML =
      '<div class="cc-report-head">' + gauge(al.score) + '<div><h3>Your snapshot</h3><p>' + esc(r.snapshot) + '</p><p class="muted">' + esc(al.summary) + '</p></div></div>' +
      '<div class="cc-coach-says"><span class="label">Your coach\'s challenge</span><p>' + esc(r.coach_challenge) + '</p></div>' +
      '<h3 class="cc-sub">How your goals line up</h3><ul class="cc-areas">' + areas + '</ul>' +
      (tensions ? '<h3 class="cc-sub">Tensions to resolve</h3><div class="cc-tensions">' + tensions + '</div>' : '') +
      '<div class="cc-cols"><div><h3 class="cc-sub">Strengths to build on</h3>' + list(r.strengths, 'ticks') + '</div><div><h3 class="cc-sub">Blind spots</h3>' + list(r.blind_spots) + '</div></div>' +
      '<h3 class="cc-sub">Your options</h3><p class="muted small">Pay and demand are indicative. Check them against live adverts using the job board links.</p><div class="cc-paths">' + paths + '</div>' +
      ((r.trends || []).length ? '<h3 class="cc-sub">What\'s changing in the market</h3><div class="cc-trends">' + r.trends.map(function (t) { return '<div><h4>' + esc(t.trend) + '</h4><p>' + esc(t.relevance) + '</p></div>'; }).join('') + '</div>' : '') +
      '<h3 class="cc-sub">Your 90-day plan</h3><div class="cc-plan"><div><h4>First 30 days</h4>' + list(plan.days_30) + '</div><div><h4>Days 31 to 60</h4>' + list(plan.days_60) + '</div><div><h4>Days 61 to 90</h4>' + list(plan.days_90) + '</div></div>' +
      ((r.session_questions || []).length ? '<div class="cc-note"><h4>Worth exploring with a coach</h4>' + list(r.session_questions) + '</div>' : '');
  }
  function initReport() {
    var p = $('[data-panel="report"]');
    p.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cv]');
      if (b) { state.pathId = b.getAttribute('data-cv'); state.cv = null; save(); renderCvSetup(); go('cv'); }
    });
    $('.cc-print-report', p).addEventListener('click', function () { printPart($('.cc-report')); });
    $('.cc-redo-report', p).addEventListener('click', function () { go('challenge'); });
    renderReport();
  }

  // ------------------------------------------------------------------ step 6: CV
  function currentPath() {
    var paths = (state.report && state.report.paths) || [];
    for (var i = 0; i < paths.length; i++) if (paths[i].id === state.pathId) return paths[i];
    return paths[0] || null;
  }
  function renderCvSetup() {
    var p = $('[data-panel="cv"]'), sel = $('#cc-path', p);
    var paths = (state.report && state.report.paths) || [];
    sel.innerHTML = paths.map(function (pa) { return '<option value="' + esc(pa.id) + '"' + (pa.id === state.pathId ? ' selected' : '') + '>' + esc(pa.title) + '</option>'; }).join('');
    if (!state.pathId && paths[0]) state.pathId = paths[0].id;
    $('#cc-cv-notes', p).value = state.cvNotes;
    $$('[data-template]', p).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-template') === state.template)); });
    renderCv();
  }
  function renderCv() {
    var p = $('[data-panel="cv"]'), cv = state.cv;
    $('.cc-cv-out', p).hidden = !cv;
    if (!cv) return;
    var c = cv.contact || {};
    var contact = [c.email, c.phone, c.location].concat(c.links || []).filter(Boolean).map(esc).join(' <span aria-hidden="true">·</span> ');
    var sheet = $('.cv-sheet', p);
    sheet.className = 'cv-sheet cv-' + state.template;
    sheet.innerHTML =
      '<header class="cv-head"><h1>' + esc(cv.name || 'Your name') + '</h1><p class="cv-headline">' + esc(cv.headline) + '</p><p class="cv-contact">' + contact + '</p></header>' +
      '<section><h2>Profile</h2><p>' + esc(cv.summary) + '</p></section>' +
      ((cv.key_skills || []).length ? '<section><h2>Key skills</h2><ul class="cv-skills">' + cv.key_skills.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>' : '') +
      ((cv.experience || []).length ? '<section><h2>Experience</h2>' + cv.experience.map(function (x) {
        return '<div class="cv-role"><h3>' + esc(x.title) + (x.organisation ? ', ' + esc(x.organisation) : '') + '</h3><p class="cv-meta">' + esc([x.dates, x.location].filter(Boolean).join(' · ')) + '</p>' + list(x.bullets) + '</div>';
      }).join('') + '</section>' : '') +
      ((cv.education || []).length ? '<section><h2>Education</h2>' + cv.education.map(function (e) {
        return '<div class="cv-role"><h3>' + esc(e.qualification) + '</h3><p class="cv-meta">' + esc([e.institution, e.dates].filter(Boolean).join(' · ')) + '</p></div>';
      }).join('') + '</section>' : '') +
      ((cv.certifications || []).length ? '<section><h2>Certifications</h2>' + list(cv.certifications) + '</section>' : '') +
      (cv.additional || []).filter(function (a) { return (a.items || []).length; }).map(function (a) { return '<section><h2>' + esc(a.heading) + '</h2>' + list(a.items) + '</section>'; }).join('');
    $('.cc-cv-notes', p).innerHTML =
      ((cv.to_verify || []).length ? '<div class="cc-note warn"><h4>Check and complete before you send it</h4>' + list(cv.to_verify) + '<p class="small">Placeholders in [square brackets] need your real details.</p></div>' : '') +
      ((cv.tailoring_notes || []).length ? '<h4>How this CV was tailored</h4>' + list(cv.tailoring_notes, 'small') : '');
  }
  function initCv() {
    var p = $('[data-panel="cv"]');
    $('#cc-path', p).addEventListener('change', function (e) { state.pathId = e.target.value; save(); });
    $('#cc-cv-notes', p).addEventListener('input', function (e) { state.cvNotes = e.target.value; save(); });
    $$('[data-template]', p).forEach(function (b) {
      b.addEventListener('click', function () {
        // Change only the design, so edits made on the CV are kept.
        state.template = b.getAttribute('data-template');
        save();
        $('.cv-sheet', p).className = 'cv-sheet cv-' + state.template;
        $$('[data-template]', p).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $('.cc-build-cv', p).addEventListener('click', function () {
      showError(p, '');
      var path = currentPath();
      if (!path) return;
      busy(p, 'cv', true);
      api('cv', { profile: profileForApi(), answers: answerList(), path: path, notes: state.cvNotes }).then(function (cv) {
        state.cv = cv;
        save();
        renderCv();
        $('.cv-sheet', p).scrollIntoView({ behavior: 'smooth', block: 'start' });
        track('career_coach_cv', { path: path.type });
      }, function (e) { showError(p, e.message); }).then(function () { busy(p, 'cv', false); });
    });
    $('.cc-cv-pdf', p).addEventListener('click', function () { printPart($('.cv-sheet', p)); track('career_coach_download', { format: 'pdf' }); });
    $('.cc-cv-docx', p).addEventListener('click', function () { downloadDocx($('.cv-sheet', p)); track('career_coach_download', { format: 'docx' }); });
    $('.cc-back-report', p).addEventListener('click', function () { go('report'); });
    renderCvSetup();
  }

  // ------------------------------------------------------------------ print and Word download
  // Prints a copy of one element on its own, so the rest of the page takes no space.
  function printPart(el) {
    var holder = document.createElement('div');
    holder.id = 'cc-print';
    holder.appendChild(el.cloneNode(true));
    document.body.appendChild(holder);
    document.body.classList.add('cc-printing');
    var finished = false;
    function done() {
      if (finished) return;
      finished = true;
      holder.remove();
      document.body.classList.remove('cc-printing');
      window.removeEventListener('afterprint', done);
    }
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1500);
  }

  var CRC = (function () {
    var t = [];
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  // Minimal zip writer (stored, no compression): enough for a .docx.
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var size = central.reduce(function (s, a) { return s + a.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, size, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  function xmlEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function para(text, style) {
    return '<w:p>' + (style ? '<w:pPr><w:pStyle w:val="' + style + '"/></w:pPr>' : '') +
      '<w:r><w:t xml:space="preserve">' + xmlEsc(text) + '</w:t></w:r></w:p>';
  }
  // Builds the Word file from the CV on screen, so any edits the person made are kept.
  function downloadDocx(sheet) {
    var body = '';
    $$('h1, .cv-headline, .cv-contact, h2, h3, .cv-meta, p, li', sheet).forEach(function (el) {
      var t = el.textContent.replace(/\s+/g, ' ').trim();
      if (!t) return;
      if (el.tagName === 'H1') body += para(t, 'Title');
      else if (el.classList.contains('cv-headline')) body += para(t, 'Subtitle');
      else if (el.classList.contains('cv-contact')) body += para(t, 'Contact');
      else if (el.tagName === 'H2') body += para(t, 'Heading1');
      else if (el.tagName === 'H3') body += para(t, 'Heading2');
      else if (el.classList.contains('cv-meta')) body += para(t, 'Meta');
      else if (el.tagName === 'LI') body += para(el.closest('.cv-skills') ? '• ' + t : '•\t' + t, 'Bullet');
      else body += para(t);
    });
    var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + W + '><w:body>' + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>';
    function st(id, name, rpr, ppr) {
      return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/><w:qFormat/>' +
        '<w:pPr>' + (ppr || '') + '</w:pPr><w:rPr>' + (rpr || '') + '</w:rPr></w:style>';
    }
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + W + '>' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      st('Title', 'Title', '<w:b/><w:sz w:val="40"/><w:color w:val="0B1120"/>', '<w:spacing w:after="40"/>') +
      st('Subtitle', 'Subtitle', '<w:sz w:val="24"/><w:color w:val="C2410C"/>', '<w:spacing w:after="40"/>') +
      st('Contact', 'Contact', '<w:sz w:val="19"/><w:color w:val="5B6474"/>', '<w:spacing w:after="200"/>') +
      st('Heading1', 'heading 1', '<w:b/><w:caps/><w:sz w:val="22"/><w:color w:val="C2410C"/>', '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="2" w:color="E2D9CC"/></w:pBdr><w:outlineLvl w:val="0"/>') +
      st('Heading2', 'heading 2', '<w:b/><w:sz w:val="22"/><w:color w:val="0B1120"/>', '<w:keepNext/><w:spacing w:before="140" w:after="0"/><w:outlineLvl w:val="1"/>') +
      st('Meta', 'Role details', '<w:i/><w:sz w:val="19"/><w:color w:val="5B6474"/>', '<w:keepNext/><w:spacing w:after="60"/>') +
      st('Bullet', 'CV bullet', '', '<w:ind w:left="284" w:hanging="284"/><w:spacing w:after="40"/>') +
      '</w:styles>';
    var blob = zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'word/document.xml', data: doc },
      { name: 'word/styles.xml', data: styles }
    ]);
    var name = ((state.cv && state.cv.name) || 'My').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '-CV.docx';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ------------------------------------------------------------------ boot
  function renderAll() {
    renderFiles();
    renderProfile();
    renderChallenge();
    renderReport();
    renderCvSetup();
  }
  if (DEMO) $('.cc-demo').hidden = false;
  initStart();
  initStory();
  initQuestions();
  initChallenge();
  initReport();
  initCv();
  $$('.cc-steps button').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-go')); }); });
  $$('.cc-reset').forEach(function (b) {
    b.addEventListener('click', function () {
      if (window.confirm('Delete all your answers, your report and your CV from this browser and start again?')) reset();
    });
  });
  go(state.step || 'start', true);
})();
