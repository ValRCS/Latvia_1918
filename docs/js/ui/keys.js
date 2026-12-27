// Playing with the keyboard: a number moves to an answer, Enter takes it. A number alone decides nothing.

/** sheet() is the open dialog. goOn() says whether its only button merely goes on. swap() changes the language: the key L, anywhere. */
export const keys = ({ sheet, goOn, swap = () => {} }) => (e) => {
  const d = sheet();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['SELECT', 'TEXTAREA'].includes(e.target?.tagName) || (e.target?.tagName === 'INPUT' && !['radio', 'range'].includes(e.target.type))) return;
  if (/^l$/i.test(e.key)) { e.preventDefault(); swap(); return; }
  if (!d?.open || e.target?.tagName === 'INPUT') return;
  if (/^[1-9]$/.test(e.key)) {
    const answer = d.querySelectorAll('.options > button')[Number(e.key) - 1];
    if (!answer || answer.disabled) return;
    e.preventDefault();
    answer.focus();
    answer.scrollIntoView?.({ block: 'nearest' });
  } else if (e.key === 'Enter' && goOn() && (e.target === d || e.target?.tagName === 'BODY')) {
    const next = d.querySelector('.sheet-actions .primary');
    if (!next) return;
    e.preventDefault();
    next.click();
  }
};
