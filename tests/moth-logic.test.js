const { before, test } = require('node:test');
const assert = require('node:assert/strict');
let MothLogic;
let setupMothForm;
let setupFunFact;
let renderMoths;
let setupCollectionPagination;
let setupMothCollectionControls;
let initializeExampleMoth;
let renderMothDetails;
let setupMothActions;
let setupMothNavigation;
let readMoths;

before(async () => {
  const [logicModule, formModule, collectionModule, detailsModule, dataModule] = await Promise.all([
    import('../pages/JS/moth-logic.js'),
    import('../pages/JS/moth-form.js'),
    import('../pages/JS/moth-collection.js'),
    import('../pages/JS/moth-details.js'),
    import('../pages/JS/moth-data.js')
  ]);
  MothLogic = logicModule.default;
  setupMothForm = formModule.setupMothForm;
  setupFunFact = collectionModule.setupFunFact;
  renderMoths = collectionModule.renderMoths;
  setupCollectionPagination = collectionModule.setupCollectionPagination;
  setupMothCollectionControls = collectionModule.setupMothCollectionControls;
  initializeExampleMoth = collectionModule.initializeExampleMoth;
  renderMothDetails = detailsModule.renderMothDetails;
  setupMothActions = detailsModule.setupMothActions;
  setupMothNavigation = detailsModule.setupMothNavigation;
  readMoths = dataModule.readMoths;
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

test('rejects invalid or below-minimum wingspans', () => {
  for (const wingspan of ['', 'not a number', 0, -1, 0.009, Infinity, true]) {
    const errors = MothLogic.validateMoth({
      name: 'Moth',
      colour: 'brown',
      wingspan
    });

    assert.ok(errors.includes('wingspan must be at least 0.01 mm'));
  }
});

test('rejects an undefined wingspan', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: 'green',
    wingspan: undefined
  }), ['wingspan must be at least 0.01 mm']);
});

test('rejects a NaN wingspan', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: 'green',
    wingspan: NaN
  }), ['wingspan must be at least 0.01 mm']);
});

test('accepts a moth with a numeric wingspan at or above the minimum', () => {
  assert.deepEqual(MothLogic.validateMoth({
    name: 'Luna moth',
    colour: 'green',
    wingspan: '12.5'
  }), []);
});

test('shows a minimum-specific error and does not save a below-minimum wingspan', async () => {
  const harness = createMothFormHarness();
  harness.formElements.name.value = 'Luna moth';
  harness.formElements.colour.value = 'green';
  harness.formElements.wingspan.value = '0.009';

  try {
    await harness.formHandlers.submit({ preventDefault() {} });

    assert.equal(harness.nodes['wingspan-error'].textContent, 'Must be at least 0.01 mm.');
    assert.equal(harness.storage.has('moths'), false);
  } finally {
    harness.restore();
  }
});

test('accepts positive numeric wingspans at the input minimum and above', () => {
  for (const wingspan of [0.01, 12.5]) {
    assert.deepEqual(MothLogic.validateMoth({
      name: 'Luna moth',
      colour: 'green',
      wingspan
    }), []);
  }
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
    dateAdded: createFormField(''),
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

function localDateValue(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function createStoredMoth(id, overrides = {}) {
  return {
    id,
    image: 'stored-moth.png',
    name: 'Luna moth',
    colour: 'green',
    wingspan: 12,
    notes: '',
    favourite: false,
    dateAdded: '2026-01-01T00:00:00.000Z',
    ...overrides
  };
}

function createMothFormHarness({ moths = null, editingId = null } = {}) {
  const formHandlers = {};
  const storage = new Map();
  if (moths !== null) {
    storage.set('moths', JSON.stringify(moths));
  }

  const imageLabel = { textContent: 'Upload image file', hidden: false };
  const imageInput = {
    files: [],
    addEventListener() {}
  };
  const formElements = {
    image: imageInput,
    name: createFormField(''),
    colour: createFormField(''),
    wingspan: createFormField(''),
    dateAdded: createFormField(''),
    notes: createFormField(''),
    favourite: createFormField('')
  };
  const submitButton = { disabled: false, textContent: 'Create' };
  const form = {
    elements: formElements,
    addEventListener(type, handler) {
      formHandlers[type] = handler;
    },
    querySelector: () => submitButton
  };
  const nodes = {
    'moth-form': form,
    'form-error': { textContent: '' },
    'name-error': { textContent: '', hidden: true },
    'colour-error': { textContent: '', hidden: true },
    'wingspan-error': { textContent: '', hidden: true },
    'moth-image-preview': { src: '', alt: '', hidden: true },
    'home-page-button': { textContent: '', href: '', addEventListener() {} },
    'unsaved-changes-dialog': { showModal() {}, close() {} },
    'stay-editing': { addEventListener() {} },
    'discard-changes': { addEventListener() {} },
    'save-changes': { addEventListener() {} },
    'form-title': { textContent: '' }
  };
  const restore = setBrowserGlobals({
    document: {
      title: '',
      getElementById: (id) => nodes[id] || null,
      querySelector: () => imageLabel
    },
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, value)
    },
    window: {
      crypto: { randomUUID: () => 'new-moth-id' },
      location: { search: editingId === null ? '' : `?id=${editingId}`, href: '' },
      addEventListener() {}
    },
    FileReader: class TestFileReader {}
  });
  setupMothForm();

  return {
    form,
    formElements,
    formHandlers,
    imageInput,
    nodes,
    submitButton,
    storage,
    window: globalThis.window,
    restore
  };
}

test('invalid form submission shows field errors and leaves stored moths unchanged', async () => {
  const existingMoths = [createStoredMoth('existing-moth')];
  const harness = createMothFormHarness({ moths: existingMoths });
  const originalStorage = harness.storage.get('moths');
  let preventedDefault = false;

  try {
    await harness.formHandlers.submit({
      preventDefault() {
        preventedDefault = true;
      }
    });

    assert.equal(preventedDefault, true);
    assert.equal(harness.nodes['name-error'].textContent, 'Required');
    assert.equal(harness.nodes['colour-error'].textContent, 'Required');
    assert.equal(harness.nodes['wingspan-error'].textContent, 'Required');
    assert.equal(harness.storage.get('moths'), originalStorage);
    assert.equal(harness.submitButton.disabled, false);
    assert.equal(harness.window.location.href, '');
  } finally {
    harness.restore();
  }
});

test('new moth date defaults to the current local date', () => {
  const harness = createMothFormHarness();

  try {
    assert.equal(harness.formElements.dateAdded.value, localDateValue());
  } finally {
    harness.restore();
  }
});

test('creating a moth preserves saved records and records its own unique ID and date', async () => {
  const existingMoths = [createStoredMoth('new-moth-id')];
  const harness = createMothFormHarness({ moths: existingMoths });
  harness.formElements.name.value = 'Luna moth';
  harness.formElements.colour.value = 'green';
  harness.formElements.wingspan.value = '0.01';
  harness.formElements.dateAdded.value = '2026-07-14';
  harness.formElements.favourite.checked = true;

  try {
    await harness.formHandlers.submit({ preventDefault() {} });

    const savedMoths = JSON.parse(harness.storage.get('moths'));
    const createdMoth = savedMoths[1];

    assert.equal(savedMoths.length, 2);
    assert.deepEqual(savedMoths[0], existingMoths[0]);
    assert.deepEqual(readMoths(), savedMoths);
    assert.notEqual(createdMoth.id, existingMoths[0].id);
    assert.equal(createdMoth.name, 'Luna moth');
    assert.equal(createdMoth.colour, 'green');
    assert.equal(createdMoth.wingspan, 0.01);
    assert.equal(createdMoth.dateAdded, new Date('2026-07-14T00:00:00').toISOString());
    assert.equal(createdMoth.image, 'base-moth.png');
    assert.equal(createdMoth.notes, '');
    assert.equal(createdMoth.favourite, true);
    assert.equal(harness.window.location.href, 'index.html');
  } finally {
    harness.restore();
  }
});

test('editing a moth preserves its ID and other records while updating its date', async () => {
  const mothToEdit = createStoredMoth('moth-to-edit');
  const otherMoth = createStoredMoth('other-moth', { name: 'Other moth' });
  const harness = createMothFormHarness({
    moths: [mothToEdit, otherMoth],
    editingId: mothToEdit.id
  });
  const originalDateFieldValue = harness.formElements.dateAdded.value;
  harness.formElements.name.value = 'Updated luna moth';
  harness.formElements.colour.value = 'blue';
  harness.formElements.wingspan.value = '22';
  harness.formElements.dateAdded.value = '2025-11-17';
  harness.formElements.notes.value = 'Found at dusk';
  harness.formElements.favourite.checked = true;

  try {
    assert.equal(originalDateFieldValue, localDateValue(new Date(mothToEdit.dateAdded)));
    await harness.formHandlers.submit({ preventDefault() {} });

    const savedMoths = JSON.parse(harness.storage.get('moths'));
    assert.equal(savedMoths.length, 2);
    assert.deepEqual(savedMoths[1], otherMoth);
    assert.equal(savedMoths[0].id, mothToEdit.id);
    assert.equal(savedMoths[0].dateAdded, new Date('2025-11-17T00:00:00').toISOString());
    assert.equal(savedMoths[0].image, mothToEdit.image);
    assert.equal(savedMoths[0].name, 'Updated luna moth');
    assert.equal(savedMoths[0].colour, 'blue');
    assert.equal(savedMoths[0].wingspan, 22);
    assert.equal(savedMoths[0].notes, 'Found at dusk');
    assert.equal(savedMoths[0].favourite, true);
    assert.equal(harness.window.location.href, 'moth-details.html?id=moth-to-edit');
  } finally {
    harness.restore();
  }
});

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

function createCollectionPage(moths, { controls = false } = {}) {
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
  const searchInput = { value: '', handlers: {}, addEventListener(type, handler) { this.handlers[type] = handler; } };
  const sortControl = {
    value: 'name-asc',
    handlers: {},
    options: ['name-asc', 'name-desc', 'date-newest', 'date-oldest', 'wingspan-smallest', 'wingspan-biggest', 'favourites-first']
      .map((value) => ({ value, textContent: value, dataset: {} })),
    addEventListener(type, handler) { this.handlers[type] = handler; }
  };
  const nodes = {
    'moth-list': mothList,
    'empty-state': { hidden: false },
    'no-results': { hidden: true },
    'list-error': { textContent: '' },
    'moth-search': searchInput,
    'moth-sort': sortControl,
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
    window: { innerWidth: 1000, addEventListener() {} },
    localStorage: {
      getItem: () => JSON.stringify(moths)
    }
  });

  setupCollectionPagination();
  if (controls) {
    setupMothCollectionControls();
  }
  renderMoths();

  return { mothList, previousButton, nextButton, pageCount, nodes, restore };
}

function renderedMothNames(collection) {
  return collection.mothList.children.map((item) =>
    item.children[0].children[1].children[0].textContent.replace('Name: ', '')
  );
}

function createDetailsPage(moths, currentId) {
  const makeButton = () => {
    const handlers = {};
    return {
      addEventListener(type, handler) {
        handlers[type] = handler;
      },
      click() {
        if (handlers.click) {
          handlers.click();
        }
      }
    };
  };
  const nodes = {
    'moth-details': { hidden: true },
    'details-error': { textContent: '', hidden: true },
    'details-name': { textContent: '' },
    'details-colour': { textContent: '' },
    'details-wingspan': { textContent: '' },
    'details-notes': { textContent: '' },
    'details-favourite': { textContent: '' },
    'details-date-added': { textContent: '', dateTime: '' },
    'details-image': { src: '', alt: '', hidden: true },
    'edit-moth': makeButton(),
    'delete-moth': makeButton(),
    'cancel-delete': makeButton(),
    'confirm-delete': makeButton(),
    'delete-confirmation-dialog': {
      showCount: 0,
      closeCount: 0,
      showModal() { this.showCount += 1; },
      close() { this.closeCount += 1; }
    },
    'moth-navigation': { hidden: true },
    'previous-moth': makeButton(),
    'next-moth': makeButton()
  };
  const storage = new Map([['moths', JSON.stringify(moths)]]);
  const restore = setBrowserGlobals({
    document: { getElementById: (id) => nodes[id] || null },
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, value)
    },
    window: {
      location: { search: `?id=${encodeURIComponent(currentId)}`, href: '' }
    }
  });

  return { nodes, storage, window: globalThis.window, restore };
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

    await loader.load();
    assert.equal(loader.nodes['fun-fact-text'].textContent, 'Second moth fact.');
    assert.equal(loader.storage.get('moth-fact-index'), '1');

    await loader.load();
    assert.equal(loader.nodes['fun-fact-text'].textContent, 'First moth fact.');
    assert.equal(loader.storage.get('moth-fact-index'), '0');
  } finally {
    loader.restore();
  }
});

test('example moth is seeded only for a new collection and existing data is preserved', () => {
  const storage = new Map();
  const restore = setBrowserGlobals({
    document: { getElementById: (id) => id === 'moth-list' ? {} : null },
    localStorage: {
      getItem: (key) => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, value)
    },
    window: { crypto: { randomUUID: () => 'example-id' } }
  });

  try {
    initializeExampleMoth();
    const seededValue = storage.get('moths');
    const [exampleMoth] = JSON.parse(seededValue);
    assert.equal(exampleMoth.id, 'example-id');
    assert.equal(exampleMoth.name, 'lunar moth');
    assert.equal(exampleMoth.image, 'lunar-moth.jpg');
    assert.ok(Number.isFinite(Date.parse(exampleMoth.dateAdded)));

    initializeExampleMoth();
    assert.equal(storage.get('moths'), seededValue);

    const preexistingValue = JSON.stringify([createStoredMoth('saved-moth')]);
    storage.set('moths', preexistingValue);
    initializeExampleMoth();
    assert.equal(storage.get('moths'), preexistingValue);
  } finally {
    restore();
  }
});

test('moth details show saved information and actions edit or delete the selected moth', () => {
  const moth = createStoredMoth('detail-moth', {
    name: 'Atlas moth',
    colour: 'orange',
    wingspan: 25,
    notes: 'Found near a porch.',
    favourite: true
  });
  const otherMoth = createStoredMoth('other-detail-moth', { name: 'Other moth' });
  const page = createDetailsPage([moth, otherMoth], moth.id);

  try {
    renderMothDetails();
    assert.equal(page.nodes['moth-details'].hidden, false);
    assert.equal(page.nodes['details-name'].textContent, 'Atlas moth');
    assert.equal(page.nodes['details-colour'].textContent, 'orange');
    assert.equal(page.nodes['details-wingspan'].textContent, '25');
    assert.equal(page.nodes['details-notes'].textContent, 'Found near a porch.');
    assert.equal(page.nodes['details-favourite'].textContent, '♥');
    assert.equal(page.nodes['details-date-added'].dateTime, moth.dateAdded);
    assert.equal(page.nodes['details-image'].src, moth.image);
    assert.equal(page.nodes['details-image'].hidden, false);

    setupMothActions();
    page.nodes['edit-moth'].click();
    assert.equal(page.window.location.href, 'add-moth.html?id=detail-moth');

    page.window.location.href = '';
    page.nodes['delete-moth'].click();
    assert.equal(page.nodes['delete-confirmation-dialog'].showCount, 1);
    page.nodes['cancel-delete'].click();
    assert.equal(page.nodes['delete-confirmation-dialog'].closeCount, 1);

    page.nodes['delete-moth'].click();
    page.nodes['confirm-delete'].click();
    assert.deepEqual(JSON.parse(page.storage.get('moths')), [otherMoth]);
    assert.equal(page.window.location.href, 'index.html');

    renderMothDetails();
    assert.equal(page.nodes['details-error'].textContent, 'Moth not found. It may have been removed from the collection.');
    assert.equal(page.nodes['details-error'].hidden, false);
  } finally {
    page.restore();
  }
});

test('moth detail navigation wraps around the collection and stays hidden for one moth', () => {
  const moths = [
    createStoredMoth('first'),
    createStoredMoth('second'),
    createStoredMoth('third')
  ];
  const page = createDetailsPage(moths, 'first');

  try {
    setupMothNavigation();
    assert.equal(page.nodes['moth-navigation'].hidden, false);

    page.nodes['previous-moth'].click();
    assert.equal(page.window.location.href, 'moth-details.html?id=third');

    page.window.location.href = '';
    page.nodes['next-moth'].click();
    assert.equal(page.window.location.href, 'moth-details.html?id=second');
  } finally {
    page.restore();
  }

  const singleMothPage = createDetailsPage([moths[0]], 'first');
  try {
    setupMothNavigation();
    assert.equal(singleMothPage.nodes['moth-navigation'].hidden, true);
  } finally {
    singleMothPage.restore();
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

test('pagination handles empty, single-item, page-size, and over-page-size collections', () => {
  for (const [count, expectedPages, expectedItems] of [
    [0, 'Page 1 of 1', 0],
    [1, 'Page 1 of 1', 1],
    [6, 'Page 1 of 1', 6],
    [7, 'Page 1 of 2', 6]
  ]) {
    const moths = Array.from({ length: count }, (_, index) =>
      createStoredMoth(`moth-${index}`, { name: `Moth ${index}` })
    );
    const collection = createCollectionPage(moths);

    try {
      assert.equal(collection.mothList.children.length, expectedItems);
      assert.equal(collection.pageCount.textContent, expectedPages);
      assert.equal(collection.previousButton.disabled, true);
      assert.equal(collection.nextButton.disabled, count <= 6);
    } finally {
      collection.restore();
    }
  }
});

test('collection search and sort controls filter and order moths correctly', () => {
  const moths = [
    createStoredMoth('zeta', { name: 'Zeta', wingspan: 20, dateAdded: '2025-01-01', favourite: false }),
    createStoredMoth('alpha', { name: 'Alpha', wingspan: 5, dateAdded: '2025-03-01', favourite: true }),
    createStoredMoth('midge', { name: 'Midge', wingspan: 10, dateAdded: '2025-02-01', favourite: false })
  ];
  const collection = createCollectionPage(moths, { controls: true });

  try {
    const expectedBySort = [
      ['name-asc', ['Alpha', 'Midge', 'Zeta']],
      ['name-desc', ['Zeta', 'Midge', 'Alpha']],
      ['date-newest', ['Alpha', 'Midge', 'Zeta']],
      ['date-oldest', ['Zeta', 'Midge', 'Alpha']],
      ['wingspan-smallest', ['Alpha', 'Midge', 'Zeta']],
      ['wingspan-biggest', ['Zeta', 'Midge', 'Alpha']],
      ['favourites-first', ['Alpha', 'Zeta', 'Midge']]
    ];

    for (const [sortOrder, expectedNames] of expectedBySort) {
      collection.nodes['moth-sort'].value = sortOrder;
      collection.nodes['moth-sort'].handlers.change();
      assert.deepEqual(renderedMothNames(collection), expectedNames);
    }

    collection.nodes['moth-search'].value = 'mIdGe';
    collection.nodes['moth-search'].handlers.input();
    assert.deepEqual(renderedMothNames(collection), ['Midge']);
    assert.equal(collection.nodes['no-results'].hidden, true);

    collection.nodes['moth-search'].value = 'missing';
    collection.nodes['moth-search'].handlers.input();
    assert.deepEqual(renderedMothNames(collection), []);
    assert.equal(collection.nodes['no-results'].hidden, false);
  } finally {
    collection.restore();
  }
});

test('searching and changing sort reset collection pagination to the first page', () => {
  const moths = Array.from({ length: 8 }, (_, index) =>
    createStoredMoth(`moth-${index}`, { name: `Moth ${index}`, favourite: index === 7 })
  );
  const collection = createCollectionPage(moths, { controls: true });

  try {
    collection.nextButton.click();
    assert.equal(collection.pageCount.textContent, 'Page 2 of 2');

    collection.nodes['moth-search'].value = 'Moth 1';
    collection.nodes['moth-search'].handlers.input();
    assert.equal(collection.pageCount.textContent, 'Page 1 of 1');
    assert.deepEqual(renderedMothNames(collection), ['Moth 1']);

    collection.nodes['moth-search'].value = '';
    collection.nodes['moth-search'].handlers.input();
    collection.nextButton.click();
    assert.equal(collection.pageCount.textContent, 'Page 2 of 2');

    collection.nodes['moth-sort'].value = 'favourites-first';
    collection.nodes['moth-sort'].handlers.change();
    assert.equal(collection.pageCount.textContent, 'Page 1 of 2');
    assert.equal(renderedMothNames(collection)[0], 'Moth 7');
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
