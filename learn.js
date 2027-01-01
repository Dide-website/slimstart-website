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
const lessonLevelNote = document.querySelector('#lesson-level-note');
let unit;
let availableChapters = [];
let wordIndex = 0;
let quizIndex = 0;
let exerciseIndex = 0;
let exerciseCorrect = 0;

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
  const grade = Number(classSelect.value || 1);
  const firstIndex = (grade - 1) % subject.units.length;
  const withExtraTerms = (index) => {
    const original = subject.units[index];
    const extra = window.SLIMSTART_EXTRA_TERMS?.[subject.id]?.[index] || [];
    const seen = new Set(original.terms.map(([word]) => word.toLocaleLowerCase('nl')));
    const terms = [...original.terms, ...extra.filter(([word]) => {
      const key = word.toLocaleLowerCase('nl');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })];
    return { ...original, terms };
  };
  const availableUnits = Array.from({ length: Math.min(3, subject.units.length) }, (_, offset) => {
    const index = (firstIndex + offset) % subject.units.length;
    return { index, unit: withExtraTerms(index), order: offset + 1 };
  });
  availableChapters = availableUnits.map(({ index, unit: chapter, order }) => ({
    id: `lesson-${index}`,
    unit: chapter,
    name: `Hoofdstuk ${grade}.${order} · ${chapter.title}`
  }));
  const firstChapter = availableUnits[0].unit;
  firstChapter.terms.forEach((term, termIndex) => {
    availableChapters.push({
      id: `term-${firstIndex}-${termIndex}`,
      name: `Hoofdstuk ${grade}.${termIndex + 4} · ${term[0]}`,
      unit: {
        title: term[0],
        text: firstChapter.text,
        terms: [term],
        question: `Wat betekent “${term[0]}”?`,
        answer: term[1]
      }
    });
  });
  addOptions(chapterSelect, availableChapters.map(({ id, name }) => ({ id, name })));
  addOptions(sectionSelect, [
    { id: 'words', name: 'Begrippenlijst' },
    { id: 'reading', name: 'Uitleg en opdracht' },
    { id: 'quiz', name: 'Oefentoets' },
    { id: 'practice', name: 'Zelf oefenen' }
  ]);
  const saved = readPreferences();
  const sameRoute = saved.subject === subjectSelect.value && saved.level === levelSelect.value && saved.schoolClass === classSelect.value;
  if (sameRoute && availableChapters.some((chapter) => chapter.id === saved.chapter)) chapterSelect.value = saved.chapter;
  if (sameRoute && ['words', 'reading', 'quiz', 'practice'].includes(saved.section)) sectionSelect.value = saved.section;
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
  const selectedChapter = availableChapters.find((chapter) => chapter.id === chapterSelect.value) || availableChapters[0];
  unit = selectedChapter?.unit;
  if (!unit) return;
  wordIndex = 0;
  quizIndex = 0;
  exerciseIndex = 0;
  exerciseCorrect = 0;
  lessonKicker.textContent = `${level.name} · klas ${schoolClass} · ${subject.name} · ${methodSelect.options[methodSelect.selectedIndex]?.textContent || ''}`;
  lessonTitle.textContent = unit.title;
  lessonCount.textContent = `Klas ${schoolClass} · hoofdstuk ${chapterSelect.selectedIndex + 1} van ${chapterSelect.options.length}`;
  const levelNotes = {
    'vmbo-basis': 'Je krijgt korte uitleg en oefent stap voor stap.',
    'vmbo-kader': 'Je oefent de kern en past die toe in een voorbeeld.',
    'vmbo-gemengd': 'Je oefent de kern en legt verbanden tussen begrippen.',
    'vmbo-theoretisch': 'Je oefent met uitleg, verbanden en toepassingen.',
    havo: 'Je oefent met toepassen en uitleggen waarom iets zo werkt.',
    vwo: 'Je oefent met toepassen, verbanden en zelfstandig redeneren.'
  };
  lessonLevelNote.textContent = levelNotes[level.id];
  document.querySelector('#reading-text').textContent = unit.text;
  document.querySelector('#reading-question').textContent = unit.question;
  document.querySelector('#reading-answer').textContent = unit.answer;
  document.querySelector('#reading-answer').hidden = true;
  document.querySelector('#reveal-reading').textContent = 'Toon voorbeeldantwoord';
  showWord();
  showQuestion();
  showExercise();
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

function showExercise() {
  const prompt = document.querySelector('#exercise-prompt');
  const form = document.querySelector('#exercise-form');
  const summary = document.querySelector('#exercise-summary');
  const nextButton = document.querySelector('#next-exercise');
  const feedback = document.querySelector('#exercise-feedback');
  const input = document.querySelector('#exercise-answer');
  summary.hidden = true;
  form.hidden = false;
  nextButton.hidden = true;
  feedback.textContent = '';
  input.disabled = false;
  input.value = '';
  if (exerciseIndex >= unit.terms.length) {
    form.hidden = true;
    summary.hidden = false;
    document.querySelector('#exercise-progress').textContent = 'Oefening afgerond';
    document.querySelector('#exercise-result').textContent = `Je had ${exerciseCorrect} van de ${unit.terms.length} antwoorden goed.`;
    return;
  }
  const term = unit.terms[exerciseIndex];
  document.querySelector('#exercise-progress').textContent = `Opdracht ${exerciseIndex + 1} van ${unit.terms.length}`;
  prompt.textContent = `Wat betekent “${term[0]}”?`;
}

function normalizeAnswer(value) {
  return value.trim().toLocaleLowerCase('nl').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ');
}

addOptions(levelSelect, library.levels);
addOptions(subjectSelect, library.subjects);
const savedRoute = readPreferences();
if (savedRoute.level && library.levels.some((item) => item.id === savedRoute.level)) levelSelect.value = savedRoute.level;
updateClasses();
if (savedRoute.schoolClass && Number(savedRoute.schoolClass) <= Number(classSelect.options.length)) classSelect.value = savedRoute.schoolClass;
if (savedRoute.subject && library.subjects.some((item) => item.id === savedRoute.subject)) subjectSelect.value = savedRoute.subject;
updateMethods();
renderLesson();
levelSelect.addEventListener('change', () => { updateClasses(); savePreferences(); });
classSelect.addEventListener('change', () => { updateChapters(); savePreferences(); });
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
document.querySelector('#exercise-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const term = unit.terms[exerciseIndex];
  const isCorrect = normalizeAnswer(document.querySelector('#exercise-answer').value) === normalizeAnswer(term[1]);
  if (isCorrect) exerciseCorrect += 1;
  document.querySelector('#exercise-answer').disabled = true;
  document.querySelector('#exercise-feedback').textContent = isCorrect ? 'Goed gedaan, dat klopt!' : `Het voorbeeldantwoord is: ${term[1]}`;
  document.querySelector('#next-exercise').hidden = false;
});
document.querySelector('#next-exercise').addEventListener('click', () => { exerciseIndex += 1; showExercise(); });
document.querySelector('#restart-exercises').addEventListener('click', () => { exerciseIndex = 0; exerciseCorrect = 0; showExercise(); });
document.querySelectorAll('.lesson-tab').forEach((tab) => tab.addEventListener('click', () => {
  sectionSelect.value = tab.dataset.panel;
  activatePanel(tab.dataset.panel);
  savePreferences();
}));

