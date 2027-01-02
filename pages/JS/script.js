async function initializePage() {
  if (document.getElementById('moth-form')) {
    const { setupMothForm } = await import('./moth-form.js');
    setupMothForm();
  }

  if (document.getElementById('moth-list')) {
    const {
      initializeExampleMoth,
      renderMoths,
      setupAddMothButton,
      setupCollectionPagination,
      setupFunFact,
      setupMothCollectionControls
    } = await import('./moth-collection.js');
    setupFunFact();
    initializeExampleMoth();
    setupMothCollectionControls();
    setupCollectionPagination();
    renderMoths();
    setupAddMothButton();
  }

  if (document.getElementById('moth-details')) {
    const { renderMothDetails, setupMothActions, setupMothNavigation } =
      await import('./moth-details.js');
    renderMothDetails();
    setupMothActions();
    setupMothNavigation();
  }
}

initializePage();
