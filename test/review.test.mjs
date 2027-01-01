import {test as nodeTest} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const test = ['darwin', 'linux'].includes(process.platform) ? nodeTest : nodeTest.skip
const root = fileURLToPath(new URL('../', import.meta.url))
const run = ({input = 'Question?', confirm = 'approve', scenario = '', key = 'fixture-key', args = []} = {}) => {
  const command = [process.execPath, '--import', './test/mock-review.mjs', 'bin/iskra-review.mjs', ...args]
  if (confirm !== null) command.unshift('python3', 'test/with-tty.py', confirm)
  const {status, stdout, stderr, error} = spawnSync(command[0], command.slice(1), {
    cwd: root, detached: true, input, encoding: 'utf8', timeout: 8000,
    env: {PATH: process.env.PATH, ISKRA_REVIEW_KEY: key, ISKRA_API_KEY: 'wrong', SCENARIO: scenario},
  })
  assert.ifError(error)
  assert.doesNotMatch(stderr, /fixture-key|private body|MODULE_NOT_FOUND|Traceback/)
  const calls = [...stderr.matchAll(/^FETCH (.+)$/gm)].map(m => JSON.parse(m[1]))
  return {status, stdout, stderr, calls}
}

test('only explicit terminal approval sends one fresh agent question with the previewed text', () => {
  const input = 'diff --git a/x b/x\n-\tвопрос?\n+ 🧑\n'
  const {status, stdout, stderr, calls} = run({input})
  assert.equal(status, 0, stderr)
  assert.equal(calls.length, 1)
  const {body, ...request} = calls[0]
  assert.deepEqual(request, {
    url: 'https://cloud.iskrabot.ru/api/openai/v1/chat/completions',
    method: 'POST', redirect: 'error', timed: true, authOK: true, type: 'application/json',
  })
  const content = body.messages[0].content
  assert.deepEqual(body, {model: 'iskra-agent', messages: [{role: 'user', content}]})
  assert.ok(content.endsWith(input))
  const preview = stderr.slice(stderr.indexOf('--- Message to Iskra ---'))
  assert.ok(preview.replaceAll('\r\n', '\n').includes(content))
  assert.match(preview, /cloud\.iskrabot\.ru/)
  assert.match(preview, /MT/)
  assert.match(preview, /Type [0-9]{4} to send/)
  assert.match(preview, /API requests/i)
  assert.equal(stdout, 'Result ✓\n')
})

test('declining, EOF, no tty, invalid keys and unexpected flags never send', () => {
  for (const options of [{confirm: 'n\n'}, {confirm: 'early'}, {confirm: 'long decline message\n'}, {confirm: '\n'}, {confirm: '\x04'}, {confirm: '\x03'},
    {confirm: null, input: 'y\n'}, {key: ''}, {key: 'fixture-key\ninjected'}, {args: ['--yes']}]) {
    const {status, stdout, calls} = run(options)
    assert.notEqual(status, 0)
    assert.equal(stdout, '')
    assert.deepEqual(calls, [])
  }
  const help = run({args: ['--help'], key: '', confirm: null})
  assert.equal(help.status, 0)
  assert.match(help.stdout, /ISKRA_REVIEW_KEY/)
  assert.deepEqual(help.calls, [])
})

test('input is bounded in bytes without truncation and rejects unsafe terminal input', () => {
  const exact = 'я'.repeat(32767) + '\r\n'
  assert.ok(run({input: exact}).calls[0].body.messages[0].content.endsWith(exact))
  for (const input of [exact + 'x', '', '  \n', Buffer.of(0xff), '\uFEFFtext', 'a\0b',
    'x\x1b[2J', 'a\rb', '\u202ex', 'a\x9bb', 'a\u3164b', 'a\uFE0Fb']) {
    const r = run({input})
    assert.notEqual(r.status, 0)
    assert.deepEqual(r.calls, [])
    assert.doesNotMatch(r.stderr, /press Enter to cancel/)
  }
})

test('post-send failures never expose bodies, retry or continue an interaction', () => {
  for (const scenario of ['401', 'redirect', 'timeout', 'offline', 'invalid', 'empty', 'role', 'truncated', 'interaction']) {
    const r = run({scenario})
    assert.notEqual(r.status, 0, scenario)
    assert.equal(r.calls.length, 1, scenario)
    assert.equal(r.stdout, '')
    assert.match(r.stderr, /before retrying/i)
    if (scenario === '401') assert.match(r.stderr, /401/)
  }
  const r = run({scenario: 'escapes'})
  assert.equal(r.status, 0)
  assert.match(r.stdout, /a.*b.*c/)
  assert.doesNotMatch(r.stdout, /[\x1b\u202e\r]/)
})
