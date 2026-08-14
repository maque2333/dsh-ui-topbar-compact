/**
 * dsh-ui-topbar-compact — client plugin.
 *
 * Reshapes the session top bar (`conversation.session.header` slot) of the
 * DSH web UI:
 *
 * 1. One-line layout — the title, the Chat/Trajectory view switcher, and the
 *    Session log download button share a single horizontal row.
 * 2. Pill toggle — the view tabs become a segmented pill sitting immediately
 *    left of the Session log button.
 * 3. Compact + subtler divider — less vertical padding and a faint hairline
 *    instead of the strong `border-l2` divider.
 *
 * All selectors are anchored on the slot system's stable `data-slot`
 * attributes (not on hashed CSS-module class names), and every color comes
 * from theme tokens, so light/dark and custom themes keep working.
 *
 * @module dsh-ui-topbar-compact/client
 */

/** Package-owned stylesheet, injected into <head> and removed on dispose. */
const CSS = `
  /* ---- One-line header: title | pill view switcher | Session log ---- */
  [data-slot="conversation.session.header"] header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 28px 6px 20px;
  }

  /* ---- Divider: faint l1 mix instead of the strong l2 hairline ---- */
  [data-slot="conversation.session.header"] header::after {
    background: color-mix(in srgb, var(--dsw-alias-border-l1) 40%, transparent);
  }

  /* ---- Title row joins the header flex line (display: contents) ---- */
  [data-slot="conversation.session.header"] header > div:first-child {
    display: contents;
  }

  /* ---- Utilities (Session log download) render after the pill ---- */
  [data-slot="conversation.session.header"] header > div:first-child > div:nth-child(2) {
    order: 2;
    margin-left: 0;
  }

  /* ---- View tabs -> segmented pill, between title and download ---- */
  [data-slot="conversation.session.header"] header > div:nth-child(2) {
    order: 1;
    flex: none;
    margin-top: 0;
    padding: 2px;
    gap: 2px;
    background: var(--dsw-alias-bg-layer-1);
    border: 1px solid var(--dsw-alias-border-l2);
    border-radius: 999px;
  }

  [data-slot="conversation.session.header"] header > div:nth-child(2) > button {
    padding: 4px 12px;
    line-height: 18px;
    border-radius: 999px;
    transition: background 0.12s ease, color 0.12s ease;
  }

  /* Drop the old underline indicator */
  [data-slot="conversation.session.header"] header > div:nth-child(2) > button::after {
    content: none;
  }

  [data-slot="conversation.session.header"] header > div:nth-child(2) > button:hover:not([aria-selected="true"]) {
    background: var(--dsw-alias-interactive-bg-hover);
  }

  [data-slot="conversation.session.header"] header > div:nth-child(2) > button[aria-selected="true"] {
    background: var(--dsw-alias-interactive-bg-hover-solid);
    color: var(--dsw-alias-label-primary);
  }
`

/**
 * Client plugin body: inject the stylesheet and own its lifecycle.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx - client context.
 */
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === 'undefined') return
    const tag = document.createElement('style')
    tag.dataset.plugin = 'dsh-ui-topbar-compact'
    tag.textContent = CSS
    document.head.appendChild(tag)
    return () => {
      tag.remove()
    }
  })
}

// Self-register with the DSH client module loader. The `id` must match the
// package name, and `factory` returns the Cordis plugin shape `{ apply }`.
// This is the same wire format the officially built client bundles use.
window.__ModuleLoader__.load({
  id: 'dsh-ui-topbar-compact',
  factory: () => ({ apply }),
})
