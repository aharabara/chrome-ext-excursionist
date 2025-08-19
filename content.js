let isRecording = false;
let recordedSteps = [];
let lastHoveredElement = null;
let isModalOpen = false;

// This helper function creates and injects a stylesheet link.
function injectStylesheet(href) {
  // Check if the stylesheet is already injected to prevent duplicates
  if (document.querySelector(`link[href="${href}"]`)) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

// Function to generate a unique CSS selector for an element (no changes)
function getCssSelector(el) {if (!(el instanceof Element)) return;const path = [];while (el.nodeType === Node.ELEMENT_NODE) {let selector = el.nodeName.toLowerCase();if (el.id) {selector += '#' + el.id;path.unshift(selector);break;} else {let sib = el, nth = 1;while (sib = sib.previousElementSibling) {if (sib.nodeName.toLowerCase() == selector) nth++;}if (nth != 1) selector += `:nth-of-type(${nth})`;}path.unshift(selector);el = el.parentNode;}return path.join(" > ");}


// ### REWRITTEN FUNCTION ###
// This now creates DOM elements instead of using an HTML string with inline styles.
function showStepModal(selector, callback) {
  isModalOpen = true;
  if (lastHoveredElement) {
    lastHoveredElement.style.outline = '';
  }

  // Create modal elements
  const modal = document.createElement('div');
  modal.id = 'driver-recorder-modal';

  modal.innerHTML = `
    <h3>Add Tour Step</h3>
    <p><strong>Element:</strong> <code></code></p>
    <input type="text" id="tour-step-title" placeholder="Step Title"><br>
    <textarea id="tour-step-desc" placeholder="Step Description"></textarea><br>
    <button id="driver-recorder-modal-save">Save Step</button>
    <button id="driver-recorder-modal-cancel">Cancel</button>
  `;
  // Safely insert the selector text
  modal.querySelector('code').textContent = selector;
  document.body.appendChild(modal);

  const titleInput = modal.querySelector('#tour-step-title');
  const descInput = modal.querySelector('#tour-step-desc');
  
  const closeModal = () => {
    modal.remove();
    isModalOpen = false;
  };

  modal.querySelector('#driver-recorder-modal-save').onclick = () => {
    if (titleInput.value && descInput.value) {
      callback({ element: selector, popover: { title: titleInput.value, description: descInput.value } });
      closeModal();
    } else {
      alert('Please provide both a title and a description.');
    }
  };

  modal.querySelector('#driver-recorder-modal-cancel').onclick = closeModal;
}

// Hover and Click handlers (no changes)
const handleMouseOver = (e) => {if (isModalOpen || e.target.closest('#driver-recorder-modal, #driver-recorder-finish-btn')) return;if (lastHoveredElement) lastHoveredElement.style.outline = '';lastHoveredElement = e.target;lastHoveredElement.style.outline = '2px dashed #007bff';lastHoveredElement.style.outlineOffset = '-2px';};
const handleMouseOut = (e) => {if (e.target.style) e.target.style.outline = '';};
const handleRecordingClick = (e) => {if (isModalOpen || e.target.closest('#driver-recorder-modal, #driver-recorder-finish-btn')) return;e.preventDefault();e.stopPropagation();const selector = getCssSelector(e.target);showStepModal(selector, (step) => {recordedSteps.push(step);console.log('Step added:', step);});};

// stopRecording function (no changes)
function stopRecording() {isRecording = false;isModalOpen = false;document.body.style.cursor = 'default';document.removeEventListener('click', handleRecordingClick, true);document.removeEventListener('mouseover', handleMouseOver, true);document.removeEventListener('mouseout', handleMouseOut, true);if (lastHoveredElement) {lastHoveredElement.style.outline = '';}const finishBtn = document.getElementById('driver-recorder-finish-btn');if (finishBtn) finishBtn.remove();if (recordedSteps.length > 0) {const tourName = prompt('Please enter a name for your new tour:', `Tour on ${new URL(window.location.href).hostname}`);if (tourName) {chrome.runtime.sendMessage({action: 'save-tour',name: tourName,steps: recordedSteps,url: window.location.href});}}}

// ### REWRITTEN FUNCTION ###
// This now injects our stylesheet and creates the button without inline styles.
function startRecording() {
  if (isRecording) return;
  
  // Inject the new stylesheet
  injectStylesheet(chrome.runtime.getURL('recorder.css'));

  isRecording = true;
  recordedSteps = [];
  document.body.style.cursor = 'crosshair';
  document.addEventListener('click', handleRecordingClick, true);
  document.addEventListener('mouseover', handleMouseOver, true);
  document.addEventListener('mouseout', handleMouseOut, true);

  // Create "Finish Recording" button and assign its ID for styling
  const finishBtn = document.createElement('button');
  finishBtn.id = 'driver-recorder-finish-btn';
  finishBtn.innerText = '✅ Finish Recording';
  document.body.appendChild(finishBtn);

  finishBtn.onclick = stopRecording;
}

// Message listener (no changes)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'start-recording') {
    startRecording();
  } else if (request.action === 'tour-saved-confirmation') {
    alert(`Tour "${request.name}" was saved successfully!`);
  }
  return true;
});