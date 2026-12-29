/* The couple's private guest list: unlock with the passcode, then read, tidy, and export for the caterer. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var endpoint = document.body.dataset.endpoint;
  var KEY = 'guest-list-passcode';
  var passcode = localStorage.getItem(KEY) || '';
  var data;

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function call(method, query) {
    return fetch(endpoint + (query || ''), { method: method, headers: { authorization: 'Bearer ' + passcode } }).then(function (r) {
      if (r.status === 401) throw new Error('passcode');
      if (!r.ok) throw new Error('server');
      return r.json();
    });
  }

  /* If someone replies twice from one email, only their newest reply counts. Replies arrive newest first. */
  function sum(replies) {
    var seen = {}, d = { replies: replies, guests: [], no: 0, meals: {}, allergies: [] };
    replies.forEach(function (r) {
      var who = r.email.toLowerCase();
      r.old = !!seen[who];
      seen[who] = true;
      if (r.old) return;
      if (!r.coming) { d.no++; return; }
      r.guests.forEach(function (g) {
        d.guests.push(g);
        if (g.dietary) d.allergies.push(g);
      });
    });
    /* The form only asks about dinner if the caterer needs a choice, so leave it out when nobody was asked */
    if (d.guests.some(function (g) { return g.meal; })) d.guests.forEach(function (g) {
      var m = g.meal || 'Not picked';
      d.meals[m] = (d.meals[m] || 0) + 1;
    });
    d.hasMeals = Object.keys(d.meals).length > 0;
    d.guests.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return d;
  }

  function show() {
    var totals = $('totals'), box = $('replies');
    totals.replaceChildren(); box.replaceChildren();
    [['Coming', data.guests.length], ['Can\'t make it', data.no]].concat(Object.keys(data.meals).sort().map(function (m) { return [m, data.meals[m]]; }))
      .forEach(function (t) {
        var d = el('div'); d.append(el('dt', t[0]), el('dd', t[1])); totals.append(d);
      });
    if (!data.replies.length) box.append(el('p', 'No replies yet. They\'ll show up here as soon as guests RSVP.'));
    data.replies.forEach(function (r) {
      var a = el('article', undefined, 'reply' + (r.old ? ' reply--old' : ''));
      a.append(el('h3', r.name + (r.coming ? ' is coming' + (r.guests.length > 1 ? ', party of ' + r.guests.length : '') : ' can\'t make it')));
      if (r.old) a.append(el('p', 'Not counted: they sent a newer reply.'));
      if (r.guests.length) {
        var ul = el('ul');
        r.guests.forEach(function (g) { ul.append(el('li', g.name + (g.meal ? ': ' + g.meal : '') + (g.dietary ? ' (' + g.dietary + ')' : ''))); });
        a.append(ul);
      }
      if (r.song) a.append(el('p', 'Song: ' + r.song));
      if (r.note) a.append(el('p', 'Note: ' + r.note));
      a.append(el('p', r.email + ', ' + new Date(r.received).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })));
      var rm = el('button', 'Delete this reply', 'plain'); rm.type = 'button';
      rm.setAttribute('aria-label', 'Delete the reply from ' + r.name);
      rm.addEventListener('click', function () {
        if (!confirm('Delete the reply from ' + r.name + '? This can\'t be undone.')) return;
        call('DELETE', '?id=' + encodeURIComponent(r.id)).then(load).catch(function () { alert('That didn\'t delete. Check your connection and try again.'); });
      });
      a.append(rm);
      box.append(a);
    });
    $('door').hidden = true; $('list').hidden = false;
  }

  function load() {
    if (!endpoint) { $('door-status').textContent = 'The guest list isn\'t connected yet.'; return Promise.resolve(); }
    $('door-status').textContent = 'Opening...';
    return call('GET').then(function (r) {
      localStorage.setItem(KEY, passcode);
      $('door-status').textContent = '';
      data = sum(r.replies);
      show();
    }).catch(function (e) {
      if (e.message === 'passcode') localStorage.removeItem(KEY);
      $('list').hidden = true; $('door').hidden = false;
      $('door-status').textContent = e.message === 'passcode' ? 'That passcode isn\'t right. Try again.' : 'The guest list didn\'t load. Check your connection and try again.';
    });
  }

  function report() {
    return {
      title: 'Dylan & Jessica: dinner list',
      line: 'June 9, 2027. As of ' + new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '. ' + data.guests.length + (data.guests.length === 1 ? ' guest.' : ' guests.'),
      tables: !data.hasMeals ? [
        ['Allergies and dietary needs', ['Guest', 'Needs'], data.allergies.map(function (g) { return [g.name, g.dietary]; })],
        ['Every guest', ['Guest', 'Allergies or dietary needs'], data.guests.map(function (g) { return [g.name, g.dietary]; })]
      ] : [
        ['Dinner counts', ['Dinner', 'How many'], Object.keys(data.meals).sort().map(function (m) { return [m, String(data.meals[m])]; })],
        ['Allergies and dietary needs', ['Guest', 'Needs', 'Dinner'], data.allergies.map(function (g) { return [g.name, g.dietary, g.meal]; })],
        ['Every guest', ['Guest', 'Dinner', 'Allergies or dietary needs'], data.guests.map(function (g) { return [g.name, g.meal, g.dietary]; })]
      ]
    };
  }

  function makePdf() {
    var r = report(), pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' }), y = 60;
    pdf.setFont('helvetica', 'bold').setFontSize(20).text(r.title, 48, y);
    pdf.setFont('helvetica', 'normal').setFontSize(11).text(r.line, 48, y += 20);
    r.tables.forEach(function (t) {
      y += 34;
      if (y > 690) { pdf.addPage(); y = 60; }
      pdf.setFont('helvetica', 'bold').setFontSize(14).text(t[0], 48, y);
      pdf.autoTable({ startY: y + 8, margin: 48, head: [t[1]], body: t[2].length ? t[2] : [['None so far', '', ''].slice(0, t[1].length)], theme: 'grid', styles: { fontSize: 11, cellPadding: 5 }, headStyles: { fillColor: [194, 45, 28] } });
      y = pdf.lastAutoTable.finalY;
    });
    return pdf;
  }

  function docHtml() {
    var r = report(), d = el('div');
    d.append(el('h1', r.title), el('p', r.line));
    r.tables.forEach(function (t) {
      var table = el('table'); table.setAttribute('border', '1');
      [t[1]].concat(t[2].length ? t[2] : [['None so far', '', ''].slice(0, t[1].length)]).forEach(function (row, i) {
        var tr = el('tr'); row.forEach(function (c) { tr.append(el(i ? 'td' : 'th', c)); }); table.append(tr);
      });
      d.append(el('h2', t[0]), table);
    });
    return d.innerHTML;
  }
  function docText() {
    var r = report();
    return [r.title, r.line].concat(r.tables.map(function (t) { return '\n' + t[0] + '\n' + (t[2].map(function (row) { return row.filter(Boolean).join(', '); }).join('\n') || 'None so far'); })).join('\n');
  }

  $('pdf').addEventListener('click', function () {
    try { makePdf().save('Dylan and Jessica dinner list.pdf'); $('caterer-status').textContent = 'Saved. Look in your downloads.'; }
    catch (e) { $('caterer-status').textContent = 'The PDF didn\'t work. Refresh the page and try again.'; }
  });
  $('doc').addEventListener('click', function () {
    var type = function (t, s) { return new Blob([s], { type: t }); };
    navigator.clipboard.write([new ClipboardItem({ 'text/html': type('text/html', docHtml()), 'text/plain': type('text/plain', docText()) })]).then(function () {
      $('caterer-status').textContent = 'The list is copied. In the new Google Doc, paste it in.';
      window.open('https://docs.new', '_blank', 'noopener');
    }).catch(function () { $('caterer-status').textContent = 'Your browser blocked the copy. Use the PDF instead.'; });
  });
  $('door').addEventListener('submit', function (e) { e.preventDefault(); passcode = $('passcode').value.trim(); load(); });
  $('leave').addEventListener('click', function () { localStorage.removeItem(KEY); location.reload(); });
  if (passcode) load();
  window.guestList = { pdf: makePdf, html: docHtml, text: docText };
})();
