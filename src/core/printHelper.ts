/**
 * Triggers native browser printing while enforcing light colors during print.
 * Detects sandboxed iframe restrictions (where window.print() is ignored without firing beforeprint)
 * and runs onPrintBlocked() automatically so the user still receives a printable document.
 */
export function triggerSmartPrint(onPrintBlocked?: () => void): void {
  const root = document.documentElement;
  const hadDark = root.classList.contains('dark');
  let beforePrintFired = false;

  const restoreDark = () => {
    if (hadDark) {
      root.classList.add('dark');
    }
  };

  const handleBeforePrint = () => {
    beforePrintFired = true;
  };

  const handleAfterPrint = () => {
    window.removeEventListener('beforeprint', handleBeforePrint);
    window.removeEventListener('afterprint', handleAfterPrint);
    restoreDark();
  };

  window.addEventListener('beforeprint', handleBeforePrint);
  window.addEventListener('afterprint', handleAfterPrint);

  if (hadDark) {
    root.classList.remove('dark');
  }

  window.requestAnimationFrame(() => {
    try {
      window.print();
    } catch {
      // Fall through to blocked handler
    }

    window.setTimeout(() => {
      if (!beforePrintFired) {
        window.removeEventListener('beforeprint', handleBeforePrint);
        window.removeEventListener('afterprint', handleAfterPrint);
        restoreDark();
        onPrintBlocked?.();
      }
    }, 150);
  });
}
