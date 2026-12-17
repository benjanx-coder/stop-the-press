import assert from 'node:assert/strict';
export function readCard(content,expected) {
  const rows = content.split(/\r?\n/).filter(line=>line.startsWith('DATA '));
  assert.equal(rows.length,1,'missing or ambiguous data');
  const data = JSON.parse(rows[0].slice(5));
  assert.equal(data.id,expected,'wrong card');
  return data;
}

export function checkHit(bundle,hit,query) {
  const receipt=bundle.receipt;
  assert.equal(receipt.query,query,'wrong query');
  assert.equal(receipt.imageId,hit.imageId,'wrong mount');
  assert.equal(receipt.stateRoot,hit.stateRoot,'wrong root');
  assert.equal(receipt.queryResult.hits.length,1,'ambiguous receipt');
  assert.equal(receipt.queryResult.hits[0].objectId,hit.objectId,'wrong source');
  assert.equal(receipt.authorization.decision,'allow');
}
