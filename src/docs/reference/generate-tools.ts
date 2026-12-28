/** Split the two developer READMEs into task pages and command references. */
import { sectionLinks } from './links.ts';
import { cli, sdk } from './tools.ts';

function splitAt(text: string, marker: string) {
  const index = text.indexOf(marker);
  if (index < 0) throw new Error('Review README section boundary: ' + marker);
  return [text.slice(0, index).trim(), text.slice(index).trim()];
}

/** Extract command signatures without treating option values as commands. */
export function readCommands(source: string) {
  const commands = new Map<string, { syntax: string; role: string }>();
  for (const row of source.split('\n').slice(2)) {
    const match = /^\| `(baseveo ([a-z]+(?: [a-z]+)*)(?: [^`]*)?)` \| (.+) \|$/.exec(row);
    if (!match) throw new Error('Malformed command: ' + row);
    const [, syntax, name, role] = match;
    if (commands.has(name)) throw new Error('Duplicate command: ' + name);
    commands.set(name, { syntax: syntax.replaceAll('\\|', ' | '), role }); // a table escapes its pipes
  }
  return commands;
}

/** Keep code intact when splitting the long table examples into smaller tasks. */
export function splitTables(source: string) {
  const [tables, rest] = splitAt(source, 'Filters:');
  const [filters, more] = splitAt(rest, 'Another schema exposed');
  const [relations, mutations] = splitAt(more, "await baseveo\n  .from('members')");
  const [writes, validation] = splitAt(mutations, 'Without a schema,');
  return {
    Tables: tables, Filters: filters, Relations: relations + '\n```',
    Writes: '```ts\n' + writes, Validation: validation,
  };
}

function examplesFor(text: string) {
  const examples: { language: string; code: string }[] = [];
  const prose = text.replace(/^```(ts|bash)\n([\s\S]*?)\n```$/gm, (_, language: string, code: string) => {
    examples.push({ language, code });
    return '';
  }).trim().replace(/\n{3,}/g, '\n\n');
  if (prose.includes('```')) throw new Error('Review code fences in ' + text.slice(0, 60));
  return { prose, examples };
}

/** A section of the SDK that goes on the page about files, although others separate them. */
const uploadNotes = 'Uploads and paths';

/** Regroup the README sections into the tasks of the SDK reference. */
export function prepareSdk(sections: Map<string, string>) {
  for (const [heading, text] of Object.entries(splitTables(sections.get('Tables') ?? ''))) sections.set(heading, text);
  const [admin, session] = splitAt(sections.get('Administration') ?? '', 'The access token lasts');
  sections.set('Administration', admin);
  const auth = sections.get('Authentication');
  if (!auth) throw new Error('Missing SDK authentication section');
  sections.set('Authentication', auth + '\n\n' + session);
  const files = sections.get('Files') ?? '';
  const bucket = files.match(/^const photos = .+;$/m)?.[0];
  if (!bucket) throw new Error('Missing SDK bucket setup');
  const uploads = sections.get(uploadNotes);
  if (!uploads) throw new Error('Missing SDK upload notes');
  sections.set('Files', files + '\n\n' + uploads);
  sections.delete(uploadNotes);
  // These examples continue the one of "Files": each page must be copyable on its own.
  for (const heading of ['Searching and sorting files', 'Signed URLs']) {
    const text = sections.get(heading);
    if (!text) throw new Error('Missing SDK section: ' + heading);
    sections.set(heading, text.replace('```ts\n', '```ts\n' + bucket + '\n\n'));
  }
}

const ignored = ['Checking', 'Releasing', 'Developing the CLI', 'Cloud projects', 'Planned work', 'License'];

/**
 * Read the sections of a README by heading. A subsection without a page of its own stays on the
 * page of its section, so that a README may gain one without stopping the site.
 */
export function readSections(markdown: string, pages: string[]) {
  const sections = new Map<string, string>();
  let parent = '';
  for (const part of markdown.split(/^(?=###? )/m).filter(part => /^###? /.test(part))) {
    const [title, ...lines] = part.split('\n');
    const [level, heading] = [title.indexOf(' '), title.slice(title.indexOf(' ') + 1)];
    const text = lines.join('\n').trim();
    if (level === 2) parent = heading;
    if (ignored.includes(parent)) continue;
    if (level === 3 && !pages.includes(heading)) {
      sections.set(parent, (sections.get(parent) + '\n\n## ' + heading + '\n\n' + text).trim());
      continue;
    }
    if (sections.has(heading)) throw new Error('Duplicate heading: ' + heading);
    sections.set(heading, text);
  }
  return sections;
}

/** Produce an index and all its children before the sync writes any files. */
export function toolPages(service: 'cli' | 'js-sdk', markdown: string) {
  const reference = service === 'cli' ? cli : sdk;
  const repo = service === 'cli' ? 'cli' : 'js';
  const pages = new Map<string, string>();
  const sections = readSections(markdown, [
    ...reference.groups.flatMap(group => group.entries.flatMap(entry => entry.source ?? [])),
    ...Object.values(reference.topics), ...(service === 'js-sdk' ? [uploadNotes] : []),
  ]);
  const published: [string, string][] = [
    ...reference.groups.flatMap(group => group.entries.map(entry => [entry.slug, entry.source ?? ''] as [string, string])),
    ...Object.entries(reference.topics),
  ];
  const link = sectionLinks('baseveo-' + repo, published.map(([slug]) => slug),
    published.map(([slug, heading]) => [slug, sections.get(heading) ?? '']));
  function take(heading: string) {
    const text = sections.get(heading);
    if (!text) throw new Error('Missing ' + service + ' section: ' + heading);
    sections.delete(heading);
    return text;
  }
  function page(slug: string, title: string, body: string, extra: Record<string, unknown> = {}) {
    if (pages.has(slug)) throw new Error('Duplicate tool page: ' + slug);
    const metadata = { title, editUrl: 'https://github.com/Baseveo/baseveo-' + repo + '/edit/main/README.md', prev: false, next: false, ...extra };
    const fields = Object.entries(metadata).map(([name, value]) => name + ': ' + JSON.stringify(value));
    pages.set(slug, ['---', ...fields, '---', '', link(body)].join('\n').trimEnd() + '\n');
  }
  page('', reference.title, '', { description: markdown.split('\n\n')[0], tableOfContents: false });
  if (service === 'js-sdk') {
    prepareSdk(sections);
    for (const entry of sdk.groups.flatMap(group => group.entries)) {
      const { prose, examples } = examplesFor(take(entry.source!));
      if (entry.slug === 'generated-types') {
        const command = prose.match(/`(baseveo gen types [^`]+)`/)?.[1];
        if (!command) throw new Error('Missing SDK type generation command');
        examples.push({ language: 'bash', code: command });
      }
      if (!examples.length) throw new Error('Missing SDK example: ' + entry.title);
      page(entry.slug, entry.title, prose, { description: entry.summary, tableOfContents: false, toolPage: { examples } });
    }
  } else {
    const [table, workdir, ...notes] = take('Commands').split('\n\n');
    const migrations = notes.join('\n\n');
    if (!workdir?.includes('--workdir') || !migrations) throw new Error('Missing global CLI options or migration notes');
    const commands = readCommands(table);
    const links: string[] = [];
    for (const entry of cli.groups.flatMap(group => group.entries)) {
      const command = commands.get(entry.title);
      if (!command) throw new Error('Missing command: ' + entry.title);
      commands.delete(entry.title);
      const { syntax, role } = command;
      const name = 'baseveo ' + entry.title;
      links.push('| [`' + name + '`](../' + entry.slug + '/) | ' + role + ' |');
      let code = name;
      if (entry.slug === 'migration-new') code = syntax.replace('<name>', 'create_todos');
      if (entry.slug === 'functions') code += ' new hello';
      if (entry.slug === 'db-push') {
        if (!syntax.includes('[--dry-run]')) throw new Error('Review CLI migration preview');
        code += ' --dry-run';
      }
      if (entry.slug === 'gen-types') {
        const example = sections.get('Types for the SDK')?.match(/^baseveo gen types .+$/m);
        if (!example) throw new Error('Missing CLI type generation example');
        code = example[0];
      }
      const notes = ['migration-new', 'db-push'].includes(entry.slug) ? migrations : '';
      const body = [role, notes, workdir].filter(Boolean).join('\n\n');
      page(entry.slug, name, body, { tableOfContents: false, toolPage: { syntax, examples: [{ language: 'bash', code }] } });
    }
    if (commands.size) throw new Error('Unmapped commands: ' + [...commands.keys()].join(', '));
    sections.set('Commands', ['| Command | Role |', '| --- | --- |', ...links, '', workdir, '', migrations].join('\n'));
  }
  for (const [slug, heading] of Object.entries(reference.topics)) page(slug, heading, take(heading), { tableOfContents: false });
  if (sections.size) throw new Error('Unmapped sections: ' + [...sections.keys()].join(', '));
  return pages;
}
