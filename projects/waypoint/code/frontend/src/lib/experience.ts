const KEY = 'learnstuff-has-sessions';

/** Remembers on this device that the person has logged a session, so screens can stop treating them as a newcomer. */
export function rememberStarted(started: boolean): void {
  try {
    if (started) localStorage.setItem(KEY, '1');
  } catch {
    // storage blocked: newcomers' simplifications just apply a little longer
  }
}

export function hasStarted(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
