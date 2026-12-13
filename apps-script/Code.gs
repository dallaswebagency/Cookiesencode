/**
 * Cookies Encode: pricing page plan requests.
 * Deploy as a web app (Execute as: me, Who has access: Anyone).
 * Sends a branded email to the team and a thank-you email to the customer,
 * and logs every request to a Google Sheet called "Cookies Encode plan requests".
 */
var ADMIN_EMAIL = 'nc@cookiesencode.us';
var BRAND = 'Cookies Encode';
var SITE = 'https://dallaswebagency.github.io/Cookiesencode/';
var LOGO = SITE + 'assets/img/logo-email-dark.png';
var PHOTO = SITE + 'assets/img/nakul-chandra.jpg';
var BOOK = SITE + 'book-a-call/';
var SHEET_NAME = 'Cookies Encode plan requests';

function doPost(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p._honey) return json_({ ok: true });
    var email = String(p.email || '').trim();
    var name = String(p.name || '').trim();
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json_({ ok: false, error: 'missing' });
    var items = [];
    try { items = JSON.parse(p.items || '[]'); } catch (x) {}

    logRow_(p, items);

    MailApp.sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email,
      name: BRAND + ' Website',
      subject: 'New plan request from ' + name + (p.company ? ' (' + p.company + ')' : '') + ' | ' + (p.first || ''),
      htmlBody: adminHtml_(p, items)
    });

    MailApp.sendEmail({
      to: email,
      replyTo: ADMIN_EMAIL,
      name: 'Nakul at ' + BRAND,
      subject: 'Thanks ' + first_(name) + ', we have your plan',
      htmlBody: customerHtml_(p, items)
    });
    return json_({ ok: true });
  } catch (err) {
    MailApp.sendEmail(ADMIN_EMAIL, 'Plan request error', String(err) + '\n\n' + JSON.stringify(p, null, 2));
    return json_({ ok: false });
  }
}

function doGet() { return json_({ ok: true, service: 'plan-requests' }); }

/* ---------- helpers ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function first_(n) { return String(n).split(' ')[0]; }

function logRow_(p, items) {
  try {
    var files = DriveApp.getFilesByName(SHEET_NAME);
    var ss = files.hasNext() ? SpreadsheetApp.open(files.next()) : SpreadsheetApp.create(SHEET_NAME);
    var sh = ss.getSheets()[0];
    if (sh.getLastRow() === 0) sh.appendRow(['Date', 'Name', 'Email', 'Company', 'Phone', 'Website', 'Plan', 'Monthly', 'One-time', 'First payment', 'Message', 'Page']);
    sh.appendRow([new Date(), p.name, p.email, p.company, p.phone, p.website, items.map(function (i) { return i.name + ' (' + i.price + ')'; }).join(', '), p.monthly, p.onetime, p.first, p.message, p.page]);
  } catch (e) {}
}

function itemsRows_(items) {
  return items.map(function (i) {
    return '<tr><td style="padding:14px 0;border-bottom:1px solid #E7E9EC;font:15px/1.4 Arial,sans-serif;color:#10141F;"><b>' + esc_(i.name) + '</b><br><span style="color:#5A6072;font-size:13px;">' + esc_(i.note) + '</span></td>' +
      '<td align="right" style="padding:14px 0;border-bottom:1px solid #E7E9EC;font:600 15px Arial,sans-serif;color:#10141F;white-space:nowrap;">' + esc_(i.price) + '</td></tr>';
  }).join('');
}

function totalsRows_(p) {
  var row = function (k, v, strong) {
    return '<tr><td style="padding:6px 0;font:' + (strong ? '700 16px' : '14px') + ' Arial,sans-serif;color:#10141F;">' + k + '</td><td align="right" style="padding:6px 0;font:' + (strong ? '700 16px' : '600 14px') + ' Arial,sans-serif;color:' + (strong ? '#74603D' : '#10141F') + ';">' + esc_(v) + '</td></tr>';
  };
  return row('Monthly total', p.monthly) + row('One-time total', p.onetime) + row('First payment', p.first, true);
}

function shell_(inner, preheader) {
  return '<!doctype html><html><body style="margin:0;padding:0;background:#F3F4F6;">' +
    '<div style="display:none;max-height:0;overflow:hidden;">' + esc_(preheader) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F4F6;"><tr><td align="center" style="padding:28px 12px;">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">' +
    '<tr><td style="background:#10141F;padding:26px 32px;"><a href="' + SITE + '"><img src="' + LOGO + '" width="220" alt="Cookies Encode" style="display:block;width:220px;height:auto;border:0;"></a></td></tr>' +
    inner +
    '<tr><td style="background:#10141F;padding:22px 32px;font:12px/1.6 Arial,sans-serif;color:#9A9690;">' +
    '<b style="color:#DCC8A2;">Cookies Encode</b>, formerly Dallas Web Agency<br>2870 Liberty Street 36, Dallas, TX 75212<br>' +
    '<a href="mailto:' + ADMIN_EMAIL + '" style="color:#C9CDD6;">' + ADMIN_EMAIL + '</a> &nbsp;|&nbsp; <a href="' + SITE + '" style="color:#C9CDD6;">cookiesencode.us</a></td></tr>' +
    '</table></td></tr></table></body></html>';
}

function customerHtml_(p, items) {
  var steps = [
    ['We review your plan', 'Nakul looks at what you picked and your notes, usually the same day.'],
    ['We reply within one business day', 'You get a short email with any questions and a few times to talk.'],
    ['A 30-minute call', 'We confirm scope and a start date. No payment is taken before this call.']
  ].map(function (s, i) {
    return '<tr><td valign="top" style="padding:0 14px 16px 0;width:32px;"><div style="width:30px;height:30px;border-radius:15px;background:#10141F;color:#DCC8A2;font:700 13px/30px Arial,sans-serif;text-align:center;">' + (i + 1) + '</div></td>' +
      '<td valign="top" style="padding:0 0 16px;font:14px/1.55 Arial,sans-serif;color:#5A6072;"><b style="color:#10141F;font-size:15px;">' + s[0] + '</b><br>' + s[1] + '</td></tr>';
  }).join('');
  var inner =
    '<tr><td style="padding:36px 32px 8px;">' +
      '<p style="margin:0 0 6px;font:italic 18px Georgia,serif;color:#74603D;">Thank you, ' + esc_(first_(p.name)) + '.</p>' +
      '<h1 style="margin:0 0 14px;font:700 26px/1.25 Arial,sans-serif;color:#10141F;">Your plan is with our team.</h1>' +
      '<p style="margin:0;font:15px/1.6 Arial,sans-serif;color:#5A6072;">Thanks for choosing Cookies Encode. Here is a copy of what you sent, so you have it handy.</p>' +
    '</td></tr>' +
    '<tr><td style="padding:18px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + itemsRows_(items) + '</table></td></tr>' +
    '<tr><td style="padding:14px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F6F7;border-radius:8px;"><tr><td style="padding:14px 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + totalsRows_(p) + '</table></td></tr></table></td></tr>' +
    '<tr><td style="padding:30px 32px 6px;"><h2 style="margin:0 0 16px;font:700 18px Arial,sans-serif;color:#10141F;">What happens next</h2><table role="presentation" cellpadding="0" cellspacing="0">' + steps + '</table></td></tr>' +
    '<tr><td style="padding:4px 32px 28px;"><a href="' + BOOK + '" style="display:inline-block;padding:14px 24px;border-radius:4px;background:#DCC8A2;color:#10141F;font:700 15px Arial,sans-serif;text-decoration:none;">Pick a time for your call &rarr;</a></td></tr>' +
    '<tr><td style="padding:0 32px 32px;"><table role="presentation" cellpadding="0" cellspacing="0" style="border-top:1px solid #E7E9EC;width:100%;"><tr>' +
      '<td style="padding-top:20px;width:64px;" valign="top"><img src="' + PHOTO + '" width="52" height="52" alt="Nakul Chandra" style="display:block;border-radius:26px;"></td>' +
      '<td style="padding-top:20px;font:14px/1.55 Arial,sans-serif;color:#5A6072;" valign="top">Any questions in the meantime? Just reply to this email and it comes straight to me.<br><br><b style="color:#10141F;">Nakul Chandra</b><br>Founder, Cookies Encode</td>' +
    '</tr></table></td></tr>';
  return shell_(inner, 'Thanks for sending your plan. Here is your summary and what happens next.');
}

function adminHtml_(p, items) {
  var f = function (k, v) { return v ? '<tr><td style="padding:8px 0;width:120px;font:13px Arial,sans-serif;color:#5A6072;" valign="top">' + k + '</td><td style="padding:8px 0;font:14px/1.5 Arial,sans-serif;color:#10141F;">' + v + '</td></tr>' : ''; };
  var site = p.website ? '<a href="' + esc_(/^https?:/.test(p.website) ? p.website : 'https://' + p.website) + '" style="color:#74603D;">' + esc_(p.website) + '</a>' : '';
  var inner =
    '<tr><td style="padding:32px 32px 6px;"><p style="margin:0 0 4px;font:700 12px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#74603D;">New plan request</p>' +
      '<h1 style="margin:0;font:700 24px/1.3 Arial,sans-serif;color:#10141F;">' + esc_(p.name) + (p.company ? ' from ' + esc_(p.company) : '') + '</h1>' +
      '<p style="margin:8px 0 0;font:15px Arial,sans-serif;color:#5A6072;">First payment <b style="color:#10141F;">' + esc_(p.first) + '</b></p></td></tr>' +
    '<tr><td style="padding:14px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + itemsRows_(items) + '</table></td></tr>' +
    '<tr><td style="padding:14px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F6F7;border-radius:8px;"><tr><td style="padding:14px 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + totalsRows_(p) + '</table></td></tr></table></td></tr>' +
    '<tr><td style="padding:22px 32px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
      f('Name', esc_(p.name)) + f('Email', '<a href="mailto:' + esc_(p.email) + '" style="color:#74603D;">' + esc_(p.email) + '</a>') + f('Company', esc_(p.company)) +
      f('Phone', p.phone ? '<a href="tel:' + esc_(p.phone) + '" style="color:#74603D;">' + esc_(p.phone) + '</a>' : '') + f('Website', site) +
      f('Message', esc_(p.message).replace(/\n/g, '<br>')) + f('Sent from', '<span style="color:#9A9690;font-size:12px;">' + esc_(p.page) + '</span>') +
    '</table></td></tr>' +
    '<tr><td style="padding:24px 32px 32px;"><a href="mailto:' + esc_(p.email) + '?subject=' + encodeURIComponent('Your Cookies Encode plan') + '" style="display:inline-block;padding:13px 22px;border-radius:4px;background:#10141F;color:#DCC8A2;font:700 14px Arial,sans-serif;text-decoration:none;">Reply to ' + esc_(first_(p.name)) + ' &rarr;</a></td></tr>';
  return shell_(inner, p.name + ' sent a plan request: ' + (p.first || ''));
}

/** Run once from the editor to approve permissions and send yourself both sample emails. */
function testSend() {
  doPost({ parameter: {
    name: 'Test Customer', email: ADMIN_EMAIL, company: 'Sample Co', phone: '+1 555 0100', website: 'example.com',
    message: 'This is a test of the plan request emails.',
    items: JSON.stringify([{ name: 'AI Partner', note: '70 team hours a month', price: '$2,499/month' }, { name: 'AI Discovery Sprint', note: 'Two weeks to a ranked AI roadmap', price: '$990 one-time' }]),
    monthly: '$2,499/month', onetime: '$990', first: '$3,489', page: SITE + 'pricing/'
  } });
}
