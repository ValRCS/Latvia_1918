// Playing with the keyboard: a number moves to an answer, Enter takes it. A number alone decides nothing.

/** sheet() is the open dialog. goOn() says whether its only button merely goes on. */
export const keys = ({ sheet, goOn }) => (e) => {
  const d = sheet();
  if (!d?.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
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
