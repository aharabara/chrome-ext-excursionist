document.addEventListener('DOMContentLoaded', () => {
  const startRecordingBtn = document.getElementById('startRecordingBtn');
  const toursListDiv = document.getElementById('toursList');

  // getActiveTab function is no longer needed for playback, but still useful for recording
  async function getActiveTab() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0];
  }

  // loadTours function remains the same...
  function loadTours() {
    chrome.storage.local.get(['tours'], (result) => {
      const tours = result.tours || {};
      toursListDiv.innerHTML = '';
      if (Object.keys(tours).length === 0) {
        toursListDiv.innerHTML = '<p>No tours saved yet.</p>';
        return;
      }
      for (const tourName in tours) {
        const tour = tours[tourName];
        const tourElement = document.createElement('div');
        tourElement.className = 'tour-item';
        tourElement.innerHTML = `
          <span>${tourName} (${tour.steps.length} steps)</span>
          <div class="tour-buttons">
            <button class="play-btn" data-tour-name="${tourName}">▶ Play</button>
            <button class="delete-btn" data-tour-name="${tourName}">🗑️</button>
          </div>
        `;
        toursListDiv.appendChild(tourElement);
      }
    });
  }

  // Handle starting a recording (no changes here)
  startRecordingBtn.addEventListener('click', async () => {
    const tab = await getActiveTab();
    chrome.tabs.sendMessage(tab.id, { action: 'start-recording' });
    window.close();
  });

  // Handle playing or deleting a tour
  toursListDiv.addEventListener('click', (e) => {
    const target = e.target;
    const tourName = target.getAttribute('data-tour-name');
    if (!tourName) return;

    if (target.classList.contains('play-btn')) {
      // ### MODIFIED ###
      // Send message to the background script to initiate playback
      chrome.runtime.sendMessage({ action: 'play-tour', tourName: tourName });
      window.close();
    }

    if (target.classList.contains('delete-btn')) {
      if (confirm(`Are you sure you want to delete the tour "${tourName}"?`)) {
        chrome.storage.local.get(['tours'], (result) => {
          let tours = result.tours || {};
          delete tours[tourName];
          chrome.storage.local.set({ tours }, loadTours);
        });
      }
    }
  });

  loadTours();
});