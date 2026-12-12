// Product and topic hubs. A case belongs to a hub when its `affectedSystems` matches.
export interface Hub {
  slug: string;
  name: string;
  kind: 'product' | 'topic';
  blurb: string;
  match: RegExp;
  exclude?: RegExp;
  matchTitle?: RegExp; // also match on the case title (for cases whose affectedSystems omits the keyword)
}

export const MIN_CASES = 3; // hubs with fewer cases are not generated

export const HUBS: Hub[] = [
  // Topics
  { slug: 'mcp-servers', name: 'MCP server', kind: 'topic', match: /mcp/i, matchTitle: /\bMCP\b/i,
    blurb: 'Model Context Protocol (MCP) servers, gateways and SDKs connect AI agents to tools, files and APIs. These cases cover missing authentication, SSRF, command injection and cross-tenant exposure in MCP implementations.' },
  { slug: 'llm-inference-servers', name: 'LLM inference server', kind: 'topic',
    match: /vllm|sglang|ollama|llama\.cpp|lmdeploy|lightllm|lmcache|triton|llmkube/i,
    blurb: 'Inference servers load models and serve completions over HTTP or RPC. These cases cover remote code execution, memory disclosure and denial of service in the serving layer.' },
  { slug: 'vector-databases', name: 'vector database', kind: 'topic',
    match: /milvus|weaviate|chroma|qdrant|pgvector|opensearch|redis|vector/i, exclude: /pgedge/i,
    blurb: 'Vector databases and vector store integrations hold the embeddings behind retrieval-augmented generation. These cases cover exposed keys, injection through the retrieval path and unauthenticated access.' },
  // Products
  { slug: 'vllm', name: 'vLLM', kind: 'product', match: /\bvllm\b/i,
    blurb: 'vLLM is an open-source engine for high-throughput LLM inference and serving.' },
  { slug: 'open-webui', name: 'Open WebUI', kind: 'product', match: /open webui/i,
    blurb: 'Open WebUI is a self-hosted web interface for chatting with local and hosted LLMs, with built-in knowledge bases and tools.' },
  { slug: 'langflow', name: 'Langflow', kind: 'product', match: /langflow/i,
    blurb: 'Langflow is a visual framework for building AI agents and RAG workflows.' },
  { slug: 'flowise', name: 'Flowise', kind: 'product', match: /flowise/i,
    blurb: 'Flowise is a low-code tool for building LLM flows and chatbots.' },
  { slug: 'ragflow', name: 'RAGFlow', kind: 'product', match: /ragflow/i,
    blurb: 'RAGFlow is an open-source retrieval-augmented generation engine focused on deep document understanding.' },
  { slug: 'litellm', name: 'LiteLLM', kind: 'product', match: /litellm/i,
    blurb: 'LiteLLM is an LLM gateway and proxy that exposes many model providers behind one OpenAI-compatible API.' },
  { slug: 'n8n', name: 'n8n', kind: 'product', match: /\bn8n\b/i,
    blurb: 'n8n is a workflow automation platform widely used to wire LLMs and chatbots into business systems.' },
  { slug: 'dify', name: 'Dify', kind: 'product', match: /\bdify\b/i,
    blurb: 'Dify is an open-source platform for building LLM applications and agents.' },
  { slug: 'milvus', name: 'Milvus', kind: 'product', match: /milvus/i,
    blurb: 'Milvus is an open-source vector database.' },
  { slug: 'weaviate', name: 'Weaviate', kind: 'product', match: /weaviate/i,
    blurb: 'Weaviate is an open-source vector database, also the backend for the Verba RAG application.' },
  { slug: 'ollama', name: 'Ollama', kind: 'product', match: /ollama/i,
    blurb: 'Ollama runs large language models locally and serves them over an HTTP API.' },
  { slug: 'langchain-langgraph', name: 'LangChain and LangGraph', kind: 'product',
    match: /langchain|langgraph/i, exclude: /flexible-graphrag|langchain4j/i,
    blurb: 'LangChain and LangGraph are widely used frameworks for building LLM applications and stateful agents.' },
  { slug: 'llama-cpp', name: 'llama.cpp', kind: 'product', match: /llama\.cpp/i,
    blurb: 'llama.cpp is a C/C++ implementation for running LLM inference on commodity hardware.' },
  { slug: 'lmcache', name: 'LMCache', kind: 'product', match: /lmcache/i,
    blurb: 'LMCache is a KV-cache layer for LLM serving engines.' },
  { slug: 'ibm-contextforge', name: 'IBM ContextForge', kind: 'product', match: /context.?forge/i,
    blurb: 'ContextForge (mcp-context-forge) is IBM’s MCP gateway and registry.' },
];

export const hubMatches = (h: Hub, affected: string, title = '') =>
  (h.match.test(affected) || !!(h.matchTitle && h.matchTitle.test(title))) &&
  !(h.exclude && h.exclude.test(affected));

export const hubsFor = (affected: string, title = '') => HUBS.filter((h) => hubMatches(h, affected, title));

export const hubTitle = (h: Hub) =>
  h.kind === 'topic' ? `${h.name} vulnerabilities` : `${h.name} vulnerabilities`;
