    
const MothLogic = {
  validateMoth(moth) {
    const errors = [];
    const record = moth && typeof moth === 'object' ? moth : {};
    const name = typeof record.name === 'string' ? record.name.trim() : '';
    const colour = typeof record.colour === 'string' ? record.colour.trim() : '';
    let wingspan = NaN;

    if (typeof record.wingspan === 'number') {
      wingspan = record.wingspan;
    } else if (typeof record.wingspan === 'string' && record.wingspan.trim()) {
      wingspan = Number(record.wingspan);
    }

    if (!name) {
      errors.push('name empty');
    }
    if (!colour) {
      errors.push('colour empty');
    }
    if (!Number.isFinite(wingspan) || wingspan <= 0) {
      errors.push('wingspan must be a positive number');
    }

    return errors;
  },

  imageOrDefault(image) {
    return typeof image === 'string' && image.trim() ? image : 'base-moth.png';
  }
};

if (typeof window !== 'undefined') {
  window.MothLogic = MothLogic;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MothLogic;
}