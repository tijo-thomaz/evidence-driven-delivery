import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageChecks, readPage } from '../skills/seo/scripts/name-search.mjs';

const data = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', name: 'Ann Lee', url: 'https://annlee.dev/', alternateName: ['annlee', 'annlee.dev'] },
  { '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: 'Ann Lee', alternateName: 'annlee', sameAs: ['https://github.com/annlee'] } },
] };
const html = `<html><head><title>Ann Lee, engineer</title><meta name="description" content="Ann Lee&#x27;s work">
<link rel="canonical" href="https://annlee.dev"/><script type="application/ld+json">${JSON.stringify(data)}</script></head>
<body><h1>Ann Lee</h1><script>var hidden = 'Other'</script></body></html>`;
const options = { name: 'Ann Lee', handle: 'annlee', site: 'https://annlee.dev/' };
const failed = (page) => pageChecks(readPage(page), options).filter(([, ok]) => !ok).map(([check]) => check);

test('a complete page passes every page check', () => assert.deepEqual(failed(html), []));

test('noindex, a wrong canonical and a second h1 fail', () => {
  const bad = html.replace('<link rel="canonical" href="https://annlee.dev"/>', '<meta name="robots" content="noindex"><link rel="canonical" href="https://other.dev"/>').replace('</h1>', '</h1><h1>x</h1>');
  assert.deepEqual(failed(bad), ['the page allows indexing', 'there is exactly one h1', 'the canonical is the public address']);
});

test('a name found only in a script is not visible text', () => {
  assert.ok(failed(html.replace('<h1>Ann Lee</h1>', "<h1>Hi</h1><script>'Ann Lee'</script>")).includes('the name is in the visible text'));
});

test('missing or broken structured data fails', () => {
  const broken = failed(html.replace('{"@context"', '{"@context'));
  assert.equal(broken.length, 4);
});
