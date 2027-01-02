import { STORAGE_KEY, readMoths, createUniqueId } from './moth-data.js';
import MothLogic from './moth-logic.js';

const FACT_INDEX_KEY = 'moth-fact-index';
const PAGE_SIZE = 6;
let currentPage = 1;
let totalPages = 1;

export function renderMoths() {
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
    totalPages = Math.max(1, Math.ceil(displayedMoths.length / PAGE_SIZE));
    currentPage = Math.min(currentPage, totalPages);
    document.getElementById('page-count').textContent = `Page ${currentPage} of ${totalPages}`;
    document.getElementById('previous-page').disabled = currentPage === 1;
    document.getElementById('next-page').disabled = currentPage === totalPages;
    const pageStart = (currentPage - 1) * PAGE_SIZE;

    displayedMoths.slice(pageStart, pageStart + PAGE_SIZE).forEach((moth) => {
      const listItem = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'moth-card';
      link.href = `moth-details.html?id=${encodeURIComponent(moth.id)}`;

      const name = document.createElement('h3');
      name.className = 'moth-card-name';
      name.textContent = moth.name;

      const image = document.createElement('img');
      image.className = 'moth-card-image';
      image.src = MothLogic.imageOrDefault(moth.image);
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
      dateAdded.textContent = `Date: ${new Date(moth.dateAdded).toLocaleDateString('en-GB')}`;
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

export function setupMothCollectionControls() {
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
  searchInput.addEventListener('input', () => {
    currentPage = 1;
    renderMoths();
  });
  sortControl.addEventListener('change', () => {
    currentPage = 1;
    renderMoths();
  });
}

export function setupCollectionPagination() {
  const previousButton = document.getElementById('previous-page');
  const nextButton = document.getElementById('next-page');
  if (!previousButton || !nextButton) {
    return;
  }

  currentPage = 1;
  previousButton.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderMoths();
    }
  });
  nextButton.addEventListener('click', () => {
    if (currentPage < totalPages) {
      currentPage += 1;
      renderMoths();
    }
  });
}

export async function setupFunFact() {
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
      ? 'Start the app following the instructions in the README to load moth facts.'
      : `Unable to load a moth fact: ${error.message}`;
    factError.hidden = false;
  }
}

export function initializeExampleMoth() {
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

export function setupAddMothButton() {
  const button = document.getElementById('add-moth');
  if (!button) {
    return;
  }

  button.addEventListener('click', () => {
    window.location.href = 'add-moth.html';
  });
}
