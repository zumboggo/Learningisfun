// The mobile outline uses the editor's existing card buttons, slots and actions.
const phoneBoard = matchMedia('(max-width: 760px)');
const foldedColumns = new Map();
const foldedTodoBoards = new Set();
const movedActions = ['print-board','refresh-planner','help-toggle','cloud-status','count'].map(id => {
  const node = document.getElementById(id);
  const marker = document.createComment(id);
  node.before(marker);
  return { node, marker };
});

function outlineButton(label, text, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.textContent = text;
  button.onclick = action;
  return button;
}

window.phoneTodoHeading = heading => {
  if (!phoneBoard.matches) return;
  const title = document.createElement('span');
  title.textContent = heading.textContent;
  title.className = 'todo-print-title';
  const toggle = outlineButton('To-Do', title.textContent, () => {
    if (foldedTodoBoards.has(currentId)) foldedTodoBoards.delete(currentId);
    else foldedTodoBoards.add(currentId);
    renderTodos();
    $('#todo-list .column-disclosure').focus({preventScroll: true});
  });
  toggle.className = 'column-disclosure';
  toggle.setAttribute('aria-expanded', String(!foldedTodoBoards.has(currentId)));
  heading.parentElement.classList.toggle('todos-folded', foldedTodoBoards.has(currentId));
  heading.replaceChildren(title, toggle);
  heading.append(outlineButton('Add to-do', '+', () => {
    foldedTodoBoards.delete(currentId);
    const lines = state.notes[0].split('\n');
    if (lines.at(-1).trim()) {
      state.notes[0] += '\n';
      state.todoIds.push(newId());
      state.todoChecked.push(false);
      state.todoLinks.push(null);
      save();
    }
    renderTodos(state.notes[0].split('\n').length - 1);
  }));
};

window.phoneTodoMove = (grip, index) => {
  if (!phoneBoard.matches) return;
  grip.setAttribute('aria-label', 'Move task ' + (index + 1));
  grip.onclick = () => {
    if (grip.dataset.dragEnded) { delete grip.dataset.dragEnded; return; }
    if (!state.notes[0].split('\n')[index]?.trim()) return;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Move task');
    const label = document.createElement('label');
    label.textContent = 'Move task to ';
    const target = document.createElement('select');
    state.notes[0].split('\n').forEach((_, i) => {
      target.add(new Option('To-Do · position ' + (i + 1), 'todo-' + i));
    });
    target.value = 'todo-' + index;
    state.rows.slice(0, state.rowCount).forEach((name, row) => {
      const slot = visibleSlots().find(i => Math.floor(i / 10) === row && !state.cards[i].trim());
      if (slot !== undefined) target.add(new Option(name || 'Column ' + (row + 1), String(slot)));
    });
    label.append(target);
    dialog.append(label, outlineButton('Move task', 'Move', () => {
      dialog.close();
      if (target.value.startsWith('todo-')) moveTodo(index, Number(target.value.slice(5)));
      else moveTodoToCard(index, Number(target.value));
    }), outlineButton('Cancel', 'Cancel', () => dialog.close()));
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  };
};

function cardToTodo(slot, before) {
  const text = state.cards[slot];
  if (!text.trim()) return false;
  if (/[\r\n]/.test(text)) {
    toast('A to-do fits on one line. Shorten the card first or move it to another column.');
    return false;
  }
  const previous = structuredClone(state);
  const lines = state.notes[0].split('\n');
  let index = before ?? lines.length;
  if (!lines.at(-1) && index === lines.length) {
    index--;
    lines.pop();
    state.todoIds.pop(); state.todoChecked.pop(); state.todoLinks.pop();
  }
  lines.splice(index, 0, text);
  state.todoIds.splice(index, 0, state.cardLinks[slot] || newId());
  state.todoLinks.splice(index, 0, state.cardLinks[slot]);
  state.todoChecked.splice(index, 0, state.cardDone[slot]);
  state.notes[0] = lines.join('\n');
  state.cards[slot] = ''; state.cardLinks[slot] = null; state.cardDone[slot] = false;
  if (!save()) {
    state = previous;
    library.boards.find(board => board.id === currentId).data = state;
    toast('Could not save this move.');
    return false;
  }
  render();
  return true;
}

const moveToTodo = outlineButton('Move card to To-Do', 'Move to To-Do', () => {
  if (cardToTodo(active)) $('#editor').close();
});
moveToTodo.className = 'phone-move-to-todo';
$('#move-controls').append(moveToTodo);

// Drag the handle, leaving the card body available for scrolling and editing.
// Dropping on a header uses its first empty slot; populated cards swap slots.
function addCardHandle(card) {
  const handle = document.createElement('span');
  handle.className = 'phone-card-grip';
  handle.textContent = '⠿';
  handle.setAttribute('aria-hidden', 'true');
  card.prepend(handle);
  card.draggable = false;
  let destination = null;
  const clear = () => {
    destination?.classList.remove('todo-drop-target');
    destination = null;
  };
  handle.onpointerdown = event => {
    if (event.button !== 0) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
  };
  handle.onpointermove = event => {
    if (!handle.hasPointerCapture(event.pointerId)) return;
    clear();
    if (event.clientY < 48) window.scrollBy(0, -16);
    else if (event.clientY > innerHeight - 48) window.scrollBy(0, 16);
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    destination = hit?.closest('.card, .outline-head, .todo-row, .todo-heading');
    destination?.classList.add('todo-drop-target');
  };
  handle.onpointerup = () => {
    const target = destination?.matches('.outline-head')
      ? destination.parentElement.querySelector('.card.empty') : destination;
    clear();
    if (target?.closest('#todo-list')) {
      cardToTodo(Number(card.dataset.slot), target.dataset.todo === undefined ? undefined : Number(target.dataset.todo));
    } else if (target && target !== card) {
      swapCards(Number(card.dataset.slot), Number(target.dataset.slot));
    }
  };
  handle.onpointercancel = clear;
  handle.onlostpointercapture = clear;
  handle.onclick = event => { event.stopPropagation(); openCard(Number(card.dataset.slot)); $('#move').click(); };
}

function refreshOutline() {
  if (!phoneBoard.matches) return;
  const board = $('#board');
  let folds = foldedColumns.get(currentId);
  if (!folds) foldedColumns.set(currentId, folds = new Map());
  const rows = Array.from(board.querySelectorAll('.row'));
  const spare = [];
  for (const [index, row] of rows.entries()) {
    const nameInput = row.querySelector('.row-label textarea');
    const name = () => nameInput.value.trim() || 'Column ' + (index + 1);
    const emptySlot = row.querySelector('.card.empty');
    const hasCards = !!row.querySelector('.card:not(.empty)');
    const isSpare = !hasCards && !nameInput.value.trim() && index !== 0;
    if (isSpare) spare.push(row);
    row.classList.toggle('spare-column', isSpare);
    const header = document.createElement('div');
    header.className = 'outline-head';
    const toggle = outlineButton(name(), name(), () => {
      folds.set(index, !row.classList.contains('folded-column'));
      refreshFold();
    });
    toggle.className = 'column-disclosure';
    function refreshFold() {
      const folded = folds.get(index) ?? !hasCards;
      row.classList.toggle('folded-column', folded);
      toggle.setAttribute('aria-expanded', String(!folded));
    }
    refreshFold();
    header.append(toggle);
    if (emptySlot) {
      const add = outlineButton('Add card to ' + name(), '+', () => {
        folds.set(index, false);
        refreshFold();
        emptySlot.click();
      });
      header.append(add);
    }
    const tools = outlineButton('Column options for ' + name(), '⋯', () => {
      const opened = row.classList.toggle('show-column-tools');
      tools.setAttribute('aria-expanded', String(opened));
      if (opened) nameInput.focus();
    });
    tools.setAttribute('aria-expanded', 'false');
    header.append(tools);
    nameInput.addEventListener('input', () => {
      toggle.textContent = name();
      toggle.setAttribute('aria-label', name());
      if (nameInput.value.trim()) row.classList.remove('spare-column');
    });
    row.querySelectorAll('.card:not(.empty)').forEach(addCardHandle);
    row.prepend(header);
  }
  if (spare.length) {
    const button = outlineButton('Unused columns', '', () => {
      board.classList.toggle('show-spare');
      update();
    });
    const update = () => {
      const open = board.classList.contains('show-spare');
      button.textContent = (open ? 'Hide unused columns' : 'Show unused columns') + ' (' + spare.length + ')';
      button.setAttribute('aria-expanded', String(open));
    };
    update();
    button.className = 'unused-columns';
    board.append(button);
  }
}

const mobileTools = document.createElement('div');
mobileTools.className = 'option-group phone-board-tools';
const rename = outlineButton('Rename board', 'Rename board', () => {
  $('#options-toggle').click();
  document.body.classList.add('renaming-board');
  $('#title').focus();
  $('#title').select();
});
mobileTools.append(rename);
$('#planning-options').prepend(mobileTools);
$('#title').addEventListener('blur', () => document.body.classList.remove('renaming-board'));

function setBoardLayout() {
  const phone = phoneBoard.matches;
  const options = $('#options-toggle');
  document.body.classList.toggle('phone-board', phone);
  options.setAttribute('aria-label', 'Board options');
  options.textContent = phone ? '⋯' : 'Options ⌄';
  for (const {node, marker} of movedActions) {
    if (phone) mobileTools.append(node);
    else marker.after(node);
  }
  mobileTools.hidden = !phone;
  render();
}
window.renderPhoneColumns = refreshOutline;
phoneBoard.addEventListener('change', setBoardLayout);
setBoardLayout();
