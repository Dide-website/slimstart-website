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
  renderLesson();
}

function renderLesson() {
  const level = library.levels.find((item) => item.id === levelSelect.value);
  const subject = library.subjects.find((item) => item.id === subjectSelect.value);
  const schoolClass = Number(classSelect.value);
  const unitIndex = Math.min(schoolClass - 1, subject.units.length - 1);
  unit = subject.units[unitIndex];
  wordIndex = 0;
  quizIndex = 0;
  lessonKicker.textContent = `${level.name} · klas ${schoolClass} · ${subject.name}`;
  lessonTitle.textContent = unit.title;
  lessonCount.textContent = `${unitIndex + 1} van ${subject.units.length} lessen`;
  document.querySelector('#reading-text').textContent = unit.text;
  document.querySelector('#reading-question').textContent = unit.question;
  document.querySelector('#reading-answer').textContent = unit.answer;
  document.querySelector('#reading-answer').hidden = true;
  document.querySelector('#reveal-reading').textContent = 'Toon voorbeeldantwoord';
  showWord();
  showQuestion();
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
levelSelect.addEventListener('change', updateClasses);
classSelect.addEventListener('change', renderLesson);
subjectSelect.addEventListener('change', renderLesson);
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
document.querySelectorAll('.lesson-tab').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.lesson-tab').forEach((item) => { item.classList.toggle('is-active', item === tab); item.setAttribute('aria-selected', String(item === tab)); });
  document.querySelectorAll('.lesson-panel').forEach((panel) => { panel.hidden = panel.id !== `panel-${tab.dataset.panel}`; });
}));
updateClasses();
