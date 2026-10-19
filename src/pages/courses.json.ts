// The whole list as JSON, for anyone who wants to reuse it. `schemaVersion` changes only when a
// field is renamed or removed; new fields can appear at any time.
import type { APIRoute } from 'astro';
import { homeUrl, loadData } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const home = homeUrl(site);
  const { universities, courses, paths } = await loadData();
  const body = {
    schemaVersion: 1,
    generated: new Date().toISOString(),
    source: home,
    universities: universities.map((u) => ({ ...u, logo: `${home}images/logos/${u.logo}` })),
    courses: courses.map((c) => ({ ...c, university: c.university.id, url: `${home}#${c.id}` })),
    paths: paths.map((p) => ({ ...p, steps: p.steps.map((s) => ({ ...s, course: s.course.id })) })),
  };
  return new Response(JSON.stringify(body, null, 1), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
