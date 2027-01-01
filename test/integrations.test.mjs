import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const config = file => JSON.parse(read(file))
const names = ['iskra-llm-balanced','iskra-llm-fast','iskra-llm-powerful']
const url = 'https://cloud.iskrabot.ru/api/openai/v1'
const key = 'ISKRA_API_KEY'

test('Crush plugin declares only the three client routes and uses an environment key', () => {
  const plugin = read('iskra.sh')
  assert.ok(plugin.includes('--base-url ' + url))
  assert.ok(plugin.includes('--api-key "$ISKRA_API_KEY"'))
  assert.ok(plugin.includes('--discover-models false'))
  assert.deepEqual([...plugin.matchAll(/^model add iskra\/(\S+)/gm)].map(m => m[1]).sort(), names)
})

test('OpenCode 2 exposes only tool-capable Iskra routes', () => {
  const snippet = config('opencode/opencode.json')
  assert.deepEqual(Object.keys(snippet), ['providers'])
  const {iskra} = snippet.providers
  assert.deepEqual(Object.keys(iskra.models).sort(), names)
  assert.equal(iskra.settings.baseURL, url)
  assert.equal(iskra.package, '@opencode/ai/providers/openai-compatible')
  assert.deepEqual(iskra.env, [key])
  assert.equal(iskra.settings.apiKey, undefined)
})

test('OpenCode uses the Iskra output field and an explicit input budget per route', () => {
  const {providers: {iskra}} = config('opencode/opencode.json')
  assert.equal(iskra.compatibility?.maxTokensField, 'max_tokens')
  for (const id of names) {
    const input = id === 'iskra-llm-powerful' ? 131072 : 32768
    const {limit} = iskra.models[id]
    assert.deepEqual(limit, {context: 1000000, input, output: 16384}, id)
  }
})

test('Pi extension registers the same provider as the standalone configuration', async () => {
  const {providers: {iskra}} = config('pi/models.json')
  assert.deepEqual(iskra.models.map(m => m.id).sort(), names)
  assert.equal(iskra.baseUrl, url)
  assert.equal(iskra.api, 'openai-completions')
  assert.equal(iskra.apiKey,'$' + key)
  const {default: install} = await import('../pi/index.js')
  const calls = []
  install({registerProvider: (...args) => calls.push(args)})
  assert.equal(calls.length, 1)
  const [[id, {models, ...registered}]] = calls
  const {models: source, ...settings} = iskra
  assert.equal(id, 'iskra')
  assert.deepEqual(registered, settings)
  assert.deepEqual(models.map(m => m.id), source.map(m => m.id))
  for (const model of source) assert.equal(model.compat?.maxTokensField, 'max_tokens', model.id)
  for (const model of models) {
    assert.deepEqual(model.input, ['text'])
    assert.equal(model.reasoning, false)
    assert.equal(model.compat?.maxTokensField, 'max_tokens', model.id)
    assert.match(model.label, /MT/)
    for (const field of ['input','output','cacheRead','cacheWrite'])
      assert.equal(typeof model.cost[field], 'number')
  }
})

test('MCP registration requests a private bearer credential for one remote', () => {
  const {remotes} = config('mcp/server.json')
  assert.equal(remotes.length,1)
  const [{type, url, headers}] = remotes
  assert.equal(type,'streamable-http')
  assert.equal(url,'https://cloud.iskrabot.ru/mcp')
  const [auth] = headers
  assert.equal(auth.name,'Authorization')
  assert.equal(auth.value,'Bearer {api_key}')
  assert.equal(auth.variables.api_key.isSecret,true)
  assert.equal(auth.variables.api_key.isRequired,true)
  assert.equal(auth.variables.api_key.default,undefined)
})

test('MCP clients use the remote and delegate only the example diff to the agent', () => {
  const {remotes: [{url}]} = config('mcp/server.json')
  const claude = config('mcp/claude.json').mcpServers.iskra
  assert.equal(claude.url, url)
  assert.equal(claude.headers.Authorization, 'Bearer ${ISKRA_MCP_KEY}')
  const codex = read('mcp/codex.toml')
  assert.ok(codex.includes('url = "' + url + '"'))
  assert.ok(codex.includes('bearer_token_env_var = "ISKRA_MCP_KEY"'))
  const {name, arguments: {body}} = config('mcp/review.json')
  assert.ok(codex.includes('enabled_tools = ["' + name + '"]'))
  assert.equal(name, 'openAIChatCompletions')
  assert.equal(body.model, 'iskra-agent')
  assert.equal(body.tools, undefined)
  assert.match(body.messages[0].content, /\+    return a - b/)
})
