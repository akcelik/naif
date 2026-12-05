/**
 * A control that stands outside a `naif-field` (UIStruct's controls carry
 * their own box, K-61) draws the field's plate on its own host: the same
 * height, padding, tones and quiet ink, in the same order of states —
 * focus over error over hover; unavailable before all (K-8). The host is
 * `naif-alone`; `data-naif-size` sets its height. Shared by the field
 * controls that may stand alone; a control adds what is its own.
 */
export const NAIF_PLATE_STYLES = `
  .naif-alone {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--naif-field-h, var(--naif-control-h, var(--nf-control-m)));
    margin: 0;
    padding: 0 10px;
    border: 0;
    border-radius: 0;
    background: var(--nf-fill-plate);
    color: var(--nf-text-primary);
    font: var(--nf-type-body);
    letter-spacing: var(--nf-type-body-tracking);
    transition: background-color var(--nf-motion-hover);
    --naif-field-quiet: var(--nf-text-tertiary);
  }
  .naif-alone[data-naif-size='sm'] {
    --naif-field-h: var(--nf-control-s);
  }
  .naif-alone[data-naif-size='md'] {
    --naif-field-h: var(--nf-control-m);
  }
  .naif-alone[data-naif-size='lg'] {
    --naif-field-h: var(--nf-control-l);
  }
  .naif-alone:is(:hover, [data-naif-state~='hover']) {
    background: var(--nf-fill-plate-hover);
    --naif-field-quiet: var(--nf-text-secondary);
  }
  .naif-alone:is([aria-invalid='true'], :has([aria-invalid='true'])) {
    background: var(--nf-fill-critical-quiet);
    --naif-field-quiet: var(--nf-text-tertiary);
  }
  .naif-alone:is(:focus-within, [data-naif-state~='focus']) {
    background: var(--nf-fill-accent-plate-hover);
    --naif-field-quiet: var(--nf-text-secondary);
  }
  .naif-alone:is(:disabled, .naif-alone--off) {
    background: var(--nf-fill-plate);
    color: var(--nf-text-disabled);
    --naif-field-quiet: var(--nf-text-disabled);
  }
  /* Forced colours paint every plate the canvas: there, and only there,
     the plate keeps an edge, and focus takes the highlight. */
  @media (forced-colors: active) {
    .naif-alone {
      border: 1px solid CanvasText;
    }
    .naif-alone:is(:focus-within, [data-naif-state~='focus']) {
      outline: 1px solid Highlight;
      outline-offset: 2px;
    }
    .naif-alone:is(:disabled, .naif-alone--off) {
      border-color: GrayText;
    }
  }
`;
