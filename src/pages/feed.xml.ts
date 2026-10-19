// Atom feed of recently added courses and editions, built from the `added` dates in courses.yaml.
import type { APIRoute } from 'astro';
import { additions, homeUrl } from '../lib/site';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async ({ site }) => {
  const home = homeUrl(site);
  const items = (await additions()).slice(0, 50);
  const updated = `${items[0]?.date ?? '2026-10-18'}T00:00:00Z`;
  const entries = items.map((a) => `  <entry>
    <title>${esc(a.title)}</title>
    <link rel="alternate" href="${esc(`${home}#${a.course}`)}"/>
    <id>${esc(`${home}#${a.key}`)}</id>
    <updated>${a.date}T00:00:00Z</updated>
    <summary>${esc(a.summary)}</summary>
  </entry>`).join('\n');
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Free ML Courses: recently added</title>
  <subtitle>New free machine-learning courses and new editions of listed ones.</subtitle>
  <link rel="alternate" href="${esc(home)}"/>
  <link rel="self" href="${esc(`${home}feed.xml`)}"/>
  <id>${esc(`${home}feed.xml`)}</id>
  <updated>${updated}</updated>
  <author><name>Free ML Courses</name></author>
${entries}
</feed>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
