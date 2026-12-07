import type { OutputEmitterRef, OutputRefSubscription } from '@angular/core';

/** Whether anyone listens to an output, read at each check. */
export interface NaifHeard {
  readonly observed: boolean;
}

/**
 * Counts who listens to an `output()`: a Retry nobody hears is not drawn
 * (K-73). The output stays an `OutputEmitterRef` — its public type and
 * `emit()` do not change — and only its public `subscribe` is wrapped, so a
 * template's `(retry)` and a programmatic subscriber both count, and an
 * unsubscribed one stops counting. Wrap the output where it is declared:
 * listeners are bound after the field initialisers and before the first
 * check.
 */
export function naifHeard<T>(ref: OutputEmitterRef<T>): NaifHeard {
  let listening = 0;
  const subscribe = ref.subscribe.bind(ref);
  ref.subscribe = (callback: (value: T) => void): OutputRefSubscription => {
    const subscription = subscribe(callback);
    listening++;
    let open = true;
    return {
      unsubscribe: () => {
        if (open) {
          open = false;
          listening--;
        }
        subscription.unsubscribe();
      },
    };
  };
  return {
    get observed() {
      return listening > 0;
    },
  };
}
