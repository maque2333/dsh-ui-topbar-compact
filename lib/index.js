/**
 * dsh-ui-topbar-compact — host loader entry.
 *
 * This package is browser-only: the host row contributes nothing, while the
 * client half ships through `exports["./client"]`, discovered from the
 * package.json `dsh.client` declaration.
 *
 * @module dsh-ui-topbar-compact
 */

/** Host plugin body — contributes nothing host-side. */
export function apply() {}
