const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.primary-nav');
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  menuButton.setAttribute('aria-label', open ? 'Menu openen' : 'Menu sluiten');
  navigation.classList.toggle('is-open', !open);
});
navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Menu openen');
  navigation.classList.remove('is-open');
}));
document.querySelector('#year').textContent = new Date().getFullYear();

const library = window.SLIMSTART_LEARNING;
const levelSelect = document.querySelector('#level-select');
const classSelect = document.querySelector('#class-select');
const subjectSelect = document.querySelector('#subject-select');
const methodSelect = document.querySelector('#method-select');
const chapterSelect = document.querySelector('#chapter-select');
const sectionSelect = document.querySelector('#section-select');
const lessonTitle = document.querySelector('#lesson-title');
const lessonKicker = document.querySelector('#lesson-kicker');
const lessonCount = document.querySelector('#lesson-count');
let unit;
let wordIndex = 0;
let quizIndex = 0;

function addOptions(select, options) {
  select.replaceChildren(...options.map((option) => {
    const element = document.createElement('option');
    element.value = option.id;
    element.textContent = option.name;
    return element;
  }));
}

function updateClasses() {
  const level = library.levels.find((item) => item.id === levelSelect.value);
  addOptions(classSelect, Array.from({ length: level.maxClass }, (_, index) => ({ id: String(index + 1), name: `Klas ${index + 1}` })));
  updateMethods();
}

function updateMethods() {
  const methods = window.SLIMSTART_METHODS[subjectSelect.value] || ['Eigen methode'];
  addOptions(methodSelect, methods.map((name, index) => ({ id: String(index), name })));
  const saved = readPreferences();
  if (saved.subject === subjectSelect.value && methods.includes(saved.method)) methodSelect.value = String(methods.indexOf(saved.method));
  updateChapters();
}

function updateChapters() {
  const subject = library.subjects.find((item) => item.id === subjectSelect.value);
  addOptions(chapterSelect, subject.units.map((item, index) => ({ id: String(index), name: `Hoofdstuk ${index + 1} · ${item.title}` })));
  addOptions(sectionSelect, [
    { id: 'words', name: 'Begrippenlijst' },
    { id: 'reading', name: 'Uitleg en opdracht' },
    { id: 'quiz', name: 'Oefentoets' },
    { id: 'book', name: 'Opdracht uit mijn boek' }
  ]);
  const saved = readPreferences();
  if (saved.subject === subjectSelect.value && Number(saved.chapter) < subject.units.length) chapterSelect.value = saved.chapter;
  if (saved.subject === subjectSelect.value && ['words', 'reading', 'quiz', 'book'].includes(saved.section)) sectionSelect.value = saved.section;
  renderLesson();
}

function readPreferences() {
  try { return JSON.parse(localStorage.getItem('slimstart-study-route') || '{}'); } catch { return {}; }
}

function savePreferences() {
  localStorage.setItem('slimstart-study-route', JSON.stringify({
    level: levelSelect.value,
    schoolClass: classSelect.value,
    subject: subjectSelect.value,
    method: methodSelect.options[methodSelect.selectedIndex]?.textContent,
    chapter: chapterSelect.value,
    section: sectionSelect.value
  }));
}

function renderLesson() {
  const level = library.levels.find((item) => item.id === levelSelect.value);
  const subject = library.subjects.find((item) => item.id === subjectSelect.value);
  const schoolClass = Number(classSelect.value);
  const unitIndex = Number(chapterSelect.value || 0);
  unit = subject.units[unitIndex];
  wordIndex = 0;
  quizIndex = 0;
  lessonKicker.textContent = `${level.name} · klas ${schoolClass} · ${subject.name} · ${methodSelect.options[methodSelect.selectedIndex]?.textContent || ''}`;
  lessonTitle.textContent = unit.title;
  lessonCount.textContent = `SlimStart-onderwerp ${unitIndex + 1} van ${subject.units.length}`;
  document.querySelector('#reading-text').textContent = unit.text;
  document.querySelector('#reading-question').textContent = unit.question;
  document.querySelector('#reading-answer').textContent = unit.answer;
  document.querySelector('#reading-answer').hidden = true;
  document.querySelector('#reveal-reading').textContent = 'Toon voorbeeldantwoord';
  showWord();
  showQuestion();
  loadBookTask();
  activatePanel(sectionSelect.value || 'words');
}

function activatePanel(panelName) {
  document.querySelectorAll('.lesson-tab').forEach((tab) => {
    const active = tab.dataset.panel === panelName;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.lesson-panel').forEach((panel) => { panel.hidden = panel.id !== `panel-${panelName}`; });
}

function bookTaskKey() {
  return ['slimstart-book-task', levelSelect.value, classSelect.value, subjectSelect.value, methodSelect.value, chapterSelect.value].join(':');
}

function loadBookTask() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(bookTaskKey()) || '{}'); } catch { saved = {}; }
  document.querySelector('#book-page').value = saved.page || '';
  document.querySelector('#book-number').value = saved.number || '';
  document.querySelector('#book-prompt').value = saved.prompt || '';
  document.querySelector('#book-answer').value = saved.answer || '';
  document.querySelector('#book-task-status').textContent = saved.savedAt ? 'Je antwoord is op dit apparaat bewaard.' : '';
}

function showWord() {
  const term = unit.terms[wordIndex % unit.terms.length];
  document.querySelector('#word-number').textContent = `${(wordIndex % unit.terms.length) + 1} / ${unit.terms.length}`;
  document.querySelector('#word-prompt').textContent = term[0];
  document.querySelector('#word-answer').textContent = term[1];
  document.querySelector('#word-answer').hidden = true;
  document.querySelector('#reveal-word').textContent = 'Toon betekenis';
}

function showQuestion() {
  const term = unit.terms[quizIndex % unit.terms.length];
  document.querySelector('#quiz-progress').textContent = `Vraag ${(quizIndex % unit.terms.length) + 1} van ${unit.terms.length}`;
  document.querySelector('#quiz-question').textContent = `Wat betekent “${term[0]}”?`;
  const choices = unit.terms.map((item) => item[1]);
  const shuffled = [...choices].sort(() => Math.random() - 0.5);
  const options = document.querySelector('#quiz-options');
  options.replaceChildren(...shuffled.map((choice) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quiz-option';
    button.textContent = choice;
    button.addEventListener('click', () => {
      const correct = choice === term[1];
      options.querySelectorAll('button').forEach((item) => { item.disabled = true; if (item.textContent === term[1]) item.classList.add('is-correct'); });
      if (!correct) button.classList.add('is-wrong');
      document.querySelector('#quiz-feedback').textContent = correct ? 'Goed gedaan, dat klopt!' : `Nog niet. Het juiste antwoord is: ${term[1]}`;
      document.querySelector('#next-question').hidden = false;
    });
    return button;
  }));
  document.querySelector('#quiz-feedback').textContent = '';
  document.querySelector('#next-question').hidden = true;
}

addOptions(levelSelect, library.levels);
addOptions(subjectSelect, library.subjects);
const savedRoute = readPreferences();
if (savedRoute.level && library.levels.some((item) => item.id === savedRoute.level)) levelSelect.value = savedRoute.level;
updateClasses();
if (savedRoute.schoolClass && Number(savedRoute.schoolClass) <= Number(classSelect.options.length)) classSelect.value = savedRoute.schoolClass;
if (savedRoute.subject && library.subjects.some((item) => item.id === savedRoute.subject)) subjectSelect.value = savedRoute.subject;
updateMethods();
if (savedRoute.chapter && Number(savedRoute.chapter) < chapterSelect.options.length) chapterSelect.value = savedRoute.chapter;
if (savedRoute.section && ['words', 'reading', 'quiz', 'book'].includes(savedRoute.section)) sectionSelect.value = savedRoute.section;
renderLesson();
levelSelect.addEventListener('change', () => { updateClasses(); savePreferences(); });
classSelect.addEventListener('change', () => { renderLesson(); savePreferences(); });
subjectSelect.addEventListener('change', () => { updateMethods(); savePreferences(); });
methodSelect.addEventListener('change', () => { renderLesson(); savePreferences(); });
chapterSelect.addEventListener('change', () => { renderLesson(); savePreferences(); });
sectionSelect.addEventListener('change', () => { activatePanel(sectionSelect.value); savePreferences(); });
document.querySelector('#reveal-word').addEventListener('click', (event) => {
  const answer = document.querySelector('#word-answer');
  answer.hidden = !answer.hidden;
  event.currentTarget.textContent = answer.hidden ? 'Toon betekenis' : 'Verberg betekenis';
});
document.querySelector('#next-word').addEventListener('click', () => { wordIndex += 1; showWord(); });
document.querySelector('#reveal-reading').addEventListener('click', (event) => {
  const answer = document.querySelector('#reading-answer');
  answer.hidden = !answer.hidden;
  event.currentTarget.textContent = answer.hidden ? 'Toon voorbeeldantwoord' : 'Verberg voorbeeldantwoord';
});
document.querySelector('#next-question').addEventListener('click', () => { quizIndex += 1; showQuestion(); });
document.querySelector('#save-book-task').addEventListener('click', () => {
  const task = {
    page: document.querySelector('#book-page').value.trim(),
    number: document.querySelector('#book-number').value.trim(),
    prompt: document.querySelector('#book-prompt').value.trim(),
    answer: document.querySelector('#book-answer').value.trim(),
    savedAt: new Date().toISOString()
  };
  localStorage.setItem(bookTaskKey(), JSON.stringify(task));
  document.querySelector('#book-task-status').textContent = 'Bewaard op dit apparaat.';
});
document.querySelectorAll('.lesson-tab').forEach((tab) => tab.addEventListener('click', () => {
  sectionSelect.value = tab.dataset.panel;
  activatePanel(tab.dataset.panel);
  savePreferences();
}));
