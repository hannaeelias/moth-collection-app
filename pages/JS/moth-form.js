import { STORAGE_KEY, readMoths, createUniqueId, readImage } from './moth-data.js';
import MothLogic from './moth-logic.js';

export function setupMothForm() {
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
  const dateAddedField = form.elements.dateAdded;
  const imageLabel = document.querySelector('label[for="moth-image"]');
  const imagePreview = document.getElementById('moth-image-preview');
  const editingId = new URLSearchParams(window.location.search).get('id');
  const homePageButton = document.getElementById('home-page-button');
  const unsavedChangesDialog = document.getElementById('unsaved-changes-dialog');
  let savedImagePreview = '';
  let isSaving = false;
  let isLeavingWithoutSaving = false;
  let hasAttemptedSubmit = false;

  function getCurrentDateValue() {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${today.getFullYear()}-${month}-${day}`;
  }

  function getDateValue(timestamp) {
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) {
      return getCurrentDateValue();
    }

    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function getDateTimestamp(value) {
    return new Date(`${value}T00:00:00`).toISOString();
  }

  dateAddedField.value = getCurrentDateValue();

  function updateValidationMessages() {
    const errors = MothLogic.validateMoth({
      name: form.elements.name.value,
      colour: form.elements.colour.value,
      wingspan: form.elements.wingspan.value
    });
    const nameInvalid = errors.includes('name empty');
    const colourInvalid = errors.includes('colour empty');
    const wingspanInvalid = errors.includes('wingspan must be at least 0.01 mm');

    nameError.textContent = nameInvalid ? 'Required' : '';
    nameError.hidden = !nameInvalid;
    form.elements.name.setAttribute('aria-invalid', String(nameInvalid));

    colourError.textContent = colourInvalid ? 'Required' : '';
    colourError.hidden = !colourInvalid;
    form.elements.colour.setAttribute('aria-invalid', String(colourInvalid));

    const wingspanValue = form.elements.wingspan.value.trim();
    const numericWingspan = Number(wingspanValue);
    wingspanError.textContent = wingspanInvalid
      ? !wingspanValue
        ? 'Required'
        : Number.isFinite(numericWingspan) && numericWingspan < 0.01
          ? 'Must be at least 0.01 mm.'
          : 'Enter a valid number of at least 0.01 mm.'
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
      dateAddedField.value = getDateValue(moth.dateAdded);
      savedImagePreview = MothLogic.imageOrDefault(moth.image);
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
        dateAddedField.value,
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
    const dateAdded = getDateTimestamp(dateAddedField.value || getCurrentDateValue());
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
      let image = MothLogic.imageOrDefault(existingMoth ? existingMoth.image : '');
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
          dateAdded,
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
          dateAdded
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
