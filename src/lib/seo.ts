// Helpers used by case pages and the RSS feed.

export function cleanMarkdown(s: string): string {
  return s
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(s: string, max = 155): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > 100 ? cut.slice(0, lastSpace) : cut;
  return base.replace(/[ ,;:.\-—]+$/, '') + '…';
}

// First paragraph under "## Summary", cleaned and trimmed to a meta-description length.
export function summaryOf(body: string, max = 155): string {
  const m = body.match(/(?:^|\n)##\s+Summary\s*\n+([\s\S]*?)(?=\n##\s|$)/i);
  const firstPara = (m ? m[1] : body).trim().split(/\n\s*\n/)[0] ?? '';
  return truncate(cleanMarkdown(firstPara), max);
}

// First CVE id found in the frontmatter `cve` string, e.g. "CVE-2026-42302".
export function firstCve(cve?: string): string | undefined {
  return cve?.match(/CVE-\d{4}-\d{4,7}/i)?.[0]?.toUpperCase();
}

// Title as it should appear in search results: product-first title plus the CVE id.
export function seoTitle(title: string, cve?: string): string {
  const id = firstCve(cve);
  return id && !title.toUpperCase().includes(id) ? `${title} (${id})` : title;
}
