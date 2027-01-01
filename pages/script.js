const STORAGE_KEY = 'moths';
const FACT_INDEX_KEY = 'moth-fact-index';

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
    typeof moth.image !== 'string' ||
    (moth.notes !== undefined && typeof moth.notes !== 'string')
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
  const nameError = document.getElementById('name-error');
  const colourError = document.getElementById('colour-error');
  const wingspanError = document.getElementById('wingspan-error');
  const imageInput = form.elements.image;
  const imageLabel = document.querySelector('label[for="moth-image"]');
  const imagePreview = document.getElementById('moth-image-preview');
  const editingId = new URLSearchParams(window.location.search).get('id');
  const homePageButton = document.getElementById('home-page-button');
  const unsavedChangesDialog = document.getElementById('unsaved-changes-dialog');
  let savedImagePreview = '';
  let isSaving = false;
  let isLeavingWithoutSaving = false;
  let hasAttemptedSubmit = false;

  function updateValidationMessages() {
    const errors = window.MothLogic.validateMoth({
      name: form.elements.name.value,
      colour: form.elements.colour.value,
      wingspan: form.elements.wingspan.value
    });
    const nameInvalid = errors.includes('name empty');
    const colourInvalid = errors.includes('colour empty');
    const wingspanInvalid = errors.includes('wingspan must be a positive number');

    nameError.textContent = nameInvalid ? 'Required' : '';
    nameError.hidden = !nameInvalid;
    form.elements.name.setAttribute('aria-invalid', String(nameInvalid));

    colourError.textContent = colourInvalid ? 'Required' : '';
    colourError.hidden = !colourInvalid;
    form.elements.colour.setAttribute('aria-invalid', String(colourInvalid));

    wingspanError.textContent = wingspanInvalid
      ? form.elements.wingspan.value.trim()
        ? 'Must be a valid number greater than zero.'
        : 'Required'
      : '';
    wingspanError.hidden = !wingspanInvalid;
    form.elements.wingspan.setAttribute('aria-invalid', String(wingspanInvalid));

    return errors;
  }

  [form.elements.name, form.elements.colour, form.elements.wingspan].forEach((field) => {
    field.addEventListener('input', () => {
      if (hasAttemptedSubmit) {
        updateValidationMessages();
      }
    });
  });

  imageInput.addEventListener('change', async () => {
    const imageFile = imageInput.files[0];
    if (!imageFile) {
      imageLabel.textContent = 'Upload image file';
      imagePreview.src = savedImagePreview;
      imagePreview.hidden = !savedImagePreview;
      imageLabel.hidden = Boolean(savedImagePreview);
      return;
    }

    imageLabel.hidden = true;
    try {
      const imageData = await readImage(imageFile);
      if (imageInput.files[0] !== imageFile) {
        return;
      }

      imagePreview.src = imageData;
      imagePreview.alt = `Selected moth image: ${imageFile.name}`;
      imagePreview.hidden = false;
    } catch (error) {
      if (imageInput.files[0] !== imageFile) {
        return;
      }

      errorMessage.textContent = `Unable to preview image: ${error.message}`;
      imageLabel.textContent = 'Upload image file';
      imageLabel.hidden = !imagePreview.hidden;
    }
  });

  if (editingId !== null) {
    document.title = 'Edit a Moth';
    document.getElementById('form-title').textContent = 'Edit a Moth';
    submitButton.textContent = 'Save Changes';
    homePageButton.textContent = 'Back';
    homePageButton.href = `moth-details.html?id=${encodeURIComponent(editingId)}`;

    try {
      const moth = readMoths().find((savedMoth) => savedMoth.id === editingId);
      if (!moth) {
        throw new Error('Moth not found.');
      }

      form.elements.name.value = moth.name;
      form.elements.colour.value = moth.colour;
      form.elements.wingspan.value = String(moth.wingspan);
      form.elements.notes.value = moth.notes || '';
      form.elements.favourite.checked = moth.favourite;
      savedImagePreview = window.MothLogic.imageOrDefault(moth.image);
      imagePreview.src = savedImagePreview;
      imagePreview.alt = `Current image of ${moth.name}`;
      imagePreview.hidden = false;
      imageLabel.hidden = true;
    } catch (error) {
      errorMessage.textContent = `Unable to load moth for editing: ${error.message}`;
      submitButton.disabled = true;
      return;
    }
  }

  if (editingId !== null) {
    const getFormState = () => {
      const imageFile = imageInput.files[0];
      return JSON.stringify([
        form.elements.name.value,
        form.elements.colour.value,
        form.elements.wingspan.value,
        form.elements.notes.value,
        form.elements.favourite.checked,
        imageFile ? [imageFile.name, imageFile.size, imageFile.lastModified, imageFile.type] : null
      ]);
    };
    const initialFormState = getFormState();

    homePageButton.addEventListener('click', (event) => {
      if (getFormState() === initialFormState) {
        return;
      }

      event.preventDefault();
      unsavedChangesDialog.showModal();
    });

    document.getElementById('stay-editing').addEventListener('click', () => {
      unsavedChangesDialog.close();
    });

    document.getElementById('discard-changes').addEventListener('click', () => {
      unsavedChangesDialog.close();
      isLeavingWithoutSaving = true;
      window.location.href = homePageButton.href;
    });

    document.getElementById('save-changes').addEventListener('click', () => {
      unsavedChangesDialog.close();
      form.requestSubmit(submitButton);
    });

    window.addEventListener('beforeunload', (event) => {
      if (getFormState() !== initialFormState && !isSaving && !isLeavingWithoutSaving) {
        event.preventDefault();
        event.returnValue = '';
      }
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    errorMessage.textContent = '';
    hasAttemptedSubmit = true;
    const name = form.elements.name.value.trim();
    const colour = form.elements.colour.value.trim();
    const wingspanText = form.elements.wingspan.value;
    const wingspan = Number(wingspanText);
    const notes = form.elements.notes.value;
    const errors = updateValidationMessages();

    if (errors.length > 0) {
      return;
    }

    isSaving = true;
    submitButton.disabled = true;

    try {
      const moths = readMoths();
      const existingIndex = editingId === null
        ? -1
        : moths.findIndex((moth) => moth.id === editingId);
      if (editingId !== null && existingIndex === -1) {
        throw new Error('Moth not found.');
      }

      const existingMoth = existingIndex === -1 ? null : moths[existingIndex];
      const imageFile = form.elements.image.files[0];
      let image = window.MothLogic.imageOrDefault(existingMoth ? existingMoth.image : '');
      if (imageFile) {
        image = await readImage(imageFile);
      }

      if (existingMoth) {
        moths[existingIndex] = {
          ...existingMoth,
          image,
          name,
          colour,
          wingspan,
          notes,
          favourite: form.elements.favourite.checked
        };
      } else {
        moths.push({
          id: createUniqueId(moths),
          image,
          name,
          colour,
          wingspan,
          notes,
          favourite: form.elements.favourite.checked,
          dateAdded: new Date().toISOString()
        });
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(moths));
      window.location.href = existingMoth
        ? `moth-details.html?id=${encodeURIComponent(existingMoth.id)}`
        : 'index.html';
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
  const noResults = document.getElementById('no-results');
  const listError = document.getElementById('list-error');
  const searchTerm = document.getElementById('moth-search').value.trim().toLowerCase();
  const sortOrder = document.getElementById('moth-sort').value;
  mothList.replaceChildren();

  try {
    const moths = readMoths();
    emptyState.hidden = moths.length > 0;
    const filteredMoths = moths.filter((moth) =>
      moth.name.toLowerCase().includes(searchTerm)
    );
    const displayedMoths = sortMoths(filteredMoths, sortOrder);
    noResults.hidden = moths.length === 0 || filteredMoths.length > 0;
    document.getElementById('collection-count').textContent = `${displayedMoths.length} moth${displayedMoths.length === 1 ? '' : 's'}`;

    displayedMoths.forEach((moth) => {
      const listItem = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'moth-card';
      link.href = `moth-details.html?id=${encodeURIComponent(moth.id)}`;

      const name = document.createElement('h3');
      name.className = 'moth-card-name';
      name.textContent = moth.name;

      const image = document.createElement('img');
      image.className = 'moth-card-image';
      image.src = window.MothLogic.imageOrDefault(moth.image);
      image.alt = `Image of ${moth.name}`;
      link.append(image);

      const info = document.createElement('div');
      info.className = 'moth-card-info';
      name.textContent = `Name: ${moth.name}`;
      info.append(name);

      const notes = document.createElement('p');
      notes.className = 'moth-card-notes';
      const mothNotes = moth.notes && moth.notes.trim() ? moth.notes.trim() : 'No notes added';
      const noteWords = mothNotes.split(/\s+/);
      notes.textContent = `Notes: ${noteWords.length > 9 ? `${noteWords.slice(0, 9).join(' ')}...` : mothNotes}`;
      info.append(notes);

      const wingspan = document.createElement('p');
      wingspan.className = 'moth-card-wingspan';
      wingspan.textContent = `Wingspan: ${moth.wingspan} mm`;
      info.append(wingspan);

      const dateAdded = document.createElement('time');
      dateAdded.className = 'moth-card-date';
      dateAdded.dateTime = moth.dateAdded;
      dateAdded.textContent = `Date: ${new Date(moth.dateAdded).toLocaleDateString()}`;
      info.append(dateAdded);

      const favourite = document.createElement('span');
      favourite.className = 'moth-card-favourite';
      favourite.textContent = moth.favourite ? '♥' : '♡';
      favourite.setAttribute('role', 'img');
      favourite.setAttribute('aria-label', moth.favourite ? 'Favourite moth' : 'Not a favourite');

      link.append(info, favourite);
      listItem.append(link);
      mothList.append(listItem);
    });
  } catch (error) {
    emptyState.hidden = true;
    listError.textContent = `Unable to load moths: ${error.message}`;
  }
}

function sortMoths(moths, sortOrder) {
  const sortedMoths = moths.slice();

  switch (sortOrder) {
    case 'name-desc':
      sortedMoths.sort((first, second) =>
        second.name.toLowerCase().localeCompare(first.name.toLowerCase())
      );
      break;
    case 'date-newest':
      sortedMoths.sort((first, second) =>
        Date.parse(second.dateAdded) - Date.parse(first.dateAdded)
      );
      break;
    case 'date-oldest':
      sortedMoths.sort((first, second) =>
        Date.parse(first.dateAdded) - Date.parse(second.dateAdded)
      );
      break;
    case 'wingspan-smallest':
      sortedMoths.sort((first, second) => first.wingspan - second.wingspan);
      break;
    case 'wingspan-biggest':
      sortedMoths.sort((first, second) => second.wingspan - first.wingspan);
      break;
    case 'favourites-first':
      sortedMoths.sort((first, second) => Number(second.favourite) - Number(first.favourite));
      break;
    default:
      sortedMoths.sort((first, second) =>
        first.name.toLowerCase().localeCompare(second.name.toLowerCase())
      );
  }

  return sortedMoths;
}

function setupMothCollectionControls() {
  const searchInput = document.getElementById('moth-search');
  const sortControl = document.getElementById('moth-sort');
  if (!searchInput || !sortControl) {
    return;
  }

  const sortOptions = Array.from(sortControl.options);
  const updateSortLabels = () => {
    const useCompactLabels = window.innerWidth <= 560;
    sortOptions.forEach((option) => {
      if (!option.dataset.fullLabel) {
        option.dataset.fullLabel = option.textContent;
      }

      option.textContent = useCompactLabels && option.dataset.compactLabel
        ? option.dataset.compactLabel
        : option.dataset.fullLabel;
    });
  };

  updateSortLabels();
  window.addEventListener('resize', updateSortLabels);
  searchInput.addEventListener('input', renderMoths);
  sortControl.addEventListener('change', renderMoths);
}

async function setupFunFact() {
  const factText = document.getElementById('fun-fact-text');
  const factError = document.getElementById('fun-fact-error');
  if (!factText || !factError) {
    return;
  }

  try {
    const response = await fetch('facts-moth.txt');
    if (!response.ok) {
      throw new Error(`Unable to load moth facts (${response.status}).`);
    }

    const facts = (await response.text())
      .split(/\r?\n\s*\r?\n/)
      .map((fact) => fact.trim())
      .filter(Boolean)
      .map((fact) => fact.replace(/^\d+\.\s*/, ''));
    if (facts.length === 0) {
      throw new Error('No moth facts were found.');
    }

    const storedIndex = localStorage.getItem(FACT_INDEX_KEY);
    const lastIndex = storedIndex === null ? -1 : Number(storedIndex);
    const nextIndex = Number.isInteger(lastIndex) && lastIndex >= -1 && lastIndex < facts.length
      ? (lastIndex + 1) % facts.length
      : 0;
    localStorage.setItem(FACT_INDEX_KEY, String(nextIndex));
    factText.textContent = facts[nextIndex];
    factError.hidden = true;
  } catch (error) {
    factError.textContent = window.location.protocol === 'file:'
      ? 'Moth facts need a local web server. Open this page using an http://localhost address instead of file://.'
      : `Unable to load a moth fact: ${error.message}`;
    factError.hidden = false;
  }
}

function initializeExampleMoth() {
  if (!document.getElementById('moth-list') || localStorage.getItem(STORAGE_KEY) !== null) {
    return;
  }

  const exampleMoth = {
    id: createUniqueId([]),
    image: 'lunar-moth.jpg',
    name: 'lunar moth',
    colour: 'green',
    wingspan: 178,
    notes: 'The luna moth, also called the American moon moth a group commonly named the giant silk moths.',
    favourite: false,
    dateAdded: new Date().toISOString()
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify([exampleMoth]));
}

function setupAddMothButton() {
  const button = document.getElementById('add-moth');
  if (!button) {
    return;
  }

  button.addEventListener('click', () => {
    window.location.href = 'add-moth.html';
  });
}

function renderMothDetails() {
  const details = document.getElementById('moth-details');
  if (!details) {
    return;
  }

  const errorMessage = document.getElementById('details-error');
  const mothId = new URLSearchParams(window.location.search).get('id');

  try {
    const moth = readMoths().find((savedMoth) => savedMoth.id === mothId);
    if (!moth) {
      errorMessage.textContent = 'Moth not found. It may have been removed from the collection.';
      errorMessage.hidden = false;
      return;
    }

    document.getElementById('details-name').textContent = moth.name;
    document.getElementById('details-colour').textContent = moth.colour;
    document.getElementById('details-wingspan').textContent = String(moth.wingspan);
    document.getElementById('details-notes').textContent = moth.notes && moth.notes.trim()
      ? moth.notes
      : 'No notes added.';
    document.getElementById('details-favourite').textContent = moth.favourite ? '♥' : '♡';

    const dateAdded = document.getElementById('details-date-added');
    dateAdded.dateTime = moth.dateAdded;
    dateAdded.textContent = new Date(moth.dateAdded).toLocaleDateString('en-GB');

    const image = document.getElementById('details-image');
    image.src = window.MothLogic.imageOrDefault(moth.image);
    image.alt = `Image of ${moth.name}`;
    image.hidden = false;

    details.hidden = false;
  } catch (error) {
    errorMessage.textContent = `Unable to load moth details: ${error.message}`;
    errorMessage.hidden = false;
  }
}

function setupMothActions() {
  const details = document.getElementById('moth-details');
  if (!details) {
    return;
  }

  const errorMessage = document.getElementById('details-error');
  const mothId = new URLSearchParams(window.location.search).get('id');
  const deleteDialog = document.getElementById('delete-confirmation-dialog');

  document.getElementById('edit-moth').addEventListener('click', () => {
    window.location.href = `add-moth.html?id=${encodeURIComponent(mothId)}`;
  });

  document.getElementById('delete-moth').addEventListener('click', () => {
    deleteDialog.showModal();
  });

  document.getElementById('cancel-delete').addEventListener('click', () => {
    deleteDialog.close();
  });

  document.getElementById('confirm-delete').addEventListener('click', () => {
    deleteDialog.close();
    try {
      const moths = readMoths();
      const remainingMoths = moths.filter((moth) => moth.id !== mothId);
      if (remainingMoths.length === moths.length) {
        throw new Error('Moth not found.');
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(remainingMoths));
      window.location.href = 'index.html';
    } catch (error) {
      errorMessage.textContent = `Unable to delete moth: ${error.message}`;
      errorMessage.hidden = false;
    }
  });
}

function setupMothNavigation() {
  const navigation = document.getElementById('moth-navigation');
  if (!navigation) {
    return;
  }

  const previousButton = document.getElementById('previous-moth');
  const nextButton = document.getElementById('next-moth');
  const mothId = new URLSearchParams(window.location.search).get('id');
  const errorMessage = document.getElementById('details-error');

  try {
    const moths = readMoths();
    const currentIndex = moths.findIndex((moth) => moth.id === mothId);
    if (moths.length <= 1 || currentIndex === -1) {
      return;
    }

    navigation.hidden = false;
    previousButton.addEventListener('click', () => {
      const previousIndex = (currentIndex - 1 + moths.length) % moths.length;
      window.location.href = `moth-details.html?id=${encodeURIComponent(moths[previousIndex].id)}`;
    });
    nextButton.addEventListener('click', () => {
      const nextIndex = (currentIndex + 1) % moths.length;
      window.location.href = `moth-details.html?id=${encodeURIComponent(moths[nextIndex].id)}`;
    });
  } catch (error) {
    errorMessage.textContent = `Unable to load moth navigation: ${error.message}`;
    errorMessage.hidden = false;
  }
}

setupMothForm();
setupFunFact();
initializeExampleMoth();
setupMothCollectionControls();
renderMoths();
renderMothDetails();
setupMothActions();
setupMothNavigation();
setupAddMothButton();