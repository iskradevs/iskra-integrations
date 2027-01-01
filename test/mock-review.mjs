// Loaded by --import in a fresh CLI process with a synthetic environment.
globalThis.fetch = async (url, opts) => {
  const {method, headers, body, redirect, signal} = opts
  console.error('FETCH ' + JSON.stringify({
    url, method, redirect, timed: signal instanceof AbortSignal,
    authOK: new Headers(headers).get('authorization') === 'Bearer fixture-key',
    type: new Headers(headers).get('content-type'), body: JSON.parse(body),
  }))
  const reply = {choices: [{finish_reason: 'stop', message: {role: 'assistant', content: 'Result ✓'}}]}
  switch (process.env.SCENARIO) {
    case '401': return new Response('private body', {status: 401})
    case 'redirect': return Response.redirect('https://example.invalid')
    case 'timeout': throw new DOMException('private body', 'TimeoutError')
    case 'offline': throw new Error('private body')
    case 'invalid': return new Response('private body')
    case 'empty': return Response.json({choices: []})
    case 'interaction': reply.interaction = {inputs: []}; break
    case 'role': reply.choices[0].message.role = 'user'; break
    case 'truncated': reply.choices[0].finish_reason = 'length'; break
    case 'escapes': reply.choices[0].message.content = 'a\x1b[2Jb\u202ec\r'; break
  }
  return Response.json(reply)
}
