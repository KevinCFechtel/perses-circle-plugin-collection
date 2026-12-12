import { safeLink } from '../../utils/options';

export function launcherHref(input: unknown): string | undefined {
  if (typeof input !== 'string' || !input || /[\p{Cc}\s\\]/u.test(input)) return undefined;
  if (input.startsWith('/') || /^https?:\/\/[^/@?#{}]+(?:[/?#]|$)/i.test(input)) return safeLink(input);

  // A relative path cannot have a colon in its first segment. Query and hash references are local too.
  if (/^(?:[?#]|[^:/?#]+(?:[/?#]|$))/u.test(input)) return input;
}
