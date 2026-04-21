// ebuddy mini CLI
//
// A 1-line slash-command input. Main window calls createCli(...) once at
// startup, binding the existing #cli-input <input>. Callers pass:
//
//   onCommand(name, arg)  — invoked on Enter. `name` is lowercased
//                           first token (without leading slash). `arg`
//                           is everything after it, trimmed (single
//                           string so /name and /say keep spaces).
//   onExit()              — invoked on Escape or empty Enter.
//
// Handles its own up/down history (last 20 submissions) so the user
// can redo the last command quickly. Completely passive about display
// state — main.js decides whether the cli element is visible.

const MAX_HISTORY = 20;

export function createCli({ inputEl, onCommand, onExit }) {
  if (!inputEl) throw new Error('createCli: inputEl is required');

  const history = [];
  let cursor = -1; // -1 means "at the bottom, nothing selected"

  function pushHistory(line) {
    if (!line) return;
    // De-dup: don't repeat the same command back-to-back.
    if (history[history.length - 1] === line) return;
    history.push(line);
    if (history.length > MAX_HISTORY) history.shift();
  }

  function reset() {
    inputEl.value = '';
    cursor = -1;
  }

  function open() {
    reset();
    // Put the focus at end-of-frame so the slash keydown that opened us
    // doesn't land as input text. requestAnimationFrame gives layout a
    // chance to make the element visible first.
    requestAnimationFrame(() => {
      inputEl.focus();
    });
  }

  function close() {
    reset();
    inputEl.blur();
  }

  function isOpen() {
    return document.activeElement === inputEl;
  }

  function parse(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    // Tolerate users who forget the leading slash.
    const body = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
    const space = body.indexOf(' ');
    if (space < 0) return { name: body.toLowerCase(), arg: '' };
    return {
      name: body.slice(0, space).toLowerCase(),
      arg: body.slice(space + 1).trim(),
    };
  }

  inputEl.addEventListener('keydown', (event) => {
    // Stop these keys from bubbling to the document handler, which
    // would otherwise toggle species on `[` / `]` or trigger the Cmd+,
    // settings open while the user is typing.
    if (event.key === 'Enter') {
      event.preventDefault();
      const parsed = parse(inputEl.value);
      if (!parsed) {
        onExit?.();
        return;
      }
      pushHistory(inputEl.value.trim());
      reset();
      onCommand?.(parsed.name, parsed.arg);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onExit?.();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      if (cursor === -1) cursor = history.length - 1;
      else if (cursor > 0) cursor -= 1;
      inputEl.value = history[cursor] ?? '';
      // Move caret to end.
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (cursor === -1) return;
      cursor += 1;
      if (cursor >= history.length) {
        cursor = -1;
        inputEl.value = '';
      } else {
        inputEl.value = history[cursor] ?? '';
      }
      return;
    }
  });

  return { open, close, isOpen };
}
