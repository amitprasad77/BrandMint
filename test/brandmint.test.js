import test from 'node:test';
import assert from 'node:assert/strict';
import { attachDomains, generateNames, parseModelJson, slugify } from '../lib/brandmint.js';

test('slugify keeps letters and numbers only', () => {
  assert.equal(slugify('Nova Pay!'), 'novapay');
  assert.equal(slugify(''), '');
});

test('parseModelJson reads fenced JSON objects', () => {
  const names = parseModelJson('```json\n{"names":[{"name":"Nimbus","tagline":"Fast","story":"Sky.","logoConcept":"Cloud"}]}\n```');
  assert.equal(names.length, 1);
  assert.equal(names[0].name, 'Nimbus');
  assert.equal(names[0].domains, undefined);
});

test('generateNames rejects a missing industry before calling Groq', async () => {
  let called = false;
  const result = await generateNames({}, { GROQ_API_KEY: 'test' }, async () => {
    called = true;
    return { ok: false, text: async () => '' };
  });
  assert.equal(result.status, 400);
  assert.equal(called, false);
});

test('generateNames reports a missing API key', async () => {
  const result = await generateNames({ industry: 'SaaS' }, {});
  assert.equal(result.status, 500);
  assert.match(result.body.error, /GROQ_API_KEY/);
});

test('generateNames attaches real domain lookups and ignores model guesses', async () => {
  const fetchImpl = async (url) => {
    const target = String(url);
    if (target.includes('api.groq.com')) {
      return {
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                names: [{
                  name: 'Nimbus',
                  tagline: 'Clear names, fast',
                  story: 'A cloud you can name.',
                  logoConcept: 'White cloud, gold type.',
                  domains: { com: false, io: false, ai: false, in: false }
                }]
              })
            }
          }]
        })
      };
    }
    if (target.endsWith('nimbus.com')) return { status: 404 };
    if (target.endsWith('nimbus.io')) return { status: 200 };
    throw new Error('lookup failed');
  };

  const result = await generateNames({ industry: 'SaaS', vibe: 'Minimal & Clean' }, { GROQ_API_KEY: 'test' }, fetchImpl);
  assert.equal(result.status, 200);
  assert.equal(result.body.names[0].domains.com, true);
  assert.equal(result.body.names[0].domains.io, false);
  assert.equal(result.body.names[0].domains.ai, null);
  assert.equal(result.body.names[0].domains.in, null);
});

test('attachDomains marks an empty slug as unknown', async () => {
  const names = await attachDomains([{ name: '!!!' }], async () => {
    throw new Error('should not be called');
  });
  assert.deepEqual(names[0].domains, { com: null, io: null, ai: null, in: null });
});
