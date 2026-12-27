const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.primary-nav');

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Menu openen' : 'Menu sluiten');
  navigation.classList.toggle('is-open', !isOpen);
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Menu openen');
    navigation.classList.remove('is-open');
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();

const libraryKey = 'slimstart-learning-library';
const deckForm = document.querySelector('#deck-form');
const deckName = document.querySelector('#deck-name');
const deckList = document.querySelector('#deck-list');
const deckEmpty = document.querySelector('#deck-empty');
const deckCount = document.querySelector('#deck-count');
const cardForm = document.querySelector('#card-form');
const cardPrompt = document.querySelector('#card-prompt');
const cardAnswer = document.querySelector('#card-answer');
const activeSetLabel = document.querySelector('#active-set-label');
const learnNote = document.querySelector('#learn-note');
const practiceEmpty = document.querySelector('#practice-empty');
const practiceSession = document.querySelector('#practice-session');
const studyDeckTitle = document.querySelector('#study-deck-title');
const studyProgress = document.querySelector('#study-progress');
const studyPrompt = document.querySelector('#study-prompt');
const studyAnswer = document.querySelector('#study-answer');
const studyAnswerText = document.querySelector('#study-answer-text');
const showAnswerButton = document.querySelector('#show-answer');
const rateActions = document.querySelector('#rate-actions');
const markAgainButton = document.querySelector('#mark-again');
const markKnownButton = document.querySelector('#mark-known');
const sessionSummary = document.querySelector('#session-summary');
const sessionResult = document.querySelector('#session-result');
const restartMissedButton = document.querySelector('#restart-missed');
const deleteDeckButton = document.querySelector('#delete-active-deck');

let decks = readLibrary();
let activeDeckId = decks[0]?.id || null;
let sessionCards = [];
let missedCards = [];
let currentCardIndex = 0;
let knownCount = 0;

function readLibrary() {
  try {
    const saved = JSON.parse(localStorage.getItem(libraryKey) || '[]');
    return Array.isArray(saved) ? saved.filter((deck) => deck && typeof deck.id === 'string' && Array.isArray(deck.cards)) : [];
  } catch {
    return [];
  }
}

function saveLibrary() {
  try {
    localStorage.setItem(libraryKey, JSON.stringify(decks));
    learnNote.textContent = 'Je kaartjes zijn bewaard in deze browser.';
    return true;
  } catch {
    learnNote.textContent = 'Opslaan lukt niet. Controleer of je browser ruimte heeft.';
    return false;
  }
}

function activeDeck() {
  return decks.find((deck) => deck.id === activeDeckId) || null;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function startSession(cards = activeDeck()?.cards || []) {
  sessionCards = [...cards];
  missedCards = [];
  currentCardIndex = 0;
  knownCount = 0;
  renderPractice();
}

function renderDecks() {
  deckList.replaceChildren();
  deckEmpty.hidden = decks.length > 0;
  deckCount.textContent = `${decks.length} ${decks.length === 1 ? 'set' : 'sets'}`;

  decks.forEach((deck) => {
    const item = document.createElement('li');
    item.className = 'deck-item';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'deck-select';
    button.setAttribute('aria-pressed', String(deck.id === activeDeckId));
    const name = document.createElement('span');
    name.className = 'deck-select-name';
    name.textContent = deck.name;
    const count = document.createElement('span');
    count.className = 'deck-select-count';
    count.textContent = `${deck.cards.length} ${deck.cards.length === 1 ? 'kaartje' : 'kaartjes'}`;
    button.append(name, count);
    button.addEventListener('click', () => {
      activeDeckId = deck.id;
      cardForm.hidden = false;
      activeSetLabel.textContent = deck.name;
      renderDecks();
      startSession();
      cardPrompt.focus();
    });
    item.append(button);
    deckList.append(item);
  });
}

function renderPractice() {
  const deck = activeDeck();
  cardForm.hidden = !deck;
  deleteDeckButton.hidden = !deck;
  activeSetLabel.textContent = deck?.name || '';
  practiceSession.hidden = true;
  practiceEmpty.hidden = false;

  if (!deck) {
    practiceEmpty.querySelector('h3').textContent = 'Klaar om te oefenen?';
    practiceEmpty.querySelector('p').textContent = 'Maak een set en voeg je eerste kaartje toe. Daarna kun je jezelf overhoren.';
    return;
  }

  if (deck.cards.length === 0) {
    practiceEmpty.querySelector('h3').textContent = 'Voeg je eerste kaartje toe';
    practiceEmpty.querySelector('p').textContent = 'Schrijf links een vraag of woord op en zet het antwoord erbij.';
    return;
  }

  practiceEmpty.hidden = true;
  practiceSession.hidden = false;
  studyDeckTitle.textContent = deck.name;

  if (currentCardIndex >= sessionCards.length) {
    document.querySelector('.study-card').hidden = true;
    showAnswerButton.hidden = true;
    rateActions.hidden = true;
    sessionSummary.hidden = false;
    sessionResult.textContent = `${knownCount} kaartjes goed. ${missedCards.length === 0 ? 'Je had alles goed.' : `${missedCards.length} kaartjes kun je nog een keer oefenen.`}`;
    restartMissedButton.hidden = missedCards.length === 0;
    return;
  }

  document.querySelector('.study-card').hidden = false;
  sessionSummary.hidden = true;
  const card = sessionCards[currentCardIndex];
  studyProgress.textContent = `Kaart ${currentCardIndex + 1} van ${sessionCards.length}`;
  studyPrompt.textContent = card.prompt;
  studyAnswerText.textContent = card.answer;
  studyAnswer.hidden = true;
  showAnswerButton.hidden = false;
  rateActions.hidden = true;
}

deckForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = deckName.value.trim();
  if (!name) return;
  const deck = { id: makeId(), name, cards: [] };
  decks.push(deck);
  activeDeckId = deck.id;
  deckForm.reset();
  saveLibrary();
  renderDecks();
  startSession();
  cardPrompt.focus();
});

cardForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const deck = activeDeck();
  const prompt = cardPrompt.value.trim();
  const answer = cardAnswer.value.trim();
  if (!deck || !prompt || !answer) return;
  deck.cards.push({ id: makeId(), prompt, answer });
  cardForm.reset();
  saveLibrary();
  renderDecks();
  startSession();
  cardPrompt.focus();
});

showAnswerButton.addEventListener('click', () => {
  studyAnswer.hidden = false;
  showAnswerButton.hidden = true;
  rateActions.hidden = false;
  markKnownButton.focus();
});

markKnownButton.addEventListener('click', () => {
  knownCount += 1;
  currentCardIndex += 1;
  renderPractice();
});

markAgainButton.addEventListener('click', () => {
  missedCards.push(sessionCards[currentCardIndex]);
  currentCardIndex += 1;
  renderPractice();
});

restartMissedButton.addEventListener('click', () => startSession(missedCards));

deleteDeckButton.addEventListener('click', () => {
  const deck = activeDeck();
  if (!deck || !window.confirm(`Wil je de set “${deck.name}” en alle kaartjes verwijderen?`)) return;
  decks = decks.filter((entry) => entry.id !== deck.id);
  activeDeckId = decks[0]?.id || null;
  saveLibrary();
  renderDecks();
  startSession();
});

renderDecks();
if (activeDeckId) startSession();
else renderPractice();
