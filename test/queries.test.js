import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNATIONS_QUERY, sitesQuery, itemsQuery } from '../tools/queries.mjs';

test('truy vấn có các phần cần thiết', () => {
  assert.ok(DESIGNATIONS_QUERY.includes('wd:Q881'));
  const q = sitesQuery(['Q100', 'Q101']);
  assert.ok(q.includes('VALUES ?d { wd:Q100 wd:Q101 }'));
  assert.ok(q.includes('GROUP BY ?item ?d'));
  for (const k of ['nameVi', 'coord', 'year', 'provs', 'admins', 'img', 'article', 'hasRef', 'descVi']) assert.ok(q.includes(`AS ?${k})`), k);
  assert.ok(q.includes('DeprecatedRank'));
});

test('truy vấn chi tiết theo danh sách mục', () => {
  const q = itemsQuery(['Q7', 'Q8']);
  assert.ok(q.includes('VALUES ?item { wd:Q7 wd:Q8 }'));
  assert.ok(q.includes('GROUP BY ?item'));
  assert.ok(sitesQuery(['Q1']).includes('wdt:P17 wd:Q881'));
});
