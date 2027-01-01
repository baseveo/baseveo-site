// Runs the code of the authentication, row level security, files and realtime guides in a browser,
// as three people. Not run by CI. In a new application created with the commands of the
// authentication guide, on a new local project that has the todos table:
//   for guide in authentication row-level-security files realtime; do
//     node ../baseveo-site/scripts/guide-app.mjs $guide .
//   done
//   baseveo db push && baseveo gen types -o src/database.ts && npx tsc && npx vite
// with .env.local and .env.server.local as the guides say; then, from the application:
//   node ../baseveo-site/scripts/check-feature-guides.mjs http://localhost:5173 [chromium path]
// The stack of the CLI sends no email and has no Google. On a server that has both, MAILPIT_URL
// (https://mailpit.axllent.org, as its SMTP server) adds these parts: SITE_URL must be the
// application, and people must have to confirm their address.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { chromium } from 'playwright-core';

const [address, executablePath] = process.argv.slice(2);
if (!address) throw new Error('Usage: node scripts/check-feature-guides.mjs <address of the application> [chromium path]');
const mailpit = process.env.MAILPIT_URL;
const run = Date.now();
const password = 'correct horse battery';
const browser = await chromium.launch({ executablePath });
const problems = [];

async function visitor(name) {
  const page = await (await browser.newContext()).newPage();
  page.on('pageerror', error => problems.push(name + ': ' + error.message));
  await page.goto(address);
  return { page, email: `${name}-${run}@example.com` };
}

/** Calls an exported function of a file of the guides in the page; its error comes back as text. */
function call({ page }, file, name, ...values) {
  return page.evaluate(async ([file, name, values]) => (await import(file))[name](...values), ['/src/' + file + '.ts', name, values]);
}
const refused = (promise, pattern) => assert.rejects(promise, pattern);
const script = (name, ...values) => execFileSync('node', ['--env-file=.env.server.local', 'scripts/' + name, ...values], { encoding: 'utf8' });

async function eventually(read, expected) {
  let actual;
  for (let turn = 0; turn < 50; turn++) {
    actual = await read();
    try { assert.deepEqual(actual, expected); return; } catch { await new Promise(next => setTimeout(next, 100)); }
  }
  assert.deepEqual(actual, expected);
}

const userId = ({ page }) => page.evaluate(async () => (await (await import('/src/baseveo.ts')).baseveo.auth.getSession()).data.user.id);

function totp(secret, step) {
  const bits = [...secret].map(letter => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(letter).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g).map(byte => parseInt(byte, 2)));
  const time = Buffer.alloc(8);
  time.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', key).update(time).digest();
  return String((digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
const step = () => Math.floor(Date.now() / 30_000);

/** The link and the code of the last email to an address, once there are `count` of them. */
async function lastEmail(email, count) {
  let messages;
  for (let turn = 0; turn < 100; turn++) {
    ({ messages } = await (await fetch(`${mailpit}/api/v1/search?query=to:${encodeURIComponent(email)}`)).json());
    if (messages.length >= count) break;
    await new Promise(next => setTimeout(next, 100));
  }
  assert.equal(messages.length, count, 'emails to ' + email);
  const { Text: text } = await (await fetch(`${mailpit}/api/v1/message/${messages[0].ID}`)).json();
  return { link: text.match(/https?:\/\/\S+token=\S+/)[0], code: text.match(/\b\d{6}\b/)[0] };
}

async function signUp(person, title) {
  const todo = await call(person, 'first-todo', 'signUpAndAddTodo', person.email, password, title);
  if (!mailpit) return todo;
  assert.equal(todo, null, 'the server must ask for a confirmation');
  await person.page.goto((await lastEmail(person.email, 1)).link);
  await person.page.evaluate(async () => { const { data, error } = await (await import('/src/session.ts')).opening; if (error || !data) throw error; });
  assert.ok(!person.page.url().includes('token'), 'the token stays in the address');
  return person.page.evaluate(async title => {
    const { data, error } = await (await import('/src/baseveo.ts')).baseveo.from('todos').insert({ title }).select().single();
    if (error) throw error;
    return data;
  }, title);
}

try {
  const [alice, bob, carol] = await Promise.all(['alice', 'bob', 'carol'].map(visitor));
  const milk = await signUp(alice, 'milk');
  await signUp(bob, 'bread');
  await signUp(carol, 'eggs');
  const [aliceId, bobId, carolId] = await Promise.all([alice, bob, carol].map(userId));

  // Authentication
  await alice.page.reload();
  await alice.page.evaluate(async () => { window.seen = []; await (await import('/src/current-user.ts')).followUser(email => window.seen.push(email)); });
  await call(alice, 'password', 'signOut');
  await refused(call(alice, 'password', 'signIn', alice.email, 'not her password'), /password/i);
  await call(alice, 'password', 'signIn', alice.email, password);
  assert.deepEqual(await alice.page.evaluate(() => window.seen), [alice.email, null, alice.email]);
  assert.equal(await call(alice, 'google', 'hasGoogle'), !!mailpit);
  console.log('sign-up, kept session, sign-out and sign-in');

  if (mailpit) {
    // The return from Google needs a real account there: this checks the way out.
    const leaving = alice.page.waitForRequest('https://accounts.google.com/**');
    await call(alice, 'google', 'signInWithGoogle').catch(() => {}); // the page leaves
    const asked = new URL((await leaving).url());
    assert.match(asked.searchParams.get('redirect_uri'), /\/auth\/v1\/callback$/);
    await alice.page.goto(address + '/?error=access_denied');
    assert.equal(await alice.page.evaluate(async () => (await import('/src/session.ts')).refusal), 'access_denied');
    console.log('the way to Google, and a refusal on the way back');

    const dave = await visitor('dave');
    await call(dave, 'email', 'sendSignInEmail', dave.email);
    const { link, code } = await lastEmail(dave.email, 1);
    await refused(call(dave, 'email', 'enterCode', dave.email, code === '000000' ? '111111' : '000000'), /./);
    await call(dave, 'email', 'enterCode', dave.email, code);
    assert.ok(await userId(dave));
    await dave.page.goto(link);
    assert.equal(await dave.page.evaluate(async () => (await (await import('/src/session.ts')).opening).error?.details.reason), 'link_used');
    await call(dave, 'email', 'sendPasswordReset', `nobody-${run}@example.com`);
    await new Promise(next => setTimeout(next, 61_000)); // one email a minute for an address
    await call(dave, 'email', 'sendPasswordReset', dave.email);
    await dave.page.goto((await lastEmail(dave.email, 2)).link);
    assert.equal(await dave.page.evaluate(async () => { const session = await import('/src/session.ts'); await session.opening; return session.mustChoosePassword; }), true);
    await call(dave, 'email', 'choosePassword', 'another long password');
    await call(dave, 'password', 'signOut');
    await call(dave, 'password', 'signIn', dave.email, 'another long password');
    console.log('sign-in email by code, used link, password reset');
  }

  // Row level security
  const titles = async person => (await call(person, 'sharing', 'readTodos')).map(todo => todo.title);
  assert.deepEqual(await titles(alice), ['milk']);
  await refused(call(bob, 'sharing', 'share', milk.id, bobId), /./);
  await call(alice, 'sharing', 'share', milk.id, bobId);
  assert.deepEqual(await titles(bob), ['milk', 'bread']);
  assert.deepEqual(await titles(carol), ['eggs']);
  const changed = await bob.page.evaluate(async id => (await (await import('/src/baseveo.ts')).baseveo.from('todos').update({ title: 'beer' }).eq('id', id)).data, milk.id);
  assert.deepEqual(changed, [], 'a member changed the todo');
  console.log('own rows, shared rows, refused writes');

  // Realtime, while the todo is shared
  const follow = person => person.page.evaluate(async () => {
    window.lists = [];
    window.stop = (await import('/src/live-todos.ts')).followTodos(todos => window.lists.push(todos.map(todo => todo.title)), error => { throw error; });
  });
  const last = person => () => person.page.evaluate(() => window.lists.at(-1));
  await Promise.all([follow(alice), follow(bob), follow(carol)]);
  await eventually(last(alice), ['milk']);
  await eventually(last(bob), ['milk', 'bread']);
  await eventually(last(carol), ['eggs']);
  await alice.page.evaluate(async id => { const { error } = await (await import('/src/baseveo.ts')).baseveo.from('todos').update({ title: 'oat milk' }).eq('id', id); if (error) throw error; }, milk.id);
  await eventually(last(alice), ['oat milk']);
  await eventually(last(bob), ['oat milk', 'bread']);
  assert.equal(await carol.page.evaluate(() => window.lists.length), 1, 'Carol was told of a row that she cannot read');
  await bob.page.evaluate(() => window.stop());

  const count = person => person.page.evaluate(async () => { window.leave = (await import('/src/visitors.ts')).countVisitors('home', visitors => { window.visitors = visitors; }); });
  await Promise.all([count(alice), count(carol)]);
  await eventually(() => alice.page.evaluate(() => window.visitors), 2);
  await carol.page.evaluate(() => window.leave());
  await eventually(() => alice.page.evaluate(() => window.visitors), 1);

  const enter = (person, id) => person.page.evaluate(async ([todo, id]) => {
    window.room = { people: [], typing: [], closed: null };
    window.entered = (await import('/src/todo-room.ts')).openRoom(todo, id, {
      onPeople: people => { window.room.people = people.sort(); }, onTyping: from => window.room.typing.push(from), onClosed: reason => { window.room.closed = reason; },
    });
  }, [milk.id, id]);
  await Promise.all([enter(alice, aliceId), enter(bob, bobId), enter(carol, carolId)]);
  await eventually(() => alice.page.evaluate(() => window.room.people), [aliceId, bobId].sort());
  await eventually(() => carol.page.evaluate(() => window.room.closed), 'channel_access_denied');
  await bob.page.evaluate(() => window.entered.sayTyping());
  await eventually(() => alice.page.evaluate(() => window.room.typing), [bobId]);
  assert.deepEqual(await carol.page.evaluate(() => window.room.typing), []);
  console.log('live rows, visitors, private rooms');

  await call(alice, 'sharing', 'stopSharing', milk.id, bobId);
  assert.deepEqual(await titles(bob), ['bread']);

  // An administrator, then the second factor that they need
  script('make-admin.mjs', carolId);
  const renew = person => person.page.evaluate(async () => { const { error } = await (await import('/src/baseveo.ts')).baseveo.auth.refreshSession(); if (error) throw error; });
  await renew(carol);
  assert.deepEqual(await titles(carol), ['eggs'], 'an administrator without a second factor reads everything');
  assert.equal(await call(carol, 'second-factor', 'needsCode'), false);
  const enrolment = await call(carol, 'second-factor', 'startEnrolment', password);
  assert.ok(enrolment.qrCode.startsWith('data:image/svg+xml'));
  const recoveryCodes = await call(carol, 'second-factor', 'finishEnrolment', enrolment.factorId, totp(enrolment.secret, step()));
  const everything = await titles(carol);
  for (const title of ['oat milk', 'bread', 'eggs']) assert.ok(everything.includes(title), 'the administrator misses ' + title);
  await call(carol, 'password', 'signOut');
  await call(carol, 'password', 'signIn', carol.email, password);
  assert.equal(await call(carol, 'second-factor', 'needsCode'), true);
  assert.deepEqual(await titles(carol), ['eggs']);
  await refused(call(carol, 'second-factor', 'enterSecondFactor', '000000'), /./);
  await call(carol, 'second-factor', 'enterSecondFactor', totp(enrolment.secret, step() + 1)); // a code works once: the next one
  assert.equal((await titles(carol)).length, everything.length);
  await call(carol, 'password', 'signOut');
  await call(carol, 'password', 'signIn', carol.email, password);
  await call(carol, 'second-factor', 'enterRecoveryCode', recoveryCodes[0]);
  assert.equal(await call(carol, 'second-factor', 'needsCode'), false);
  console.log('administrator, second factor, recovery code');

  // Files
  script('create-buckets.mjs');
  script('create-buckets.mjs'); // again, as on the next deployment
  const attach = (person, name, type, size = 10) => person.page.evaluate(async ([name, type, size]) =>
    (await import('/src/attachments.ts')).attach(new File(['x'.repeat(size)], name, { type })), [name, type, size]);
  const path = await attach(alice, 'été.pdf', 'application/pdf');
  assert.deepEqual(await call(alice, 'attachments', 'listAttachments'), [{ path, name: 'été.pdf', size: 10 }]);
  await refused(attach(alice, 'a.html', 'text/html'), /Choose an image or a PDF/);
  await refused(attach(alice, 'big.png', 'image/png', 5_000_001), /too large/);
  assert.deepEqual(await call(bob, 'attachments', 'listAttachments'), []);
  await refused(call(bob, 'links', 'viewUrl', path), /./);
  const intruding = await bob.page.evaluate(async folder => (await (await import('/src/baseveo.ts')).baseveo.storage.from('attachments').upload(folder + '/x', new Blob(['x'], { type: 'image/png' }))).error?.code, aliceId);
  assert.equal(intruding, 'permission_denied');
  const view = await call(alice, 'links', 'viewUrl', path);
  assert.equal(await (await fetch(view)).text(), 'x'.repeat(10));
  const save = await fetch(await call(alice, 'links', 'saveUrl', path, 'été.pdf'));
  assert.match(save.headers.get('content-disposition'), /attachment.*%C3%A9t%C3%A9\.pdf/i);
  await call(alice, 'attachments', 'removeAttachment', path);
  assert.equal((await fetch(view)).status, 404);
  const change = content => alice.page.evaluate(async content => (await import('/src/avatar.ts')).changeAvatar(new File([content], 'me.png', { type: 'image/png' })), content);
  await change('first');
  const avatar = await fetch(await change('second'));
  assert.equal(await avatar.text(), 'second');
  assert.equal(avatar.headers.get('cache-control'), 'no-cache');
  const stolen = await bob.page.evaluate(async id => (await (await import('/src/baseveo.ts')).baseveo.storage.from('avatars').upload(id, new Blob(['x'], { type: 'image/png' }), { upsert: true })).error?.code, aliceId);
  assert.equal(stolen, 'permission_denied');
  console.log('private files, signed addresses, pictures');

  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
