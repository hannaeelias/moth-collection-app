const { before, test } = require('node:test');
const assert = require('node:assert/strict');
let MothLogic;
let setupMothForm;
let setupFunFact;
let renderMoths;
let setupCollectionPagination;

before(async () => {
  const [logicModule, formModule, collectionModule] = await Promise.all([
    import('../pages/JS/moth-logic.js'),
    import('../pages/JS/moth-form.js'),
    import('../pages/JS/moth-collection.js')
  ]);
  MothLogic = logicModule.default;
  setupMothForm = formModule.setupMothForm;
  setupFunFact = collectionModule.setupFunFact;
  renderMoths = collectionModule.renderMoths;
  setupCollectionPagination = collectionModule.setupCollectionPagination;
});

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

function setBrowserGlobals(values) {
  const previous = new Map();
  for (const [name, value] of Object.entries(values)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value
    });
  }

  return () => {
    for (const [name, descriptor] of previous) {
      if (descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
      } else {
        delete globalThis[name];
      }
    }
  };
}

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
  const savedMoths = editing
    ? [{
        id: 'moth-to-edit',
        image: 'old-image.png',
        name: 'Luna moth',
        colour: 'green',
        wingspan: 12,
        notes: '',
        favourite: false,
        dateAdded: '2026-01-01T00:00:00.000Z'
      }]
    : [];

  if (editing) {
    nodes['form-title'] = { textContent: '' };
    nodes['home-page-button'] = { textContent: '', href: '', addEventListener() {} };
    nodes['unsaved-changes-dialog'] = { showModal() {}, close() {} };
    nodes['stay-editing'] = { addEventListener() {} };
    nodes['discard-changes'] = { addEventListener() {} };
    nodes['save-changes'] = { addEventListener() {} };
  }

  const restore = setBrowserGlobals({
    document: {
      title: '',
      getElementById: (id) => nodes[id] || null,
      querySelector: () => imageLabel
    },
    localStorage: {
      getItem: () => JSON.stringify(savedMoths)
    },
    window: {
      location: { search: editing ? '?id=moth-to-edit' : '', href: '' },
      addEventListener() {}
    },
    FileReader: class TestFileReader {
      addEventListener(type, handler) {
        this[type] = handler;
      }

      readAsDataURL(file) {
        this.result = file.dataUrl;
        this.load();
      }
    }
  });
  setupMothForm();

  return { imageInput, imageLabel, imagePreview, changeHandler, restore };
}

function createFormField(value) {
  return {
    value,
    checked: false,
    addEventListener() {},
    setAttribute() {}
  };
}

function createFunFactLoader(fetchImplementation, protocol) {
  const nodes = {
    'fun-fact-text': { textContent: 'Loading a moth fact...', hidden: false },
    'fun-fact-error': { textContent: '', hidden: true }
  };
  const storage = new Map();
  const restore = setBrowserGlobals({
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

  return {
    load: setupFunFact,
    nodes,
    storage,
    restore
  };
}

function createCollectionPage(moths) {
  function createElement() {
    return {
      children: [],
      handlers: {},
      append(...children) {
        this.children.push(...children);
      },
      addEventListener(type, handler) {
        this.handlers[type] = handler;
      },
      click() {
        if (!this.disabled && this.handlers.click) {
          this.handlers.click();
        }
      },
      replaceChildren(...children) {
        this.children = children;
      },
      setAttribute() {}
    };
  }

  const mothList = createElement();
  const previousButton = createElement();
  const nextButton = createElement();
  const pageCount = { textContent: '' };
  const nodes = {
    'moth-list': mothList,
    'empty-state': { hidden: false },
    'no-results': { hidden: true },
    'list-error': { textContent: '' },
    'moth-search': { value: '' },
    'moth-sort': { value: 'name-asc' },
    'collection-count': { textContent: '' },
    'previous-page': previousButton,
    'page-count': pageCount,
    'next-page': nextButton
  };
  const restore = setBrowserGlobals({
    document: {
      getElementById: (id) => nodes[id] || null,
      createElement
    },
    localStorage: {
      getItem: () => JSON.stringify(moths)
    }
  });

  setupCollectionPagination();
  renderMoths();

  return { mothList, previousButton, nextButton, pageCount, restore };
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

  try {
    await loader.load();

    assert.equal(requestedPath, 'facts-moth.txt');
    assert.equal(loader.nodes['fun-fact-text'].textContent, 'First moth fact.');
    assert.equal(loader.nodes['fun-fact-error'].hidden, true);
  } finally {
    loader.restore();
  }
});

test('shows at most six moths per page and navigates between pages', () => {
  const moths = Array.from({ length: 8 }, (_, index) => ({
    id: `moth-${index + 1}`,
    image: 'moth.png',
    name: `Moth ${index + 1}`,
    colour: 'brown',
    wingspan: index + 1,
    notes: '',
    favourite: false,
    dateAdded: '2027-01-01T00:00:00.000Z'
  }));
  const collection = createCollectionPage(moths);

  try {
    assert.equal(collection.mothList.children.length, 6);
    assert.equal(collection.pageCount.textContent, 'Page 1 of 2');
    assert.equal(collection.previousButton.disabled, true);
    assert.equal(collection.nextButton.disabled, false);

    collection.nextButton.click();

    assert.equal(collection.mothList.children.length, 2);
    assert.equal(collection.pageCount.textContent, 'Page 2 of 2');
    assert.equal(collection.previousButton.disabled, false);
    assert.equal(collection.nextButton.disabled, true);

    collection.previousButton.click();

    assert.equal(collection.mothList.children.length, 6);
    assert.equal(collection.pageCount.textContent, 'Page 1 of 2');
  } finally {
    collection.restore();
  }
});

test('explains that facts require a local server when file fetch fails', async () => {
  const loader = createFunFactLoader(async () => {
    throw new Error('Failed to fetch');
  }, 'file:');

  try {
    await loader.load();

    assert.equal(
      loader.nodes['fun-fact-error'].textContent,
      'Start the app following the instructions in the README to load moth facts.'
    );
    assert.equal(loader.nodes['fun-fact-error'].hidden, false);
  } finally {
    loader.restore();
  }
});

for (const editing of [false, true]) {
  test(`previews a newly selected image in ${editing ? 'edit' : 'create'} mode`, async () => {
    const { imageInput, imageLabel, imagePreview, changeHandler, restore } = createImagePreviewForm(editing);
    const imageFile = {
      name: 'new-moth.png',
      type: 'image/png',
      dataUrl: 'data:image/png;base64,new-moth'
    };

    try {
      imageInput.files = [imageFile];
      await changeHandler();

      assert.equal(imagePreview.src, imageFile.dataUrl);
      assert.equal(imagePreview.alt, `Selected moth image: ${imageFile.name}`);
      assert.equal(imagePreview.hidden, false);
      assert.equal(imageLabel.hidden, true);
    } finally {
      restore();
    }
  });
}
