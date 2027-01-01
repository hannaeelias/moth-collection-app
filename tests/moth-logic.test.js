const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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

function createImagePreviewForm(editing) {
  let changeHandler;
  const imageLabel = { textContent: 'Upload image file', hidden: false };
  const imagePreview = { src: '', alt: '', hidden: true };
  const imageInput = {
    files: [],
    addEventListener(type, handler) {
      if (type === 'change') {
        changeHandler = handler;
      }
    }
  };
  const formElements = {
    image: imageInput,
    name: createFormField(''),
    colour: createFormField(''),
    wingspan: createFormField(''),
    notes: createFormField(''),
    favourite: createFormField('')
  };
  const form = {
    elements: formElements,
    addEventListener() {},
    querySelector: () => ({ disabled: false, textContent: '' })
  };
  const nodes = {
    'moth-form': form,
    'form-error': { textContent: '' },
    'moth-image-preview': imagePreview,
    'name-error': { textContent: '', hidden: true },
    'colour-error': { textContent: '', hidden: true },
    'wingspan-error': { textContent: '', hidden: true }
  };

  if (editing) {
    const savedMoth = {
      id: 'moth-to-edit',
      image: 'old-image.png',
      name: 'Luna moth',
      colour: 'green',
      wingspan: 12,
      notes: '',
      favourite: false,
      dateAdded: '2026-01-01T00:00:00.000Z'
    };
    nodes['form-title'] = { textContent: '' };
    nodes['home-page-button'] = { textContent: '', href: '', addEventListener() {} };
    nodes['unsaved-changes-dialog'] = { showModal() {}, close() {} };
    nodes['stay-editing'] = { addEventListener() {} };
    nodes['discard-changes'] = { addEventListener() {} };
    nodes['save-changes'] = { addEventListener() {} };
    imageInput.addEventListener = (type, handler) => {
      if (type === 'change') {
        changeHandler = handler;
      }
    };

    const context = createScriptContext(nodes, imageLabel, `?id=${savedMoth.id}`, [savedMoth]);
    vm.runInContext(readScript(), context);
    return { imageInput, imageLabel, imagePreview, changeHandler };
  }

  const context = createScriptContext(nodes, imageLabel, '', []);
  vm.runInContext(readScript(), context);
  return { imageInput, imageLabel, imagePreview, changeHandler };
}

function createFormField(value) {
  return {
    value,
    checked: false,
    addEventListener() {},
    setAttribute() {}
  };
}

function createScriptContext(nodes, imageLabel, search, moths) {
  class TestFileReader {
    addEventListener(type, handler) {
      this[type] = handler;
    }

    readAsDataURL(file) {
      this.result = file.dataUrl;
      this.load();
    }
  }

  return vm.createContext({
    document: {
      title: '',
      getElementById: (id) => nodes[id] || null,
      querySelector: () => imageLabel
    },
    localStorage: {
      getItem: () => JSON.stringify(moths)
    },
    window: {
      location: { search, href: '' },
      MothLogic: {
        imageOrDefault: (image) => image || 'base-moth.png',
        validateMoth: () => []
      },
      addEventListener() {}
    },
    FileReader: TestFileReader,
    URLSearchParams,
    Date,
    Math,
    Number,
    JSON,
    Promise,
    Error
  });
}

function readScript() {
  return fs.readFileSync(path.join(__dirname, '../pages/script.js'), 'utf8');
}

function createFunFactLoader(fetchImplementation, protocol) {
  const nodes = {
    'fun-fact-text': { textContent: 'Loading a moth fact...', hidden: false },
    'fun-fact-error': { textContent: '', hidden: true }
  };
  const storage = new Map();
  const source = readScript();
  const functionStart = source.indexOf('async function setupFunFact() {');
  const functionEnd = source.indexOf('\nfunction initializeExampleMoth()', functionStart);
  assert.notEqual(functionStart, -1);
  assert.notEqual(functionEnd, -1);

  const context = vm.createContext({
    document: {
      getElementById: (id) => nodes[id] || null
    },
    fetch: fetchImplementation,
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, value)
    },
    window: { location: { protocol } }
  });
  vm.runInContext(
    `const FACT_INDEX_KEY = 'moth-fact-index';\n${source.slice(functionStart, functionEnd)}`,
    context
  );

  return {
    load: () => vm.runInContext('setupFunFact()', context),
    nodes,
    storage
  };
}

test('loads and displays a moth fact from the facts file', async () => {
  let requestedPath;
  const loader = createFunFactLoader(async (path) => {
    requestedPath = path;
    return {
      ok: true,
      text: async () => '1. First moth fact.\n\n2. Second moth fact.'
    };
  }, 'http:');

  await loader.load();

  assert.equal(requestedPath, 'facts-moth.txt');
  assert.equal(loader.nodes['fun-fact-text'].textContent, 'First moth fact.');
  assert.equal(loader.nodes['fun-fact-error'].hidden, true);
});

test('explains that facts require a local server when file fetch fails', async () => {
  const loader = createFunFactLoader(async () => {
    throw new Error('Failed to fetch');
  }, 'file:');

  await loader.load();

  assert.equal(
    loader.nodes['fun-fact-error'].textContent,
    'Moth facts need a local web server. Open this page using an http://localhost address instead of file://.'
  );
  assert.equal(loader.nodes['fun-fact-error'].hidden, false);
});

for (const editing of [false, true]) {
  test(`previews a newly selected image in ${editing ? 'edit' : 'create'} mode`, async () => {
    const { imageInput, imageLabel, imagePreview, changeHandler } = createImagePreviewForm(editing);
    const imageFile = {
      name: 'new-moth.png',
      type: 'image/png',
      dataUrl: 'data:image/png;base64,new-moth'
    };

    imageInput.files = [imageFile];
    await changeHandler();

    assert.equal(imagePreview.src, imageFile.dataUrl);
    assert.equal(imagePreview.alt, `Selected moth image: ${imageFile.name}`);
    assert.equal(imagePreview.hidden, false);
    assert.equal(imageLabel.hidden, true);
  });
}
