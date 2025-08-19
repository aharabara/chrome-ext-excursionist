// This function that runs the tour is correct and does not need to be changed.
function runDriverInMainWorld(tourSteps) {
  const maxAttempts = 20; 
  let attempts = 0;
  const intervalId = setInterval(() => {
    if (window.driver && typeof window.driver.js.driver === 'function') {
      clearInterval(intervalId);
      const driver = window.driver.js.driver;
      const driverObj = driver({
        showProgress: true,
        steps: tourSteps,
      });
      driverObj.drive();
    } else {
      attempts++;
      if (attempts >= maxAttempts) {
        clearInterval(intervalId);
        console.error("Driver.js Tour Builder: Timed out waiting for Driver.js library to load.");
      }
    }
  }, 100);
}


chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // The 'save-tour' part of the listener remains the same...
  if (request.action === 'save-tour' && request.name) {
    chrome.storage.local.get(['tours'], (result) => {
      const tours = result.tours || {};
      tours[request.name] = { steps: request.steps, url: request.url };
      chrome.storage.local.set({ tours }, () => {
        if (sender.tab && sender.tab.id) {
          chrome.tabs.sendMessage(sender.tab.id, { action: 'tour-saved-confirmation', name: request.name });
        }
      });
    });
    return true;
  }

  // The 'play-tour' part of the listener is where the change is made
  if (request.action === 'play-tour') {
    (async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) {
        console.error("Driver.js Tour Builder: Could not find active tab.");
        return;
      }
      chrome.storage.local.get(['tours'], async (result) => {
        const tourData = result.tours[request.tourName];
        if (tourData) {
          try {
            await chrome.scripting.insertCSS({
              target: { tabId: tab.id },
              files: ['driver/driver.css'],
            });

            // ### THIS IS THE FIX ###
            // Inject the library into the page's MAIN world so it can modify the window object.
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              world: 'MAIN', // <-- Add this line
              files: ['driver/driver.js.iife.js'],
            });
            
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              world: 'MAIN',
              func: runDriverInMainWorld,
              args: [tourData.steps],
            });
          } catch (err) {
            console.error(`Driver.js Tour Builder: Failed to inject scripts. ${err}`);
          }
        }
      });
    })();
    return true;
  }
});