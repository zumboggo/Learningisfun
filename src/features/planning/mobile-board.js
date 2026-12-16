// The mobile outline uses the editor's existing card buttons, slots and actions.
const phoneBoard = matchMedia('(max-width: 760px)');
const foldedColumns = new Map();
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
