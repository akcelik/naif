/**
 * The head of one component on a page of several — a bâb, a chapter of the
 * book (decision K-12). In the text column: a cetvel mark and the spec
 * section as a label, the name, one paragraph. In the margin, the hâşiye:
 * the measures and tokens, as notes (`.component__notes` with `.nf-note`s).
 * Figures and the künye then take the whole width. Shared by every section.
 *
 *   <section class="component" id="button" aria-labelledby="button-h">
 *     <div class="component__label nf-cetvel">§7 · Button</div>
 *     <h2 id="button-h" class="component__title">Button</h2>
 *     <p class="component__lead">…</p>
 *     <div class="component__notes"><p class="nf-note"><b>Ölçü</b>…</p></div>
 *     <app-demo …>
 *   </section>
 */
export const SECTION_STYLES = `
  .component {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 3fr);
    /* Label, title, lead; a long hâşiye's extra height goes under the lead,
       never between the title and its paragraph. */
    grid-template-rows: auto auto 1fr;
    column-gap: clamp(40px, 5vw, 80px);
    padding-top: 136px;
  }
  /* Each rule names its child, so the children's own placement wins over
     this one under emulated encapsulation. */
  .component > * {
    grid-column: 1 / -1;
    min-width: 0;
  }
  .component > .component__label {
    grid-column: 1;
    grid-row: 1;
    font: var(--nf-type-label);
    letter-spacing: var(--nf-type-label-tracking);
    text-transform: uppercase;
    color: var(--nf-text-tertiary);
  }
  .component > .component__title {
    grid-column: 1;
    grid-row: 2;
    margin: 14px 0 0;
    font: var(--nf-type-section);
    font-weight: 500;
    letter-spacing: var(--nf-type-section-tracking);
  }
  .component > .component__lead {
    grid-column: 1;
    grid-row: 3;
    max-width: 64ch;
    margin: 12px 0 0;
    color: var(--nf-text-secondary);
  }
  .component > .component__notes {
    grid-column: 2;
    grid-row: 1 / span 3;
    align-self: start;
  }
  /* A figure wider than a narrow page scrolls in a region of its own
     (WCAG 1.4.10), named and reachable by the keyboard; the padding keeps
     the focus halos inside it whole. */
  .figure-scroll {
    margin: -12px;
    padding: 12px;
    overflow-x: auto;
  }
  @media (max-width: 1080px) {
    .component {
      grid-template-columns: minmax(0, 1fr);
    }
    .component > .component__notes {
      grid-column: 1;
      grid-row: 4;
      margin-top: 28px;
    }
  }
`;
