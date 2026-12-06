/**
 * User input sanitising helpers.
 *
 * React already escapes everything it renders as text, so these helpers only
 * cover the cases where a string ends up in a *navigation* or *formula*
 * context instead of the DOM text.
 */

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Returns a normalised `http(s)` URL, or `null` when the value is not a safe
 * navigation target. Blocks `javascript:`, `data:`, `file:`, `vbscript:` and
 * anything else that is not plain web traffic.
 *
 * A bare host such as `myinvois.hasil.gov.my/abc` is upgraded to `https://`,
 * which is the common case for a pasted MyInvois validation link.
 */
export function safeHttpUrl(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  if (!text) return null;

  const candidate = SCHEME.test(text) ? text : `https://${text}`;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.href;
  } catch {
    return null;
  }
}

/**
 * Neutralises spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) by
 * prefixing the cell with an apostrophe, which Excel, LibreOffice and Sheets
 * all treat as "literal text".
 */
export function safeCsvText(value: string): string {
  return /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}
