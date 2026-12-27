import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { summaryOf } from '../lib/seo';

export async function GET(context: APIContext) {
  const cases = await getCollection('cases');
  const sorted = cases.sort((a, b) => b.data.filed.localeCompare(a.data.filed)).slice(0, 50);

  return rss({
    title: 'RAGBleed case files',
    description: 'Real, disclosed vulnerabilities in RAG, MCP and LLM infrastructure, filed as case files.',
    site: context.site ?? 'https://www.ragbleed.com',
    items: sorted.map((c) => ({
      title: `#${c.data.caseId} ${c.data.title}`,
      pubDate: new Date(c.data.filed),
      description: summaryOf(c.body ?? '', 300),
      link: `/case/${c.slug}/`,
      categories: [c.data.severity, c.data.category],
    })),
  });
}
