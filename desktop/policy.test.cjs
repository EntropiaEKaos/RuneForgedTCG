const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ORIGIN, ROUTES, classify } = require('./policy.cjs');
test('all official routes are allowed in the isolated game window', () => {
  for (const route of Object.values(ROUTES)) assert.equal(classify(ORIGIN + route), 'game');
});
test('origin checks reject deceptive hosts, userinfo and insecure schemes', () => {
  for (const bad of ['https://www.forgedconvergence.online.evil.test/', 'https://forgedconvergence.online/', 'https://www.forgedconvergence.online:444/'])
    assert.equal(classify(bad), 'external');
  for (const bad of ['http://www.forgedconvergence.online/', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,h', 'https://attacker@www.forgedconvergence.online/'])
    assert.equal(classify(bad), 'deny');
});
test('OAuth origins are narrowly allowlisted', () => {
  assert.equal(classify('https://discord.com/oauth2/authorize'), 'auth');
  assert.equal(classify('https://accounts.google.com/o/oauth2/v2/auth'), 'auth');
  assert.equal(classify('https://discord.com.evil.test/'), 'external');
});
