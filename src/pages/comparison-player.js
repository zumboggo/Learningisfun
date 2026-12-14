// This bridge runs in an opaque, script-only iframe inside each archived player.
// Only the parent can drive it. Browser storage is unavailable in this sandbox.
(() => {
  const channel = 'supporting-documents-comparison';
  let observed;
  let lastReport = '';
  const observer = new MutationObserver(report);
  function report() {
    const intro = document.querySelector('.story-disclaimer');
    const dialogue = document.querySelector('.story-dialogue');
    const target = dialogue || intro;
    if (!target) return;
    if (observed !== target) {
      observed = target;
      observer.disconnect();
      observer.observe(target, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled']});
      // When the reader accepts the notice React replaces the entire intro.
      if (intro) observer.observe(document.body, {childList: true, subtree: true});
    }
    const choiceContext = dialogue?.querySelector('.cinema-choice-context');
    const options = [...(dialogue?.querySelectorAll('button[data-choice]') || [])];
    const next = dialogue?.querySelector('button[data-next]');
    const state = {
      mode: intro ? 'intro' : options.length ? 'choice' : next ? 'line' : 'end',
      speaker: (choiceContext?.querySelector('strong') || dialogue?.querySelector(':scope > strong'))?.textContent || '',
      text: (intro?.querySelector('h2 + p') || choiceContext?.querySelector('span') || dialogue?.querySelector(':scope > p'))?.textContent || '',
      choices: options.map(button => ({id: button.dataset.choice, label: button.querySelector('span')?.textContent || '', enabled: !button.disabled})),
      ready: intro ? true : options.length ? options.some(button => !button.disabled) : next ? !next.disabled : true,
    };
    const signature = JSON.stringify(state);
    if (signature === lastReport) return;
    lastReport = signature;
    window.parent.postMessage({channel, state}, '*');
  }
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.data?.channel !== channel) return;
    const {action, choice} = event.data;
    if (action === 'state') {lastReport = ''; report();}
    if (action === 'start') document.querySelector('.story-disclaimer button')?.click();
    if (action === 'next') document.querySelector('.story-dialogue button[data-next]')?.click();
    if (action === 'choice') [...document.querySelectorAll('button[data-choice]')].find(button => button.dataset.choice === choice)?.click();
    if (action === 'back') document.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}));
  });
  observer.observe(document.body, {childList: true, subtree: true});
  report();
})();
