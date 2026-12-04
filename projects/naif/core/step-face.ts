/**
 * The face of a step in a list of steps — the wizard's (K-38) and
 * `naif-steps`' (K-54), drawn once: its mark (a number in mono, or an icon)
 * in a 20 px column, its name, and a short line under the name. The step
 * open now is written in the first ink at 500 and carries the accent's 2 px
 * mark at its start, drawn by an element so a focus halo and the mark show
 * together (as the open tab's); forced colours give the mark the highlight.
 *
 * Classes: `naif-step` on the step, `naif-step__mark` (with `naif-step__num`
 * for a number), `naif-step__name`, `naif-step__line`; `naif-step--current`
 * and `naif-step--done` say where it stands.
 */
export const NAIF_STEP_STYLES = `
  .naif-step {
    position: relative;
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr);
    column-gap: 8px;
    padding-block: 8px;
    padding-inline: 14px 12px;
    color: var(--nf-text-secondary);
    font: var(--nf-type-body);
    letter-spacing: var(--nf-type-body-tracking);
    text-align: start;
  }
  [data-naif-density='compact'] .naif-step {
    padding-block: 6px;
  }
  .naif-step__mark {
    grid-row: 1;
    align-self: center;
    color: var(--nf-text-tertiary);
  }
  .naif-step__num {
    font: var(--nf-type-mono);
    letter-spacing: var(--nf-type-mono-tracking);
  }
  .naif-step--done .naif-step__mark {
    color: var(--nf-text-secondary);
  }
  .naif-step__name {
    grid-column: 2;
    grid-row: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .naif-step__line {
    grid-column: 2;
    min-width: 0;
    font: var(--nf-type-meta);
    letter-spacing: var(--nf-type-meta-tracking);
    color: var(--nf-text-tertiary);
  }
  .naif-step--current {
    color: var(--nf-text-primary);
    font-weight: 500;
  }
  .naif-step--current::before {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: var(--nf-mark);
    background: var(--nf-accent);
  }
  .naif-step--current .naif-step__num {
    color: var(--nf-text-primary);
  }
  @media (forced-colors: active) {
    .naif-step--current::before {
      forced-color-adjust: none;
      background: Highlight;
    }
  }
`;
