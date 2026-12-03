/**
 * dsh-ui-topbar-compact — host loader entry.
 *
 * Browser-only plugin: the host row contributes nothing, while the client half
 * ships through `exports["./client"]` and the package.json `dsh.client`
 * declaration.
 *
 * @module dsh-ui-topbar-compact
 */

/** Host plugin body — contributes nothing host-side. */
export function apply() {}
