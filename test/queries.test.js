import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNATIONS_QUERY, sitesQuery } from '../tools/queries.mjs';

test('truy vấn có các phần cần thiết', () => {
  assert.ok(DESIGNATIONS_QUERY.includes('wd:Q881'));
  const q = sitesQuery(['Q100', 'Q101']);
  assert.ok(q.includes('VALUES ?d { wd:Q100 wd:Q101 }'));
  assert.ok(q.includes('GROUP BY ?item ?d'));
  for (const k of ['nameVi', 'coord', 'year', 'provs', 'admins', 'img', 'article', 'hasRef', 'descVi']) assert.ok(q.includes(`AS ?${k})`), k);
  assert.ok(q.includes('DeprecatedRank'));
});
