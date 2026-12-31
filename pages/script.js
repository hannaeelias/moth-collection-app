const STORAGE_KEY = 'moths';

function readMoths() {
  const savedMoths = localStorage.getItem(STORAGE_KEY);
  if (savedMoths === null) {
    return [];
  }

  const moths = JSON.parse(savedMoths);
  const invalidMoths = !Array.isArray(moths) || moths.some((moth) =>
    !moth ||
    typeof moth !== 'object' ||
    typeof moth.id !== 'string' ||
    typeof moth.name !== 'string' ||
    typeof moth.colour !== 'string' ||
    typeof moth.wingspan !== 'number' ||
    typeof moth.favourite !== 'boolean' ||
    typeof moth.dateAdded !== 'string' ||
    typeof moth.image !== 'string'
  );

  if (invalidMoths) {
    throw new Error('Saved moth collection has an invalid format.');
  }

  return moths;
}

function createUniqueId(moths) {
  const baseId = window.crypto && typeof window.crypto.randomUUID === 'function'
    ? window.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  let id = baseId;
  let suffix = 1;

  while (moths.some((moth) => moth.id === id)) {
    id = `${baseId}-${suffix}`;
    suffix += 1;
  }

  return id;
}

function readImage(file) {
  if (!file) {
    return Promise.resolve('');
  }

  if (!file.type.startsWith('image/')) {
    return Promise.reject(new Error('Choose a valid image file.'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The image could not be read.'));
        return;
      }

      resolve(reader.result);
    });
    reader.addEventListener('error', () => {
      reject(new Error('The image could not be read.'));
    });
    reader.readAsDataURL(file);
  });
}

function setupMothForm() {
  const form = document.getElementById('moth-form');
  if (!form) {
    return;
  }

  const errorMessage = document.getElementById('form-error');
  const submitButton = form.querySelector('button[type="submit"]');
  let isSaving = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    errorMessage.textContent = '';
    const name = form.elements.name.value.trim();
    const colour = form.elements.colour.value.trim();
    const wingspanText = form.elements.wingspan.value;
    const wingspan = Number(wingspanText);
    const errors = [];

    if (!name) {
      errors.push('name empty');
    }
    if (!colour) {
      errors.push('colour empty');
    }
    if (!wingspanText || !Number.isFinite(wingspan) || wingspan <= 0) {
      errors.push('wingspan must be a positive number');
    }

    if (errors.length > 0) {
      errorMessage.textContent = errors.join('; ');
      return;
    }

    isSaving = true;
    submitButton.disabled = true;

    try {
      const moths = readMoths();
      const image = await readImage(form.elements.image.files[0]);
      moths.push({
        id: createUniqueId(moths),
        image,
        name,
        colour,
        wingspan,
        favourite: form.elements.favourite.checked,
        dateAdded: new Date().toISOString()
      });

      localStorage.setItem(STORAGE_KEY, JSON.stringify(moths));
      window.location.href = 'index.html';
    } catch (error) {
      errorMessage.textContent = `Unable to save moth: ${error.message}`;
      isSaving = false;
      submitButton.disabled = false;
    }
  });
}

function renderMoths() {
  const mothList = document.getElementById('moth-list');
  if (!mothList) {
    return;
  }

  const emptyState = document.getElementById('empty-state');
  const listError = document.getElementById('list-error');
  mothList.replaceChildren();

  try {
    const moths = readMoths();
    emptyState.hidden = moths.length > 0;

    moths.forEach((moth) => {
      const listItem = document.createElement('li');
      const name = document.createElement('h3');
      name.textContent = moth.name;
      listItem.append(name);

      if (moth.image.startsWith('data:image/')) {
        const image = document.createElement('img');
        image.src = moth.image;
        image.alt = `Image of ${moth.name}`;
        listItem.append(image);
      }

      const details = document.createElement('p');
      details.textContent = `Colour: ${moth.colour}; Wingspan: ${moth.wingspan}; Favourite: ${moth.favourite ? 'Yes' : 'No'}`;
      listItem.append(details);

      const dateAdded = document.createElement('time');
      dateAdded.dateTime = moth.dateAdded;
      dateAdded.textContent = `Date added: ${new Date(moth.dateAdded).toLocaleDateString()}`;
      listItem.append(dateAdded);
      mothList.append(listItem);
    });
  } catch (error) {
    emptyState.hidden = true;
    listError.textContent = `Unable to load moths: ${error.message}`;
  }
}

setupMothForm();
renderMoths();