/**
 * RSVP receiver for the wedding website. Adds one row per guest to the Google Sheet it lives in.
 *
 * 1. Make a Google Sheet named "Wedding RSVPs".
 * 2. Extensions > Apps Script. Replace what's there with this file. Save.
 * 3. Put the alert address in NOTIFY_EMAIL (never commit it, this repo is public).
 * 4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 5. Paste the web app URL into index.html: <form id="rsvp-form" data-endpoint="HERE">
 */
var NOTIFY_EMAIL = '';
var HEADINGS = ['Received', 'Reply from', 'Email', 'Coming?', 'Guest', 'Dinner', 'Allergies or dietary needs', 'Song request', 'Note'];
var MAX_GUESTS = 4;

function doGet() {
  return ContentService.createTextOutput('The RSVP form is connected.');
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (!p.name || !p.email || (p.attending !== 'Yes' && p.attending !== 'No')) return reply(false);

  var now = new Date();
  var rows = [];
  var count = p.attending === 'Yes' ? Math.min(Math.max(parseInt(p.guests, 10) || 1, 1), MAX_GUESTS) : 1;
  for (var i = 1; i <= count; i++) {
    rows.push([now, p.name, p.email, p.attending, i === 1 ? p.name : p['guest_' + i], p['meal_' + i], p['dietary_' + i],
      i === 1 ? p.song : '', i === 1 ? p.note : ''].map(clean));
  }

  var totals;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADINGS);
      sheet.setFrozenRows(1);
    }
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADINGS.length).setValues(rows);
    SpreadsheetApp.flush();
    totals = countUp(sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADINGS.length).getValues());
  } finally {
    lock.releaseLock();
  }

  /* The reply is already saved, so a mail problem must not tell the guest it failed. */
  if (NOTIFY_EMAIL) {
    try {
      var lines = rows.map(function (r) { return r[4] + (r[5] ? ': ' + r[5] : '') + (r[6] ? ' (' + r[6] + ')' : ''); });
      MailApp.sendEmail(NOTIFY_EMAIL,
        'RSVP: ' + p.name + (p.attending === 'Yes' ? ' is coming, party of ' + count : ' can\'t make it'),
        lines.concat(['', 'Email: ' + p.email, p.song ? 'Song: ' + p.song : '', p.note ? 'Note: ' + p.note : '', '', totals, '',
          'See everyone: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()]).join('\n'));
    } catch (err) { console.error(err); }
  }
  return reply(true);
}

/* Running totals for the email. If someone replies twice, only their latest reply counts. */
function countUp(rows) {
  var latest = {}, coming = 0, cant = 0, meals = {};
  rows.forEach(function (r) {
    var who = String(r[2]).trim().toLowerCase(), when = new Date(r[0]).getTime();
    if (!latest[who] || when >= latest[who]) latest[who] = when;
  });
  rows.forEach(function (r) {
    if (new Date(r[0]).getTime() !== latest[String(r[2]).trim().toLowerCase()]) return;
    if (r[3] !== 'Yes') { cant++; return; }
    coming++;
    if (r[5]) meals[r[5]] = (meals[r[5]] || 0) + 1;
  });
  return 'So far: ' + coming + ' coming, ' + cant + (cant === 1 ? ' reply' : ' replies') + ' saying no.\n' +
    'Dinners: ' + (Object.keys(meals).sort().map(function (m) { return meals[m] + ' ' + m; }).join(', ') || 'none yet');
}

/* Keep text as text, so nothing a guest types can run as a spreadsheet formula. */
function clean(v) {
  if (v instanceof Date) return v;
  v = String(v || '').slice(0, 2000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
