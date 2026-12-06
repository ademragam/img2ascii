import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('AGENTS.md and CLAUDE.md stay identical', () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
  assert.equal(read('./AGENTS.md'), read('./CLAUDE.md'), 'AGENTS.md and CLAUDE.md must stay identical');
});
