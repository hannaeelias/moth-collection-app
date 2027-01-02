import { STORAGE_KEY, readMoths } from './moth-data.js';
import MothLogic from './moth-logic.js';

export function renderMothDetails() {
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
    image.src = MothLogic.imageOrDefault(moth.image);
    image.alt = `Image of ${moth.name}`;
    image.hidden = false;

    details.hidden = false;
  } catch (error) {
    errorMessage.textContent = `Unable to load moth details: ${error.message}`;
    errorMessage.hidden = false;
  }
}

export function setupMothActions() {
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

export function setupMothNavigation() {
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
