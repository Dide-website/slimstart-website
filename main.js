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

function showDailyTip() {
  const dailyTip = document.querySelector('#daily-tip');
  const tipCards = Array.from(document.querySelectorAll('.learning-card'));
  if (!dailyTip || tipCards.length === 0) return;

  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const firstTipDay = Date.UTC(2026, 0, 1);
  const daysSinceStart = Math.floor((today - firstTipDay) / 86400000);
  const tipIndex = ((daysSinceStart % tipCards.length) + tipCards.length) % tipCards.length;
  const tip = tipCards[tipIndex];

  document.querySelector('#daily-tip-title').textContent = tip.querySelector('h3').textContent;
  document.querySelector('#daily-tip-description').textContent = tip.querySelector(':scope > p').textContent;
  document.querySelector('#daily-tip-example').textContent = tip.querySelector('.tip-example p').textContent;
  document.querySelector('#daily-tip-date').textContent = now.toLocaleDateString('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
}

showDailyTip();

const taskForm = document.querySelector('#task-form');
const taskList = document.querySelector('#task-list');
const emptyState = document.querySelector('#empty-state');
const taskDate = document.querySelector('#task-date');
const taskTime = document.querySelector('#task-time');
const plannerNote = document.querySelector('#planner-note');
const notificationButton = document.querySelector('#notification-button');
const storageKey = 'slimstart-weekplan';
let tasks = readTasks();
const reminderTimers = new Map();

function readTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    plannerNote.textContent = 'Je taken worden op dit apparaat bewaard.';
  } catch {
    plannerNote.textContent = 'Opslaan lukt niet in deze browser.';
  }
}

function reminderDate(task) {
  return new Date(`${task.date}T${task.time || '16:00'}:00`);
}

function showReminder(task) {
  if (task.done) return;
  const text = `Tijd om te leren: ${task.title}`;
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification('SlimStart', { body: text });
    } catch {
      plannerNote.textContent = text;
    }
  }
  plannerNote.textContent = text;
  plannerNote.classList.add('reminder-active');
}

function scheduleReminder(task) {
  if (task.done || reminderTimers.has(task.id)) return;
  const wait = reminderDate(task).getTime() - Date.now();
  if (wait <= 0) return;
  const maxWait = 2147480000;
  const timer = window.setTimeout(() => {
    reminderTimers.delete(task.id);
    if (reminderDate(task).getTime() > Date.now()) {
      scheduleReminder(task);
    } else {
      showReminder(task);
    }
  }, Math.min(wait, maxWait));
  reminderTimers.set(task.id, timer);
}

function renderTasks() {
  taskList.replaceChildren();
  emptyState.hidden = tasks.length > 0;
  tasks.sort((a, b) => reminderDate(a) - reminderDate(b));

  tasks.forEach((task) => {
    scheduleReminder(task);
    const item = document.createElement('li');
    item.className = `task-item${task.done ? ' is-done' : ''}`;

    const label = document.createElement('label');
    label.className = 'task-check';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', `Taak klaar: ${task.title}`);
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked;
      if (task.done && reminderTimers.has(task.id)) {
        window.clearTimeout(reminderTimers.get(task.id));
        reminderTimers.delete(task.id);
      }
      saveTasks();
      renderTasks();
    });
    const title = document.createElement('span');
    title.textContent = task.title;
    label.append(checkbox, title);

    const date = document.createElement('time');
    date.dateTime = `${task.date}T${task.time || '16:00'}`;
    date.textContent = `${new Date(`${task.date}T12:00:00`).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })} · ${task.time || '16:00'}`;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-task';
    remove.textContent = 'Verwijder';
    remove.setAttribute('aria-label', `Verwijder taak: ${task.title}`);
    remove.addEventListener('click', () => {
      if (reminderTimers.has(task.id)) window.clearTimeout(reminderTimers.get(task.id));
      reminderTimers.delete(task.id);
      tasks = tasks.filter((entry) => entry.id !== task.id);
      saveTasks();
      renderTasks();
    });

    item.append(label, date, remove);
    taskList.append(item);
  });
}

const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
taskDate.value = today.toISOString().slice(0, 10);
taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(taskForm);
  tasks.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, title: formData.get('title').trim(), date: formData.get('date'), time: formData.get('time'), done: false });
  saveTasks();
  renderTasks();
  taskForm.reset();
  taskDate.value = today.toISOString().slice(0, 10);
  taskTime.value = '16:00';
  document.querySelector('#task-title').focus();
});

notificationButton.addEventListener('click', async () => {
  if (!('Notification' in window)) {
    plannerNote.textContent = 'Deze browser ondersteunt geen meldingen. Laat SlimStart open om de herinnering op de pagina te zien.';
    return;
  }
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      plannerNote.textContent = 'Meldingen staan aan. SlimStart moet open blijven voor herinneringen.';
      notificationButton.textContent = 'Meldingen staan aan';
    } else {
      plannerNote.textContent = 'Meldingen zijn niet toegestaan. Laat SlimStart open om herinneringen op de pagina te zien.';
    }
  } catch {
    plannerNote.textContent = 'Je browser kan hier geen meldingen aanzetten. Laat SlimStart open voor een herinnering op de pagina.';
  }
});

renderTasks();

const schoolForm = document.querySelector('#school-form');
const classField = document.querySelector('#school-class');
const levelField = document.querySelector('#school-level');
const subjectField = document.querySelector('#school-subject');
const addSubjectButton = document.querySelector('#add-subject');
const subjectsList = document.querySelector('#selected-subjects');
const emptySubjects = document.querySelector('#empty-subjects');
const profileNote = document.querySelector('#profile-note');
const schoolStorageKey = 'slimstart-school-profile';
const subjectSlugs = {
  'Aardrijkskunde': 'aardrijkskunde', 'Arabisch': 'arabisch', 'Bedrijfseconomie': 'bedrijfseconomie',
  'Biologie': 'biologie', 'Brain skills': 'brain-skills', 'Chinees': 'chinees', 'Duits': 'duits',
  'Economie': 'economie', 'Engels': 'engels', 'Frans': 'frans', 'Fries': 'fries',
  'Geschiedenis': 'geschiedenis', 'Grieks': 'grieks', 'Italiaans': 'italiaans', 'Japans': 'japans',
  'Latijn': 'latijn', 'Maatschappijkunde': 'maatschappijkunde', 'Maatschappijwetenschappen': 'maatschappijwetenschappen',
  'Maatschappijleer': 'maatschappijleer', 'NaSk': 'nask', 'NaSk1': 'nask1', 'NaSk2': 'nask2',
  'Natuurkunde': 'natuurkunde', 'Nederlands': 'nederlands', 'Plannen en organiseren': 'plannen-en-organiseren',
  'Portugees': 'portugees', 'Russisch': 'russisch', 'Scheikunde': 'scheikunde', 'Spaans': 'spaans',
  'Turks': 'turks', 'Wiskunde': 'wiskunde', 'Wiskunde A': 'wiskunde-a', 'Wiskunde B': 'wiskunde-b'
};
let selectedSubjects = [];

function loadSchoolProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(schoolStorageKey) || 'null');
    if (!saved) return;
    classField.value = saved.class || '';
    levelField.value = saved.level || '';
    selectedSubjects = Array.isArray(saved.subjects) ? saved.subjects : (saved.subject ? [saved.subject] : []);
  } catch {
    profileNote.textContent = 'Je schoolkeuzes konden niet worden geladen.';
  }
}

function saveSchoolProfile(message = 'Je schoolkeuzes zijn bewaard op dit apparaat.') {
  try {
    localStorage.setItem(schoolStorageKey, JSON.stringify({
      class: classField.value,
      level: levelField.value,
      subjects: selectedSubjects
    }));
    profileNote.textContent = message;
  } catch {
    profileNote.textContent = 'Opslaan lukt niet in deze browser.';
  }
}

function renderSubjects() {
  subjectsList.replaceChildren();
  emptySubjects.hidden = selectedSubjects.length > 0;
  selectedSubjects.forEach((subject) => {
    const item = document.createElement('li');
    item.className = 'subject-choice';
    const name = document.createElement('span');
    name.textContent = subject;
    const link = document.createElement('a');
    link.href = `https://leren.jojoschool.nl/course/${subjectSlugs[subject]}/books`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Boeken op JoJoschool ↗';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-subject';
    remove.textContent = 'Verwijder';
    remove.setAttribute('aria-label', `Verwijder ${subject}`);
    remove.addEventListener('click', () => {
      selectedSubjects = selectedSubjects.filter((entry) => entry !== subject);
      saveSchoolProfile('Je vakken zijn bijgewerkt en bewaard.');
      renderSubjects();
    });
    item.append(name, link, remove);
    subjectsList.append(item);
  });
}

addSubjectButton.addEventListener('click', () => {
  const subject = subjectField.value;
  if (!subject) {
    profileNote.textContent = 'Kies eerst een vak.';
    subjectField.focus();
    return;
  }
  if (selectedSubjects.includes(subject)) {
    profileNote.textContent = `${subject} staat al in je lijst.`;
    return;
  }
  selectedSubjects.push(subject);
  selectedSubjects.sort((a, b) => a.localeCompare(b, 'nl'));
  saveSchoolProfile(`${subject} is toegevoegd. Je kunt nu nog een vak kiezen.`);
  subjectField.value = '';
  renderSubjects();
});

schoolForm.addEventListener('submit', (event) => {
  event.preventDefault();
  saveSchoolProfile('Je klas, niveau en vakken zijn bewaard op dit apparaat.');
});

loadSchoolProfile();
renderSubjects();

