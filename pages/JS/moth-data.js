export const STORAGE_KEY = 'moths';

export function readMoths() {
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

export function createUniqueId(moths) {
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

export function readImage(file) {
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
