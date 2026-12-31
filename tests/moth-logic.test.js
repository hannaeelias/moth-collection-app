const test = require('node:test');
const assert = require('node:assert/strict');
const MothLogic = require('../pages/moth-logic.js');

test('rejects empty or whitespace-only names and colours', () => {
  const errors = MothLogic.validateMoth({
    name: ' \t ',
    colour: '\n',
    wingspan: 2
  });

  assert.deepEqual(errors, ['name empty', 'colour empty']);
});

test('rejects an empty name', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: '',
    colour: 'green',
    wingspan: 2
  }), ['name empty']);
});

test('rejects an empty colour', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: '',
    wingspan: 2
  }), ['colour empty']);
});

test('rejects invalid or non-positive wingspans', () => {
  for (const wingspan of ['', 'not a number', 0, -1, Infinity, true]) {
    const errors = MothLogic.validateMoth({
      name: 'Moth',
      colour: 'brown',
      wingspan
    });

    assert.ok(errors.includes('wingspan must be a positive number'));
  }
});

test('rejects an undefined wingspan', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: 'green',
    wingspan: undefined
  }), ['wingspan must be a positive number']);
});

test('rejects a NaN wingspan', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: 'green',
    wingspan: NaN
  }), ['wingspan must be a positive number']);
});

test('accepts a moth with a positive numeric wingspan', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: 'green',
    wingspan: '12.5'
  }), []);
});

test('uses the default image when the image is missing', () => {
  for (const image of ['', ' \t ', null, undefined]) {
    assert.equal(MothLogic.imageOrDefault(image), 'base-moth.png');
  }
});

test('keeps an existing image', () => {
  const image = 'data:image/png;base64,abc';
  assert.equal(MothLogic.imageOrDefault(image), image);
});

test('keeps an existing image filename', () => {
  assert.equal(MothLogic.imageOrDefault('lunar-moth.jpg'), 'lunar-moth.jpg');
});
