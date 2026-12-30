// /llms.txt, generated at build time so counts and the case list never go stale.
// Hubs are filtered with the same MIN_CASES rule as /browse/, so it can never link a page that does not exist.
// /api/ is left out on purpose: robots.txt disallows it.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { HUBS, MIN_CASES, hubMatches } from '../lib/products';

const SITE = 'https://www.ragbleed.com';
const SEVERITY = { low: 'Low', medium: 'Medium', high: 'High' } as const;

export const GET: APIRoute = async () => {
  const all = await getCollection('cases');
  const sorted = [...all].sort(
    (a, b) => b.data.filed.localeCompare(a.data.filed) || b.data.caseId.localeCompare(a.data.caseId),
  );
  const maxId = Math.max(...all.map((c) => parseInt(c.data.caseId, 10)));
  const asOf = sorted[0].data.filedDisplay;

  const hubs = HUBS.map((h) => ({
    h,
    n: all.filter((c) => hubMatches(h, c.data.affectedSystems, c.data.title)).length,
  })).filter((r) => r.n >= MIN_CASES);
  const hubLine = ({ h, n }: { h: (typeof HUBS)[number]; n: number }) =>
    `- [${h.name} vulnerabilities](${SITE}/browse/${h.slug}/): ${n} case files. ${h.blurb}`;

  const latest = sorted.slice(0, 8).map((c) => {
    const d = c.data;
    return `- [Case #${d.caseId}](${SITE}/case/${c.slug}/): ${d.title}. ${SEVERITY[d.severity]}, filed ${d.filedDisplay}.`;
  });

  const body = [
    '# RAGBleed',
    '',
    '> RAGBleed files real, disclosed vulnerabilities in RAG, MCP and LLM infrastructure as numbered case files: what leaked, how, severity, and how to fix it.',
    '',
    `RAGBleed is published by ErvixLabs (ERVIXLABS LLC). Each case file records the date it was filed and a severity rating (Low, Medium or High). Cases are grouped by product and topic on the browse pages. As of ${asOf} the site lists ${all.length} filed case files, numbered up to #${String(maxId).padStart(3, '0')}.`,
    '',
    '## Case Files',
    '',
    `- [All case files](${SITE}/): Homepage listing every filed case, newest first, with date and severity.`,
    `- [Browse by product](${SITE}/browse/): Index of case files grouped by the software they affect, split into topics and products.`,
    ...latest,
    '',
    '## Browse by Topic',
    '',
    ...hubs.filter((r) => r.h.kind === 'topic').map(hubLine),
    '',
    '## Browse by Product',
    '',
    ...hubs.filter((r) => r.h.kind === 'product').map(hubLine),
    '',
    '## About and Methodology',
    '',
    `- [About and methodology](${SITE}/about/): How a case file gets filed: sourcing, verification, the Low/Medium/High severity scale, disclosure to maintainers, and corrections.`,
    '',
    '## Contact',
    '',
    `- [Report a finding or correction](${SITE}/about/): The about page lists tips@ragbleed.com for reporting a finding or a correction. There is no separate contact page.`,
    `- [Security review](${SITE}/review/): ErvixLabs reviews MCP servers, RAG pipelines and LLM gateways against the filed case files and sends a written report with severity ratings and fixes.`,
    '',
    '## Optional',
    '',
    `- [RSS feed](${SITE}/rss.xml): RSS feed of RAGBleed case files.`,
    `- [Sitemap](${SITE}/sitemap-index.xml): XML sitemap index.`,
    `- [Subscribe](${SITE}/subscribe/): Email subscription that sends one email per finding on the day it is filed.`,
    '- [ErvixLabs](https://ervixlabs.com/): Website of ErvixLabs, the company that publishes RAGBleed.',
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
