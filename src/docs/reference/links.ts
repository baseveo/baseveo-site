/** Links between the sections of one README, once these are on pages of their own. */

function anchor(heading: string) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-');
}

/**
 * Where each anchor of a README is now: a page, or a subsection of one. An anchor without a page
 * leads to the README, so that a new section never leaves a broken link.
 */
export function sectionLinks(repo: string, slugs: string[], texts: [string, string][] = []) {
  const targets = new Map(slugs.map(slug => [slug, '../' + slug + '/']));
  for (const [slug, text] of texts) {
    for (const [, heading] of text.matchAll(/^## (.+)$/gm)) {
      const name = anchor(heading);
      if (!targets.has(name)) targets.set(name, '../' + slug + '/#' + name);
    }
  }
  return (markdown: string) => markdown.replace(/\]\(#([\w-]+)\)/g, (_, name: string) =>
    '](' + (targets.get(name) ?? 'https://github.com/Baseveo/' + repo + '#' + name) + ')');
}
