const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadTs } = require('./load-ts.cjs');
const rules = loadTs(path.join(__dirname, '../lib/menuRules.ts'));
const id = n => n.toString(16).padStart(24, '0');
test('quantity limits, empty line removal and 30 distinct items', () => {
  let cart = {};
  for (let n=0;n<40;n++) cart = rules.changeCart(cart,id(1),1);
  assert.equal(cart[id(1)],20);
  for(let n=2;n<=30;n++) cart=rules.changeCart(cart,id(n),1);
  assert.equal(Object.keys(cart).length,30);
  assert.equal(rules.changeCart(cart,id(31),1),cart);
  cart=rules.changeCart(cart,id(1),-20);
  assert.equal(cart[id(1)],undefined);
  assert.equal(rules.changeCart(cart,id(31),1)[id(31)],1);
});
test('pending order roundtrip retains exact key and items', () => {
  const draft={key:rules.newRequestKey(),items:[{productId:id(1),quantity:2}]};
  assert.deepEqual(JSON.parse(JSON.stringify(rules.parsePending(JSON.stringify(draft)))),draft);
});
test('reject malformed or duplicate pending orders', () => {
  const key=rules.newRequestKey();
  for(const raw of ['{',null,JSON.stringify({key:'bad',items:[{productId:id(1),quantity:2}]}),JSON.stringify({key,items:[{productId:id(1),quantity:21}]}),JSON.stringify({key,items:[{productId:id(1),quantity:1},{productId:id(1),quantity:2}]})]) assert.equal(rules.parsePending(raw),null);
});
test('UUIDs are valid v4 and unique in sample', () => {
  const keys=Array.from({length:200},()=>rules.newRequestKey());
  assert.equal(new Set(keys).size,keys.length);
  keys.forEach(key=>assert.match(key,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/));
});
test('theme contrast handles white, black and invalid color', () => {
  assert.equal(rules.safeBrandColor('#ffffff').color,'#000000');
  assert.equal(rules.safeBrandColor('#000000').color,'#ffffff');
  assert.equal(rules.safeBrandColor('bad').backgroundColor,'#79543c');
});
