const storageKey = 'todo-list.tasks.v1';
const form = document.querySelector('#task-form');
const input = document.querySelector('#task-input');
const filters = document.querySelector('#task-filters');
const list = document.querySelector('#task-list');
const template = document.querySelector('#task-template');
const emptyState = document.querySelector('#empty-state');
const emptyText = document.querySelector('#empty-text');
const progressText = document.querySelector('#progress-text');
const progressBar = document.querySelector('#progress-bar');
const storageNote = document.querySelector('#storage-note');

const emptyMessages = {
  all: 'Список пока пуст',
  active: 'Нет активных задач',
  completed: 'Нет выполненных задач',
};

let filter = 'all';
let tasks = loadTasks();

function showStorageStatus(available) {
  storageNote.toggleAttribute('data-error', !available);
  storageNote.textContent = available
    ? 'Задачи сохраняются в этом браузере.'
    : 'Браузер не смог сохранить задачи. Изменения могут пропасть после обновления.';
}

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(saved)
      ? saved.filter((task) => typeof task?.title === 'string' && typeof task.done === 'boolean')
      : [];
  } catch {
    showStorageStatus(false);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    if (storageNote.hasAttribute('data-error')) showStorageStatus(true);
  } catch {
    showStorageStatus(false);
  }
}

function isVisible(task) {
  return filter === 'all' || task.done === (filter === 'completed');
}

function updateProgress() {
  const completed = tasks.filter((task) => task.done).length;
  progressText.textContent = `${completed} из ${tasks.length} выполнено`;
  progressBar.value = tasks.length ? (completed / tasks.length) * 100 : 0;
}

function renderTask(task, position) {
  const row = template.content.firstElementChild.cloneNode(true);
  const checkbox = row.querySelector('.task-checkbox');
  const deleteButton = row.querySelector('.delete-button');

  row.querySelector('.task-title').textContent = task.title;
  checkbox.checked = task.done;
  deleteButton.setAttribute('aria-label', `Удалить задачу: ${task.title}`);

  checkbox.addEventListener('change', () => {
    task.done = checkbox.checked;
    saveTasks();
    if (isVisible(task)) {
      updateProgress();
    } else {
      render();
      focusAfterRemoval(position, '.task-checkbox');
    }
  });

  deleteButton.addEventListener('click', () => {
    tasks = tasks.filter((item) => item !== task);
    saveTasks();
    render();
    focusAfterRemoval(position, '.delete-button');
  });

  return row;
}

function focusAfterRemoval(position, selector) {
  const nextRow = list.children[position] ?? list.lastElementChild;
  (nextRow?.querySelector(selector) ?? input).focus();
}

function render() {
  const visibleTasks = tasks.filter(isVisible);
  list.replaceChildren(...visibleTasks.map(renderTask));
  emptyState.hidden = visibleTasks.length > 0;
  emptyText.textContent = emptyMessages[filter];

  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }

  updateProgress();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = input.value.trim();

  if (!title) {
    input.setCustomValidity('Введите название задачи.');
    input.reportValidity();
    return;
  }

  tasks.unshift({ title, done: false });
  if (filter === 'completed') filter = 'all';
  saveTasks();
  form.reset();
  render();
  input.focus();
});

input.addEventListener('input', () => input.setCustomValidity(''));

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button || button.dataset.filter === filter) return;
  filter = button.dataset.filter;
  render();
});

render();
