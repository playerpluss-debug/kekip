// Optional local CPU worker. Only bind loopback. No chat logs, tools or public routes.
import { createServer } from 'node:http';
import { getLlama } from 'node-llama-cpp';
if (!process.env.CITY_GGUF) throw Error('Set CITY_GGUF to your local Qwen3 GGUF file');
const llama = await getLlama({ gpu: false });
const model = await llama.loadModel({ modelPath: process.env.CITY_GGUF });
const ctx = await model.createContext({
  contextSize: 2048,
  threads: Math.max(1, Math.min(8, Number(process.env.CITY_THREADS) || 4)),
});
const seq = ctx.getSequence();
let busy = false;
createServer(async (req, res) => {
  if (
    req.method !== 'POST' ||
    req.url !== '/api/chat' ||
    req.headers.origin ||
    req.headers['content-type'] !== 'application/json'
  )
    return res.writeHead(403).end();
  if (busy) return res.writeHead(429).end();
  busy = true;

  try {
    const abort = new AbortController();
    res.on('close', () => abort.abort());
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 8000) throw Error();
    }
    const { messages } = JSON.parse(body);
    const [system, ...turns] = messages;
    const clean = (value) => value.replace(/[<>]/g, '').slice(0, 700);
    await seq.clearHistory();
    // Qwen3 ChatML. Strip delimiters from untrusted content before special-token parsing.
    const prompt =
      [system, ...turns.slice(-7)]
        .map((m) => {
          const role = ['system', 'user', 'assistant'].includes(m.role) ? m.role : 'user';
          return '<|im_start|>' + role + '\n' + clean(m.content) + '<|im_end|>\n';
        })
        .join('') + '<|im_start|>assistant\n<think>\n\n</think>\n\n';
    const tokens = model.tokenize(prompt, true);
    if (tokens.length > 1950) throw Error();
    const generated = [];
    for await (const token of seq.evaluate(tokens, { temperature: 0.4, topP: 0.9, topK: 20 })) {
      if (abort.signal.aborted || model.isEogToken(token)) break;
      generated.push(token);
      if (generated.length >= 42 || model.detokenize(generated).includes('\n')) break;
    }
    const raw = generated.length >= 42 ? '' : model.detokenize(generated);
    const content = raw
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .trim()
      .replace(/^NPC:\s*/i, '')
      .split('\n')[0];
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ message: { content } }));
  } catch {
    res.writeHead(503).end();
  } finally {
    busy = false;
  }
}).listen(11435, '127.0.0.1', () => console.log('CPU worker ready'));
