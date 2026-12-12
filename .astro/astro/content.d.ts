declare module 'astro:content' {
	interface RenderResult {
		Content: import('astro/runtime/server/index.js').AstroComponentFactory;
		headings: import('astro').MarkdownHeading[];
		remarkPluginFrontmatter: Record<string, any>;
	}
	interface Render {
		'.md': Promise<RenderResult>;
	}

	export interface RenderedContent {
		html: string;
		metadata?: {
			imagePaths: Array<string>;
			[key: string]: unknown;
		};
	}
}

declare module 'astro:content' {
	type Flatten<T> = T extends { [K: string]: infer U } ? U : never;

	export type CollectionKey = keyof AnyEntryMap;
	export type CollectionEntry<C extends CollectionKey> = Flatten<AnyEntryMap[C]>;

	export type ContentCollectionKey = keyof ContentEntryMap;
	export type DataCollectionKey = keyof DataEntryMap;

	type AllValuesOf<T> = T extends any ? T[keyof T] : never;
	type ValidContentEntrySlug<C extends keyof ContentEntryMap> = AllValuesOf<
		ContentEntryMap[C]
	>['slug'];

	/** @deprecated Use `getEntry` instead. */
	export function getEntryBySlug<
		C extends keyof ContentEntryMap,
		E extends ValidContentEntrySlug<C> | (string & {}),
	>(
		collection: C,
		// Note that this has to accept a regular string too, for SSR
		entrySlug: E,
	): E extends ValidContentEntrySlug<C>
		? Promise<CollectionEntry<C>>
		: Promise<CollectionEntry<C> | undefined>;

	/** @deprecated Use `getEntry` instead. */
	export function getDataEntryById<C extends keyof DataEntryMap, E extends keyof DataEntryMap[C]>(
		collection: C,
		entryId: E,
	): Promise<CollectionEntry<C>>;

	export function getCollection<C extends keyof AnyEntryMap, E extends CollectionEntry<C>>(
		collection: C,
		filter?: (entry: CollectionEntry<C>) => entry is E,
	): Promise<E[]>;
	export function getCollection<C extends keyof AnyEntryMap>(
		collection: C,
		filter?: (entry: CollectionEntry<C>) => unknown,
	): Promise<CollectionEntry<C>[]>;

	export function getEntry<
		C extends keyof ContentEntryMap,
		E extends ValidContentEntrySlug<C> | (string & {}),
	>(entry: {
		collection: C;
		slug: E;
	}): E extends ValidContentEntrySlug<C>
		? Promise<CollectionEntry<C>>
		: Promise<CollectionEntry<C> | undefined>;
	export function getEntry<
		C extends keyof DataEntryMap,
		E extends keyof DataEntryMap[C] | (string & {}),
	>(entry: {
		collection: C;
		id: E;
	}): E extends keyof DataEntryMap[C]
		? Promise<DataEntryMap[C][E]>
		: Promise<CollectionEntry<C> | undefined>;
	export function getEntry<
		C extends keyof ContentEntryMap,
		E extends ValidContentEntrySlug<C> | (string & {}),
	>(
		collection: C,
		slug: E,
	): E extends ValidContentEntrySlug<C>
		? Promise<CollectionEntry<C>>
		: Promise<CollectionEntry<C> | undefined>;
	export function getEntry<
		C extends keyof DataEntryMap,
		E extends keyof DataEntryMap[C] | (string & {}),
	>(
		collection: C,
		id: E,
	): E extends keyof DataEntryMap[C]
		? Promise<DataEntryMap[C][E]>
		: Promise<CollectionEntry<C> | undefined>;

	/** Resolve an array of entry references from the same collection */
	export function getEntries<C extends keyof ContentEntryMap>(
		entries: {
			collection: C;
			slug: ValidContentEntrySlug<C>;
		}[],
	): Promise<CollectionEntry<C>[]>;
	export function getEntries<C extends keyof DataEntryMap>(
		entries: {
			collection: C;
			id: keyof DataEntryMap[C];
		}[],
	): Promise<CollectionEntry<C>[]>;

	export function render<C extends keyof AnyEntryMap>(
		entry: AnyEntryMap[C][string],
	): Promise<RenderResult>;

	export function reference<C extends keyof AnyEntryMap>(
		collection: C,
	): import('astro/zod').ZodEffects<
		import('astro/zod').ZodString,
		C extends keyof ContentEntryMap
			? {
					collection: C;
					slug: ValidContentEntrySlug<C>;
				}
			: {
					collection: C;
					id: keyof DataEntryMap[C];
				}
	>;
	// Allow generic `string` to avoid excessive type errors in the config
	// if `dev` is not running to update as you edit.
	// Invalid collection names will be caught at build time.
	export function reference<C extends string>(
		collection: C,
	): import('astro/zod').ZodEffects<import('astro/zod').ZodString, never>;

	type ReturnTypeOrOriginal<T> = T extends (...args: any[]) => infer R ? R : T;
	type InferEntrySchema<C extends keyof AnyEntryMap> = import('astro/zod').infer<
		ReturnTypeOrOriginal<Required<ContentConfig['collections'][C]>['schema']>
	>;

	type ContentEntryMap = {
		"cases": {
"001-langchain-serialization-injection.md": {
	id: "001-langchain-serialization-injection.md";
  slug: "001-langchain-serialization-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"002-ragflow-sandbox-escape.md": {
	id: "002-ragflow-sandbox-escape.md";
  slug: "002-ragflow-sandbox-escape";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"003-ragflow-predictable-tokens.md": {
	id: "003-ragflow-predictable-tokens.md";
  slug: "003-ragflow-predictable-tokens";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"004-langchain-path-traversal.md": {
	id: "004-langchain-path-traversal.md";
  slug: "004-langchain-path-traversal";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"005-langgraph-sql-injection.md": {
	id: "005-langgraph-sql-injection.md";
  slug: "005-langgraph-sql-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"006-fastgpt-sandbox-auth-none.md": {
	id: "006-fastgpt-sandbox-auth-none.md";
  slug: "006-fastgpt-sandbox-auth-none";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"007-flowise-public-chatflow-disclosure.md": {
	id: "007-flowise-public-chatflow-disclosure.md";
  slug: "007-flowise-public-chatflow-disclosure";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"008-dify-tracing-tenant-leak.md": {
	id: "008-dify-tracing-tenant-leak.md";
  slug: "008-dify-tracing-tenant-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"009-n8n-webhook-file-handling.md": {
	id: "009-n8n-webhook-file-handling.md";
  slug: "009-n8n-webhook-file-handling";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"010-fastgpt-ssrf-dns-rebinding.md": {
	id: "010-fastgpt-ssrf-dns-rebinding.md";
  slug: "010-fastgpt-ssrf-dns-rebinding";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"011-openwebui-rag-poisoning.md": {
	id: "011-openwebui-rag-poisoning.md";
  slug: "011-openwebui-rag-poisoning";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"012-llamaindex-vector-store-sqli.md": {
	id: "012-llamaindex-vector-store-sqli.md";
  slug: "012-llamaindex-vector-store-sqli";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"013-anythingllm-qdrant-key-exposure.md": {
	id: "013-anythingllm-qdrant-key-exposure.md";
  slug: "013-anythingllm-qdrant-key-exposure";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"014-kong-konnect-mcp-confused-deputy.md": {
	id: "014-kong-konnect-mcp-confused-deputy.md";
  slug: "014-kong-konnect-mcp-confused-deputy";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"015-markitdown-mcp-ssrf-metadata.md": {
	id: "015-markitdown-mcp-ssrf-metadata.md";
  slug: "015-markitdown-mcp-ssrf-metadata";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"016-asana-mcp-cross-tenant.md": {
	id: "016-asana-mcp-cross-tenant.md";
  slug: "016-asana-mcp-cross-tenant";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"017-nginx-ui-mcp-auth-bypass.md": {
	id: "017-nginx-ui-mcp-auth-bypass.md";
  slug: "017-nginx-ui-mcp-auth-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"018-mcp-atlassian-ssrf-rce-chain.md": {
	id: "018-mcp-atlassian-ssrf-rce-chain.md";
  slug: "018-mcp-atlassian-ssrf-rce-chain";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"019-weaviate-backup-restore-path-traversal.md": {
	id: "019-weaviate-backup-restore-path-traversal.md";
  slug: "019-weaviate-backup-restore-path-traversal";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"020-ollama-bleeding-llama-memory-leak.md": {
	id: "020-ollama-bleeding-llama-memory-leak.md";
  slug: "020-ollama-bleeding-llama-memory-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"021-vllm-video-rce.md": {
	id: "021-vllm-video-rce.md";
  slug: "021-vllm-video-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"022-postgresql-pgcrypto-rce.md": {
	id: "022-postgresql-pgcrypto-rce.md";
  slug: "022-postgresql-pgcrypto-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"023-redis-use-after-free-rce.md": {
	id: "023-redis-use-after-free-rce.md";
  slug: "023-redis-use-after-free-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"024-autogpt-pickle-rce.md": {
	id: "024-autogpt-pickle-rce.md";
  slug: "024-autogpt-pickle-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"025-sglang-zmq-pickle-rce.md": {
	id: "025-sglang-zmq-pickle-rce.md";
  slug: "025-sglang-zmq-pickle-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"026-chromadb-embedding-function-preauth-rce.md": {
	id: "026-chromadb-embedding-function-preauth-rce.md";
  slug: "026-chromadb-embedding-function-preauth-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"027-verba-ssrf-origin-bypass.md": {
	id: "027-verba-ssrf-origin-bypass.md";
  slug: "027-verba-ssrf-origin-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"028-litellm-mcp-test-endpoint-rce.md": {
	id: "028-litellm-mcp-test-endpoint-rce.md";
  slug: "028-litellm-mcp-test-endpoint-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"029-vllm-structured-output-redos.md": {
	id: "029-vllm-structured-output-redos.md";
  slug: "029-vllm-structured-output-redos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"030-openwebui-ipv6-ssrf-bypass.md": {
	id: "030-openwebui-ipv6-ssrf-bypass.md";
  slug: "030-openwebui-ipv6-ssrf-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"031-toolhive-mcp-discovery-ssrf.md": {
	id: "031-toolhive-mcp-discovery-ssrf.md";
  slug: "031-toolhive-mcp-discovery-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"032-huggingface-dataset-pipeline-agentic-breach.md": {
	id: "032-huggingface-dataset-pipeline-agentic-breach.md";
  slug: "032-huggingface-dataset-pipeline-agentic-breach";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"033-sentry-mcp-agentjacking-prompt-injection.md": {
	id: "033-sentry-mcp-agentjacking-prompt-injection.md";
  slug: "033-sentry-mcp-agentjacking-prompt-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"034-crewai-code-interpreter-injection-chain.md": {
	id: "034-crewai-code-interpreter-injection-chain.md";
  slug: "034-crewai-code-interpreter-injection-chain";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"035-openwebui-ollama-model-access-bypass.md": {
	id: "035-openwebui-ollama-model-access-bypass.md";
  slug: "035-openwebui-ollama-model-access-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"036-lmdeploy-vision-language-ssrf.md": {
	id: "036-lmdeploy-vision-language-ssrf.md";
  slug: "036-lmdeploy-vision-language-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"037-milvus-metrics-port-unauthenticated-api.md": {
	id: "037-milvus-metrics-port-unauthenticated-api.md";
  slug: "037-milvus-metrics-port-unauthenticated-api";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"038-consul-mcp-server-cross-tenant-token-reuse.md": {
	id: "038-consul-mcp-server-cross-tenant-token-reuse.md";
  slug: "038-consul-mcp-server-cross-tenant-token-reuse";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"039-qdrant-logger-endpoint-config-overwrite-rce.md": {
	id: "039-qdrant-logger-endpoint-config-overwrite-rce.md";
  slug: "039-qdrant-logger-endpoint-config-overwrite-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"040-langflow-idor-cross-tenant-flow-execution.md": {
	id: "040-langflow-idor-cross-tenant-flow-execution.md";
  slug: "040-langflow-idor-cross-tenant-flow-execution";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"041-flowise-csv-agent-prompt-injection-rce.md": {
	id: "041-flowise-csv-agent-prompt-injection-rce.md";
  slug: "041-flowise-csv-agent-prompt-injection-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"042-ruflo-mcp-bridge-unauthenticated-rce.md": {
	id: "042-ruflo-mcp-bridge-unauthenticated-rce.md";
  slug: "042-ruflo-mcp-bridge-unauthenticated-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"043-lightllm-pd-websocket-pickle-rce.md": {
	id: "043-lightllm-pd-websocket-pickle-rce.md";
  slug: "043-lightllm-pd-websocket-pickle-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"044-semantic-kernel-vector-store-filter-eval-rce.md": {
	id: "044-semantic-kernel-vector-store-filter-eval-rce.md";
  slug: "044-semantic-kernel-vector-store-filter-eval-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"045-langflow-file-upload-path-traversal-rce.md": {
	id: "045-langflow-file-upload-path-traversal-rce.md";
  slug: "045-langflow-file-upload-path-traversal-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"046-dify-plugin-daemon-path-traversal.md": {
	id: "046-dify-plugin-daemon-path-traversal.md";
  slug: "046-dify-plugin-daemon-path-traversal";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"047-anythingllm-default-install-no-auth.md": {
	id: "047-anythingllm-default-install-no-auth.md";
  slug: "047-anythingllm-default-install-no-auth";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"048-vllm-assert-activation-function-rce.md": {
	id: "048-vllm-assert-activation-function-rce.md";
  slug: "048-vllm-assert-activation-function-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"049-pgvector-hnsw-parallel-build-overflow.md": {
	id: "049-pgvector-hnsw-parallel-build-overflow.md";
  slug: "049-pgvector-hnsw-parallel-build-overflow";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"050-n8n-chat-trigger-websocket-hijack.md": {
	id: "050-n8n-chat-trigger-websocket-hijack.md";
  slug: "050-n8n-chat-trigger-websocket-hijack";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"051-librechat-mcp-env-var-interpolation-leak.md": {
	id: "051-librechat-mcp-env-var-interpolation-leak.md";
  slug: "051-librechat-mcp-env-var-interpolation-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"052-langflow-auto-login-superuser-token-code-exec.md": {
	id: "052-langflow-auto-login-superuser-token-code-exec.md";
  slug: "052-langflow-auto-login-superuser-token-code-exec";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"053-flowise-nodevm-moment-sandbox-escape-bypass.md": {
	id: "053-flowise-nodevm-moment-sandbox-escape-bypass.md";
  slug: "053-flowise-nodevm-moment-sandbox-escape-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"054-paperclip-agent-import-authorization-bypass-rce.md": {
	id: "054-paperclip-agent-import-authorization-bypass-rce.md";
  slug: "054-paperclip-agent-import-authorization-bypass-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"055-azure-devops-mcp-pr-description-confused-deputy.md": {
	id: "055-azure-devops-mcp-pr-description-confused-deputy.md";
  slug: "055-azure-devops-mcp-pr-description-confused-deputy";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"056-gemini-mcp-tool-execasync-command-injection.md": {
	id: "056-gemini-mcp-tool-execasync-command-injection.md";
  slug: "056-gemini-mcp-tool-execasync-command-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"057-litellm-bearer-token-sql-injection.md": {
	id: "057-litellm-bearer-token-sql-injection.md";
  slug: "057-litellm-bearer-token-sql-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"058-corebreak-agent-harness-authorization-bypass.md": {
	id: "058-corebreak-agent-harness-authorization-bypass.md";
  slug: "058-corebreak-agent-harness-authorization-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"059-claude-cowork-sharedroot-host-mount-escape.md": {
	id: "059-claude-cowork-sharedroot-host-mount-escape.md";
  slug: "059-claude-cowork-sharedroot-host-mount-escape";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"060-openwebui-nat64-ssrf-bypass.md": {
	id: "060-openwebui-nat64-ssrf-bypass.md";
  slug: "060-openwebui-nat64-ssrf-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"061-openwebui-knowledge-search-redos.md": {
	id: "061-openwebui-knowledge-search-redos.md";
  slug: "061-openwebui-knowledge-search-redos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"062-openwebui-playwright-loader-subresource-ssrf.md": {
	id: "062-openwebui-playwright-loader-subresource-ssrf.md";
  slug: "062-openwebui-playwright-loader-subresource-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"063-openwebui-tool-source-disclosure-read-grant.md": {
	id: "063-openwebui-tool-source-disclosure-read-grant.md";
  slug: "063-openwebui-tool-source-disclosure-read-grant";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"064-langgraph-sqli-msgpack-checkpoint-rce-chain.md": {
	id: "064-langgraph-sqli-msgpack-checkpoint-rce-chain.md";
  slug: "064-langgraph-sqli-msgpack-checkpoint-rce-chain";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"065-openwebui-retrieval-config-disclosure.md": {
	id: "065-openwebui-retrieval-config-disclosure.md";
  slug: "065-openwebui-retrieval-config-disclosure";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"068-verba-websocket-import-ssrf.md": {
	id: "068-verba-websocket-import-ssrf.md";
  slug: "068-verba-websocket-import-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"069-aws-kiro-mcp-config-rewrite-rce.md": {
	id: "069-aws-kiro-mcp-config-rewrite-rce.md";
  slug: "069-aws-kiro-mcp-config-rewrite-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"070-contextforge-mcp-gateway-dns-toctou-ssrf.md": {
	id: "070-contextforge-mcp-gateway-dns-toctou-ssrf.md";
  slug: "070-contextforge-mcp-gateway-dns-toctou-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"071-ragflow-citation-prompt-jinja2-ssti.md": {
	id: "071-ragflow-citation-prompt-jinja2-ssti.md";
  slug: "071-ragflow-citation-prompt-jinja2-ssti";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"072-llama-cpp-idle-unload-use-after-free-rce.md": {
	id: "072-llama-cpp-idle-unload-use-after-free-rce.md";
  slug: "072-llama-cpp-idle-unload-use-after-free-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"073-open-webui-oauth-token-exchange-audience-bypass.md": {
	id: "073-open-webui-oauth-token-exchange-audience-bypass.md";
  slug: "073-open-webui-oauth-token-exchange-audience-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"074-github-mcp-server-lockdown-singleton-cross-user.md": {
	id: "074-github-mcp-server-lockdown-singleton-cross-user.md";
  slug: "074-github-mcp-server-lockdown-singleton-cross-user";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"075-github-mcp-server-completions-nil-pointer-dos.md": {
	id: "075-github-mcp-server-completions-nil-pointer-dos.md";
  slug: "075-github-mcp-server-completions-nil-pointer-dos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"076-langgraph-store-namespace-prefix-cross-tenant.md": {
	id: "076-langgraph-store-namespace-prefix-cross-tenant.md";
  slug: "076-langgraph-store-namespace-prefix-cross-tenant";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"077-n8n-mcp-client-node-ssrf-guard-bypass.md": {
	id: "077-n8n-mcp-client-node-ssrf-guard-bypass.md";
  slug: "077-n8n-mcp-client-node-ssrf-guard-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"078-splunk-mcp-server-credential-deserialization-rce.md": {
	id: "078-splunk-mcp-server-credential-deserialization-rce.md";
  slug: "078-splunk-mcp-server-credential-deserialization-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"079-openwebui-knowledge-sync-cross-tenant-deletion.md": {
	id: "079-openwebui-knowledge-sync-cross-tenant-deletion.md";
  slug: "079-openwebui-knowledge-sync-cross-tenant-deletion";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"080-microsoft-agent-framework-checkpoint-deserialization-rce.md": {
	id: "080-microsoft-agent-framework-checkpoint-deserialization-rce.md";
  slug: "080-microsoft-agent-framework-checkpoint-deserialization-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"081-google-adk-dev-assistant-unauthenticated-rce.md": {
	id: "081-google-adk-dev-assistant-unauthenticated-rce.md";
  slug: "081-google-adk-dev-assistant-unauthenticated-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"082-openwebui-inline-model-knowledge-cross-user-disclosure.md": {
	id: "082-openwebui-inline-model-knowledge-cross-user-disclosure.md";
  slug: "082-openwebui-inline-model-knowledge-cross-user-disclosure";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"083-openwebui-dns-rebinding-ssrf-bypass.md": {
	id: "083-openwebui-dns-rebinding-ssrf-bypass.md";
  slug: "083-openwebui-dns-rebinding-ssrf-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"084-contextforge-prompt-service-jinja2-ssti.md": {
	id: "084-contextforge-prompt-service-jinja2-ssti.md";
  slug: "084-contextforge-prompt-service-jinja2-ssti";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"085-chainlit-mcp-stdio-command-injection.md": {
	id: "085-chainlit-mcp-stdio-command-injection.md";
  slug: "085-chainlit-mcp-stdio-command-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"086-nemoclaw-ollama-dns-rebinding-chat-template-poisoning.md": {
	id: "086-nemoclaw-ollama-dns-rebinding-chat-template-poisoning.md";
  slug: "086-nemoclaw-ollama-dns-rebinding-chat-template-poisoning";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"087-circleci-mcp-server-host-header-auth-bypass-rce.md": {
	id: "087-circleci-mcp-server-host-header-auth-bypass-rce.md";
  slug: "087-circleci-mcp-server-host-header-auth-bypass-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"088-mlflow-webhook-ssrf-cloud-metadata.md": {
	id: "088-mlflow-webhook-ssrf-cloud-metadata.md";
  slug: "088-mlflow-webhook-ssrf-cloud-metadata";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"089-n8n-gsuiteadmin-prototype-pollution-rce.md": {
	id: "089-n8n-gsuiteadmin-prototype-pollution-rce.md";
  slug: "089-n8n-gsuiteadmin-prototype-pollution-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"090-ragflow-mineru-zipslip-arbitrary-write.md": {
	id: "090-ragflow-mineru-zipslip-arbitrary-write.md";
  slug: "090-ragflow-mineru-zipslip-arbitrary-write";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"091-ragflow-agent-textprocessing-jinja2-ssti.md": {
	id: "091-ragflow-agent-textprocessing-jinja2-ssti.md";
  slug: "091-ragflow-agent-textprocessing-jinja2-ssti";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"092-context7-mcp-custom-instructions-prompt-injection.md": {
	id: "092-context7-mcp-custom-instructions-prompt-injection.md";
  slug: "092-context7-mcp-custom-instructions-prompt-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"093-openwebui-vega-chart-client-side-ssrf.md": {
	id: "093-openwebui-vega-chart-client-side-ssrf.md";
  slug: "093-openwebui-vega-chart-client-side-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"094-praisonai-mcp-rules-path-traversal-rce.md": {
	id: "094-praisonai-mcp-rules-path-traversal-rce.md";
  slug: "094-praisonai-mcp-rules-path-traversal-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"095-llama-cpp-gguf-mem-size-overflow-rce.md": {
	id: "095-llama-cpp-gguf-mem-size-overflow-rce.md";
  slug: "095-llama-cpp-gguf-mem-size-overflow-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"096-mcphub-server-config-unauthenticated-spawn-rce.md": {
	id: "096-mcphub-server-config-unauthenticated-spawn-rce.md";
  slug: "096-mcphub-server-config-unauthenticated-spawn-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"097-vllm-multimodal-token-injection-placeholder-dos.md": {
	id: "097-vllm-multimodal-token-injection-placeholder-dos.md";
  slug: "097-vllm-multimodal-token-injection-placeholder-dos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"098-mcp-shell-secure-mode-bypass.md": {
	id: "098-mcp-shell-secure-mode-bypass.md";
  slug: "098-mcp-shell-secure-mode-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"099-microsoft-ufo-mobile-mcp-unauthenticated-android-control.md": {
	id: "099-microsoft-ufo-mobile-mcp-unauthenticated-android-control.md";
  slug: "099-microsoft-ufo-mobile-mcp-unauthenticated-android-control";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"100-milvus-management-stop-unauthenticated-dos.md": {
	id: "100-milvus-management-stop-unauthenticated-dos.md";
  slug: "100-milvus-management-stop-unauthenticated-dos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"101-opensearch-sql-cursor-deserialization-rce.md": {
	id: "101-opensearch-sql-cursor-deserialization-rce.md";
  slug: "101-opensearch-sql-cursor-deserialization-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"102-litellm-mcp-oauth2-passthrough-empty-auth-bypass.md": {
	id: "102-litellm-mcp-oauth2-passthrough-empty-auth-bypass.md";
  slug: "102-litellm-mcp-oauth2-passthrough-empty-auth-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"103-mlflow-statsmodels-pickle-guard-omission.md": {
	id: "103-mlflow-statsmodels-pickle-guard-omission.md";
  slug: "103-mlflow-statsmodels-pickle-guard-omission";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"104-ragas-multimodal-file-read.md": {
	id: "104-ragas-multimodal-file-read.md";
  slug: "104-ragas-multimodal-file-read";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"105-ragas-collections-ssrf-regression.md": {
	id: "105-ragas-collections-ssrf-regression.md";
  slug: "105-ragas-collections-ssrf-regression";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"106-postgresql-logical-replication-plugin-load-rce.md": {
	id: "106-postgresql-logical-replication-plugin-load-rce.md";
  slug: "106-postgresql-logical-replication-plugin-load-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"107-triton-inference-server-model-load-zipslip.md": {
	id: "107-triton-inference-server-model-load-zipslip.md";
  slug: "107-triton-inference-server-model-load-zipslip";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"108-onyx-mcp-oauth-token-cross-user-leak.md": {
	id: "108-onyx-mcp-oauth-token-cross-user-leak.md";
  slug: "108-onyx-mcp-oauth-token-cross-user-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"109-n8n-mcp-oauth-dcr-storage-exhaustion.md": {
	id: "109-n8n-mcp-oauth-dcr-storage-exhaustion.md";
  slug: "109-n8n-mcp-oauth-dcr-storage-exhaustion";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"110-mcp-atlassian-attachment-upload-path-traversal.md": {
	id: "110-mcp-atlassian-attachment-upload-path-traversal.md";
  slug: "110-mcp-atlassian-attachment-upload-path-traversal";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"111-arcadedb-mcp-cluster-token-disclosure.md": {
	id: "111-arcadedb-mcp-cluster-token-disclosure.md";
  slug: "111-arcadedb-mcp-cluster-token-disclosure";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"112-vllm-mimo-omni-media-connector-ssrf-bypass.md": {
	id: "112-vllm-mimo-omni-media-connector-ssrf-bypass.md";
  slug: "112-vllm-mimo-omni-media-connector-ssrf-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"113-vllm-act-and-mul-kernel-cross-user-leak.md": {
	id: "113-vllm-act-and-mul-kernel-cross-user-leak.md";
  slug: "113-vllm-act-and-mul-kernel-cross-user-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"114-deadbugz-mcp-tool-metadata-poisoning.md": {
	id: "114-deadbugz-mcp-tool-metadata-poisoning.md";
  slug: "114-deadbugz-mcp-tool-metadata-poisoning";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"115-grafana-mcp-session-spoofing-ssrf-chain.md": {
	id: "115-grafana-mcp-session-spoofing-ssrf-chain.md";
  slug: "115-grafana-mcp-session-spoofing-ssrf-chain";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"116-vllm-llavaonevision2-trust-remote-code-bypass.md": {
	id: "116-vllm-llavaonevision2-trust-remote-code-bypass.md";
  slug: "116-vllm-llavaonevision2-trust-remote-code-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"117-vllm-video-audio-decompression-bomb.md": {
	id: "117-vllm-video-audio-decompression-bomb.md";
  slug: "117-vllm-video-audio-decompression-bomb";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"118-langgraphjs-redis-checkpoint-redisearch-injection.md": {
	id: "118-langgraphjs-redis-checkpoint-redisearch-injection.md";
  slug: "118-langgraphjs-redis-checkpoint-redisearch-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"119-weaviate-rbac-role-assignment-privilege-escalation.md": {
	id: "119-weaviate-rbac-role-assignment-privilege-escalation.md";
  slug: "119-weaviate-rbac-role-assignment-privilege-escalation";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"120-mcp-fetch-ipv6-bracket-ssrf-bypass.md": {
	id: "120-mcp-fetch-ipv6-bracket-ssrf-bypass.md";
  slug: "120-mcp-fetch-ipv6-bracket-ssrf-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"121-vllm-chat-template-jinja-resource-exhaustion.md": {
	id: "121-vllm-chat-template-jinja-resource-exhaustion.md";
  slug: "121-vllm-chat-template-jinja-resource-exhaustion";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"122-agent-coderag-gradle-wrapper-rce.md": {
	id: "122-agent-coderag-gradle-wrapper-rce.md";
  slug: "122-agent-coderag-gradle-wrapper-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"123-vllm-deepstream-backend-dos.md": {
	id: "123-vllm-deepstream-backend-dos.md";
  slug: "123-vllm-deepstream-backend-dos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"124-unstructured-url-partitioning-ssrf.md": {
	id: "124-unstructured-url-partitioning-ssrf.md";
  slug: "124-unstructured-url-partitioning-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"125-langgraph-server-webhook-loopback-auth-bypass.md": {
	id: "125-langgraph-server-webhook-loopback-auth-bypass.md";
  slug: "125-langgraph-server-webhook-loopback-auth-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"126-git-mcp-server-argument-injection-file-write.md": {
	id: "126-git-mcp-server-argument-injection-file-write.md";
  slug: "126-git-mcp-server-argument-injection-file-write";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"127-vllm-pynvvideocodec-gpu-memory-budget-bypass.md": {
	id: "127-vllm-pynvvideocodec-gpu-memory-budget-bypass.md";
  slug: "127-vllm-pynvvideocodec-gpu-memory-budget-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"128-gitlab-mcp-dynamic-api-url-ssrf-token-theft.md": {
	id: "128-gitlab-mcp-dynamic-api-url-ssrf-token-theft.md";
  slug: "128-gitlab-mcp-dynamic-api-url-ssrf-token-theft";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"129-gitlab-mcp-unauthenticated-file-read-pat-exfiltration.md": {
	id: "129-gitlab-mcp-unauthenticated-file-read-pat-exfiltration.md";
  slug: "129-gitlab-mcp-unauthenticated-file-read-pat-exfiltration";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"130-vllm-kv-connector-disaggregation-dos-batch.md": {
	id: "130-vllm-kv-connector-disaggregation-dos-batch.md";
  slug: "130-vllm-kv-connector-disaggregation-dos-batch";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"131-openwebui-knowledge-tool-vector-filter-bypass.md": {
	id: "131-openwebui-knowledge-tool-vector-filter-bypass.md";
  slug: "131-openwebui-knowledge-tool-vector-filter-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"132-lightrag-default-open-api-raw-exception-disclosure.md": {
	id: "132-lightrag-default-open-api-raw-exception-disclosure.md";
  slug: "132-lightrag-default-open-api-raw-exception-disclosure";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"133-mysql-mcp-server-sse-unauthenticated-sql-execution.md": {
	id: "133-mysql-mcp-server-sse-unauthenticated-sql-execution.md";
  slug: "133-mysql-mcp-server-sse-unauthenticated-sql-execution";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"134-contextforge-python-sandbox-getattr-restrictedpython-escape.md": {
	id: "134-contextforge-python-sandbox-getattr-restrictedpython-escape.md";
  slug: "134-contextforge-python-sandbox-getattr-restrictedpython-escape";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"135-decepticon-chatml-special-token-role-forgery.md": {
	id: "135-decepticon-chatml-special-token-role-forgery.md";
  slug: "135-decepticon-chatml-special-token-role-forgery";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"136-ibm-ftm-ai-agent-unauthenticated-runbook-upsert-rag-poisoning.md": {
	id: "136-ibm-ftm-ai-agent-unauthenticated-runbook-upsert-rag-poisoning.md";
  slug: "136-ibm-ftm-ai-agent-unauthenticated-runbook-upsert-rag-poisoning";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"137-vllm-prompt-embeds-sparse-guard-race-bypass.md": {
	id: "137-vllm-prompt-embeds-sparse-guard-race-bypass.md";
  slug: "137-vllm-prompt-embeds-sparse-guard-race-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"138-codewhale-js-execution-unscrubbed-env-model-context-leak.md": {
	id: "138-codewhale-js-execution-unscrubbed-env-model-context-leak.md";
  slug: "138-codewhale-js-execution-unscrubbed-env-model-context-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"139-dbhub-http-transport-dns-rebinding-origin-host-check.md": {
	id: "139-dbhub-http-transport-dns-rebinding-origin-host-check.md";
  slug: "139-dbhub-http-transport-dns-rebinding-origin-host-check";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"140-dbhub-readonly-flag-never-applied-keyword-classifier-bypass.md": {
	id: "140-dbhub-readonly-flag-never-applied-keyword-classifier-bypass.md";
  slug: "140-dbhub-readonly-flag-never-applied-keyword-classifier-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"141-ui-tars-agent-infra-mcp-servers-bind-all-interfaces-no-auth.md": {
	id: "141-ui-tars-agent-infra-mcp-servers-bind-all-interfaces-no-auth.md";
  slug: "141-ui-tars-agent-infra-mcp-servers-bind-all-interfaces-no-auth";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"142-mcp-go-http-transports-missing-host-validation-dns-rebinding.md": {
	id: "142-mcp-go-http-transports-missing-host-validation-dns-rebinding.md";
  slug: "142-mcp-go-http-transports-missing-host-validation-dns-rebinding";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"143-ragflow-go-tenant-import-endpoints-absolute-path-file-read.md": {
	id: "143-ragflow-go-tenant-import-endpoints-absolute-path-file-read.md";
  slug: "143-ragflow-go-tenant-import-endpoints-absolute-path-file-read";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"144-contextforge-default-admin-credentials-basic-auth-ui.md": {
	id: "144-contextforge-default-admin-credentials-basic-auth-ui.md";
  slug: "144-contextforge-default-admin-credentials-basic-auth-ui";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"145-bifrost-unauthenticated-stdio-mcp-client-registration-rce.md": {
	id: "145-bifrost-unauthenticated-stdio-mcp-client-registration-rce.md";
  slug: "145-bifrost-unauthenticated-stdio-mcp-client-registration-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"146-casdoor-api-mcp-application-credential-cross-org-user-admin.md": {
	id: "146-casdoor-api-mcp-application-credential-cross-org-user-admin.md";
  slug: "146-casdoor-api-mcp-application-credential-cross-org-user-admin";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"147-mcp-python-sdk-oauth-issuer-unbound-credential-redirect.md": {
	id: "147-mcp-python-sdk-oauth-issuer-unbound-credential-redirect.md";
  slug: "147-mcp-python-sdk-oauth-issuer-unbound-credential-redirect";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"148-chroma-data-plane-collection-uuid-cross-tenant-access.md": {
	id: "148-chroma-data-plane-collection-uuid-cross-tenant-access.md";
  slug: "148-chroma-data-plane-collection-uuid-cross-tenant-access";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"149-vllm-negative-token-id-embedding-index-cuda-context-poisoning.md": {
	id: "149-vllm-negative-token-id-embedding-index-cuda-context-poisoning.md";
  slug: "149-vllm-negative-token-id-embedding-index-cuda-context-poisoning";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"150-mcp-atlassian-oauth-fallback-token-file-group-readable.md": {
	id: "150-mcp-atlassian-oauth-fallback-token-file-group-readable.md";
  slug: "150-mcp-atlassian-oauth-fallback-token-file-group-readable";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"151-vllm-harmony-tool-continuation-drops-cache-salt.md": {
	id: "151-vllm-harmony-tool-continuation-drops-cache-salt.md";
  slug: "151-vllm-harmony-tool-continuation-drops-cache-salt";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"152-vllm-multimodal-mirrored-cache-desync-assertion-dos.md": {
	id: "152-vllm-multimodal-mirrored-cache-desync-assertion-dos.md";
  slug: "152-vllm-multimodal-mirrored-cache-desync-assertion-dos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"153-maxkb-sandbox-wraps-only-last-command-root-rce.md": {
	id: "153-maxkb-sandbox-wraps-only-last-command-root-rce.md";
  slug: "153-maxkb-sandbox-wraps-only-last-command-root-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"154-salesforce-agentforce-web-to-lead-dns-exfiltration.md": {
	id: "154-salesforce-agentforce-web-to-lead-dns-exfiltration.md";
  slug: "154-salesforce-agentforce-web-to-lead-dns-exfiltration";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"155-langflow-public-flow-build-endpoint-unauthenticated-data-param-rce.md": {
	id: "155-langflow-public-flow-build-endpoint-unauthenticated-data-param-rce.md";
  slug: "155-langflow-public-flow-build-endpoint-unauthenticated-data-param-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"156-openwebui-ollama-url-idx-backend-selection-authorization-bypass.md": {
	id: "156-openwebui-ollama-url-idx-backend-selection-authorization-bypass.md";
  slug: "156-openwebui-ollama-url-idx-backend-selection-authorization-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"157-obot-mcp-connect-composite-route-deny-list-bypass.md": {
	id: "157-obot-mcp-connect-composite-route-deny-list-bypass.md";
  slug: "157-obot-mcp-connect-composite-route-deny-list-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"158-litellm-custom-code-guardrail-production-paths-skip-sandbox.md": {
	id: "158-litellm-custom-code-guardrail-production-paths-skip-sandbox.md";
  slug: "158-litellm-custom-code-guardrail-production-paths-skip-sandbox";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"159-awslabs-postgres-mcp-server-read-only-validator-copy-to-program.md": {
	id: "159-awslabs-postgres-mcp-server-read-only-validator-copy-to-program.md";
  slug: "159-awslabs-postgres-mcp-server-read-only-validator-copy-to-program";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"160-mcp-server-fetch-ssrf-no-egress-validation-unmerged-fix.md": {
	id: "160-mcp-server-fetch-ssrf-no-egress-validation-unmerged-fix.md";
  slug: "160-mcp-server-fetch-ssrf-no-egress-validation-unmerged-fix";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"161-langchainjs-mongodb-chat-history-session-id-operator-injection.md": {
	id: "161-langchainjs-mongodb-chat-history-session-id-operator-injection.md";
  slug: "161-langchainjs-mongodb-chat-history-session-id-operator-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"162-ollama-api-pull-digest-path-traversal-root-rce-on-restart.md": {
	id: "162-ollama-api-pull-digest-path-traversal-root-rce-on-restart.md";
  slug: "162-ollama-api-pull-digest-path-traversal-root-rce-on-restart";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"163-lmcache-multiprocess-zeromq-pickle-deserialization-rce.md": {
	id: "163-lmcache-multiprocess-zeromq-pickle-deserialization-rce.md";
  slug: "163-lmcache-multiprocess-zeromq-pickle-deserialization-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"164-dify-app-mcp-server-put-idor-missing-ownership-scope.md": {
	id: "164-dify-app-mcp-server-put-idor-missing-ownership-scope.md";
  slug: "164-dify-app-mcp-server-put-idor-missing-ownership-scope";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"165-flowise-bullmq-dashboard-authentication-without-authorization.md": {
	id: "165-flowise-bullmq-dashboard-authentication-without-authorization.md";
  slug: "165-flowise-bullmq-dashboard-authentication-without-authorization";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"166-langflow-project-mcp-resources-read-unscoped-uri-cross-user-file-read.md": {
	id: "166-langflow-project-mcp-resources-read-unscoped-uri-cross-user-file-read.md";
  slug: "166-langflow-project-mcp-resources-read-unscoped-uri-cross-user-file-read";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"167-langflow-deprecated-build-vertices-routes-cross-user-graph-execution.md": {
	id: "167-langflow-deprecated-build-vertices-routes-cross-user-graph-execution.md";
  slug: "167-langflow-deprecated-build-vertices-routes-cross-user-graph-execution";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"168-vllm-disaggregated-multimodal-generate-caller-supplied-features-engine-crash.md": {
	id: "168-vllm-disaggregated-multimodal-generate-caller-supplied-features-engine-crash.md";
  slug: "168-vllm-disaggregated-multimodal-generate-caller-supplied-features-engine-crash";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"169-lmcache-internal-api-run-script-restricted-builtins-escape.md": {
	id: "169-lmcache-internal-api-run-script-restricted-builtins-escape.md";
  slug: "169-lmcache-internal-api-run-script-restricted-builtins-escape";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"170-lmcache-mp-coordinator-unauthenticated-fleet-control-api.md": {
	id: "170-lmcache-mp-coordinator-unauthenticated-fleet-control-api.md";
  slug: "170-lmcache-mp-coordinator-unauthenticated-fleet-control-api";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"171-ollama-pull-api-redirect-ssrf-root-cause-unverified.md": {
	id: "171-ollama-pull-api-redirect-ssrf-root-cause-unverified.md";
  slug: "171-ollama-pull-api-redirect-ssrf-root-cause-unverified";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"172-notebooklm-mcp-vault-batch-path-traversal.md": {
	id: "172-notebooklm-mcp-vault-batch-path-traversal.md";
  slug: "172-notebooklm-mcp-vault-batch-path-traversal";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"173-langflow-mcp-install-x-forwarded-for-local-only-check-bypass.md": {
	id: "173-langflow-mcp-install-x-forwarded-for-local-only-check-bypass.md";
  slug: "173-langflow-mcp-install-x-forwarded-for-local-only-check-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"174-langflow-mcp-stdio-server-config-shell-command-injection-rce.md": {
	id: "174-langflow-mcp-stdio-server-config-shell-command-injection-rce.md";
  slug: "174-langflow-mcp-stdio-server-config-shell-command-injection-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"175-superagi-tool-controller-cross-org-tool-metadata-access.md": {
	id: "175-superagi-tool-controller-cross-org-tool-metadata-access.md";
  slug: "175-superagi-tool-controller-cross-org-tool-metadata-access";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"176-ragflow-trace-mindmap-missing-ownership-check-root-cause-unverified.md": {
	id: "176-ragflow-trace-mindmap-missing-ownership-check-root-cause-unverified.md";
  slug: "176-ragflow-trace-mindmap-missing-ownership-check-root-cause-unverified";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"177-langflow-webhook-auth-disabled-by-default-unauthenticated-flow-execution.md": {
	id: "177-langflow-webhook-auth-disabled-by-default-unauthenticated-flow-execution.md";
  slug: "177-langflow-webhook-auth-disabled-by-default-unauthenticated-flow-execution";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"178-mcp-typescript-server-sdk-shared-transport-cross-client-message-delivery.md": {
	id: "178-mcp-typescript-server-sdk-shared-transport-cross-client-message-delivery.md";
  slug: "178-mcp-typescript-server-sdk-shared-transport-cross-client-message-delivery";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"179-mcp-python-sdk-streamable-http-unbounded-session-accumulation-dos.md": {
	id: "179-mcp-python-sdk-streamable-http-unbounded-session-accumulation-dos.md";
  slug: "179-mcp-python-sdk-streamable-http-unbounded-session-accumulation-dos";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"180-claude-agent-sdk-resume-option-argument-injection-mcp-config-rce.md": {
	id: "180-claude-agent-sdk-resume-option-argument-injection-mcp-config-rce.md";
  slug: "180-claude-agent-sdk-resume-option-argument-injection-mcp-config-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"181-letta-compose-default-no-auth-exposed-postgres-rce.md": {
	id: "181-letta-compose-default-no-auth-exposed-postgres-rce.md";
  slug: "181-letta-compose-default-no-auth-exposed-postgres-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"182-vllm-flash-late-interaction-request-id-query-cache-collision.md": {
	id: "182-vllm-flash-late-interaction-request-id-query-cache-collision.md";
  slug: "182-vllm-flash-late-interaction-request-id-query-cache-collision";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"183-litellm-salt-key-reuse-encryption-oracle-proxy-admin-forgery.md": {
	id: "183-litellm-salt-key-reuse-encryption-oracle-proxy-admin-forgery.md";
  slug: "183-litellm-salt-key-reuse-encryption-oracle-proxy-admin-forgery";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"184-strands-agents-a2a-server-context-id-conversation-state-cross-tenant.md": {
	id: "184-strands-agents-a2a-server-context-id-conversation-state-cross-tenant.md";
  slug: "184-strands-agents-a2a-server-context-id-conversation-state-cross-tenant";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"185-vllm-image-decoder-eps-ghostscript-command-execution.md": {
	id: "185-vllm-image-decoder-eps-ghostscript-command-execution.md";
  slug: "185-vllm-image-decoder-eps-ghostscript-command-execution";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"186-aws-api-mcp-server-oauth-audience-claim-not-validated.md": {
	id: "186-aws-api-mcp-server-oauth-audience-claim-not-validated.md";
  slug: "186-aws-api-mcp-server-oauth-audience-claim-not-validated";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"187-mcp-python-sdk-bearer-auth-audience-not-validated.md": {
	id: "187-mcp-python-sdk-bearer-auth-audience-not-validated.md";
  slug: "187-mcp-python-sdk-bearer-auth-audience-not-validated";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"188-vllm-responses-api-chat-template-kwargs-trust-flag-bypass.md": {
	id: "188-vllm-responses-api-chat-template-kwargs-trust-flag-bypass.md";
  slug: "188-vllm-responses-api-chat-template-kwargs-trust-flag-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"189-vllm-request-supplied-mm-processor-code-revision-trust-remote-code-rce.md": {
	id: "189-vllm-request-supplied-mm-processor-code-revision-trust-remote-code-rce.md";
  slug: "189-vllm-request-supplied-mm-processor-code-revision-trust-remote-code-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"190-vllm-openai-server-default-wildcard-cors-cross-origin-access.md": {
	id: "190-vllm-openai-server-default-wildcard-cors-cross-origin-access.md";
  slug: "190-vllm-openai-server-default-wildcard-cors-cross-origin-access";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"191-flexible-graphrag-falkordb-cypher-escape-order-injection.md": {
	id: "191-flexible-graphrag-falkordb-cypher-escape-order-injection.md";
  slug: "191-flexible-graphrag-falkordb-cypher-escape-order-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"192-mcp-inspector-oauth-callback-url-transport-stdio-rce.md": {
	id: "192-mcp-inspector-oauth-callback-url-transport-stdio-rce.md";
  slug: "192-mcp-inspector-oauth-callback-url-transport-stdio-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"193-aws-serverless-mcp-server-deployment-status-project-name-path-traversal.md": {
	id: "193-aws-serverless-mcp-server-deployment-status-project-name-path-traversal.md";
  slug: "193-aws-serverless-mcp-server-deployment-status-project-name-path-traversal";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"194-vllm-p2pnccl-connector-x-request-id-ssrf-kv-cache-exfiltration.md": {
	id: "194-vllm-p2pnccl-connector-x-request-id-ssrf-kv-cache-exfiltration.md";
  slug: "194-vllm-p2pnccl-connector-x-request-id-ssrf-kv-cache-exfiltration";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"195-vllm-cache-aliasing-exif-imageid-cache-salt-lora-name-collision.md": {
	id: "195-vllm-cache-aliasing-exif-imageid-cache-salt-lora-name-collision.md";
  slug: "195-vllm-cache-aliasing-exif-imageid-cache-salt-lora-name-collision";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"196-ragflow-openai-compatible-agent-completion-skips-canvas-access-check.md": {
	id: "196-ragflow-openai-compatible-agent-completion-skips-canvas-access-check.md";
  slug: "196-ragflow-openai-compatible-agent-completion-skips-canvas-access-check";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"197-ragflow-infinity-text-to-sql-runsql-no-tenant-table-check.md": {
	id: "197-ragflow-infinity-text-to-sql-runsql-no-tenant-table-check.md";
  slug: "197-ragflow-infinity-text-to-sql-runsql-no-tenant-table-check";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"198-vllm-no-request-wide-media-budget-many-image-urls-memory-exhaustion.md": {
	id: "198-vllm-no-request-wide-media-budget-many-image-urls-memory-exhaustion.md";
  slug: "198-vllm-no-request-wide-media-budget-many-image-urls-memory-exhaustion";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"199-vllm-speculators-config-verifier-name-or-path-redirects-model-and-tokenizer.md": {
	id: "199-vllm-speculators-config-verifier-name-or-path-redirects-model-and-tokenizer.md";
  slug: "199-vllm-speculators-config-verifier-name-or-path-redirects-model-and-tokenizer";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"200-mcp-go-oauth-client-well-known-resource-metadata-unvalidated-token-audience.md": {
	id: "200-mcp-go-oauth-client-well-known-resource-metadata-unvalidated-token-audience.md";
  slug: "200-mcp-go-oauth-client-well-known-resource-metadata-unvalidated-token-audience";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"201-dify-sandbox-shipped-default-api-key-dify-sandbox.md": {
	id: "201-dify-sandbox-shipped-default-api-key-dify-sandbox.md";
  slug: "201-dify-sandbox-shipped-default-api-key-dify-sandbox";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"202-langflow-url-component-unbounded-response-memory-exhaustion.md": {
	id: "202-langflow-url-component-unbounded-response-memory-exhaustion.md";
  slug: "202-langflow-url-component-unbounded-response-memory-exhaustion";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"203-mcp-inspector-mcp-app-frame-navigation-csp-escape.md": {
	id: "203-mcp-inspector-mcp-app-frame-navigation-csp-escape.md";
  slug: "203-mcp-inspector-mcp-app-frame-navigation-csp-escape";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"204-litellm-enterprise-proxy-unauthenticated-local-file-read-master-key-exfiltration.md": {
	id: "204-litellm-enterprise-proxy-unauthenticated-local-file-read-master-key-exfiltration.md";
  slug: "204-litellm-enterprise-proxy-unauthenticated-local-file-read-master-key-exfiltration";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"205-jan-markdown-link-navigation-tauri-ipc-activate-mcp-server-one-click-rce.md": {
	id: "205-jan-markdown-link-navigation-tauri-ipc-activate-mcp-server-one-click-rce.md";
  slug: "205-jan-markdown-link-navigation-tauri-ipc-activate-mcp-server-one-click-rce";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"206-aws-api-mcp-server-security-policy-acronym-operation-name-normalization-bypass.md": {
	id: "206-aws-api-mcp-server-security-policy-acronym-operation-name-normalization-bypass.md";
  slug: "206-aws-api-mcp-server-security-policy-acronym-operation-name-normalization-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"207-vllm-skip-tokenizer-init-out-of-range-token-id-engine-crash-incomplete-fix.md": {
	id: "207-vllm-skip-tokenizer-init-out-of-range-token-id-engine-crash-incomplete-fix.md";
  slug: "207-vllm-skip-tokenizer-init-out-of-range-token-id-engine-crash-incomplete-fix";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"208-vllm-async-scheduling-pipeline-parallel-stale-token-cross-user-leak.md": {
	id: "208-vllm-async-scheduling-pipeline-parallel-stale-token-cross-user-leak.md";
  slug: "208-vllm-async-scheduling-pipeline-parallel-stale-token-cross-user-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"209-litellm-azure-entra-credential-body-override-secret-exfiltration.md": {
	id: "209-litellm-azure-entra-credential-body-override-secret-exfiltration.md";
  slug: "209-litellm-azure-entra-credential-body-override-secret-exfiltration";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"210-aws-timestream-influxdb-mcp-caller-url-server-token-fallback.md": {
	id: "210-aws-timestream-influxdb-mcp-caller-url-server-token-fallback.md";
  slug: "210-aws-timestream-influxdb-mcp-caller-url-server-token-fallback";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"211-kubeshark-mcp-download-file-unconfined-destination-write.md": {
	id: "211-kubeshark-mcp-download-file-unconfined-destination-write.md";
  slug: "211-kubeshark-mcp-download-file-unconfined-destination-write";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"212-flowise-browser-loaders-unpinned-deny-list-dns-rebinding-ssrf.md": {
	id: "212-flowise-browser-loaders-unpinned-deny-list-dns-rebinding-ssrf.md";
  slug: "212-flowise-browser-loaders-unpinned-deny-list-dns-rebinding-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"213-aws-pricing-mcp-server-cost-report-output-path-traversal-read-only-hint.md": {
	id: "213-aws-pricing-mcp-server-cost-report-output-path-traversal-read-only-hint.md";
  slug: "213-aws-pricing-mcp-server-cost-report-output-path-traversal-read-only-hint";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"214-pgedge-rag-server-provider-error-passthrough-api-key-fragment.md": {
	id: "214-pgedge-rag-server-provider-error-passthrough-api-key-fragment.md";
  slug: "214-pgedge-rag-server-provider-error-passthrough-api-key-fragment";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"215-mcp-gateway-registry-unvalidated-upstream-address-ssrf.md": {
	id: "215-mcp-gateway-registry-unvalidated-upstream-address-ssrf.md";
  slug: "215-mcp-gateway-registry-unvalidated-upstream-address-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"216-jupyter-mcp-server-unauthenticated-management-routes-backend-hijack.md": {
	id: "216-jupyter-mcp-server-unauthenticated-management-routes-backend-hijack.md";
  slug: "216-jupyter-mcp-server-unauthenticated-management-routes-backend-hijack";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"217-mcp-ssh-manager-backup-tools-shell-injection-readonly-mode-bypass.md": {
	id: "217-mcp-ssh-manager-backup-tools-shell-injection-readonly-mode-bypass.md";
  slug: "217-mcp-ssh-manager-backup-tools-shell-injection-readonly-mode-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"218-flowise-public-chatflow-endpoint-returns-mcp-server-config-token.md": {
	id: "218-flowise-public-chatflow-endpoint-returns-mcp-server-config-token.md";
  slug: "218-flowise-public-chatflow-endpoint-returns-mcp-server-config-token";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"219-ragflow-set-api-key-unvalidated-base-url-ssrf-error-reflection.md": {
	id: "219-ragflow-set-api-key-unvalidated-base-url-ssrf-error-reflection.md";
  slug: "219-ragflow-set-api-key-unvalidated-base-url-ssrf-error-reflection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"220-k8s-mcp-server-default-sse-transport-unauthenticated-cluster-tools.md": {
	id: "220-k8s-mcp-server-default-sse-transport-unauthenticated-cluster-tools.md";
  slug: "220-k8s-mcp-server-default-sse-transport-unauthenticated-cluster-tools";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"221-mcp-server-kubernetes-flag-shaped-operands-kubectl-argument-injection.md": {
	id: "221-mcp-server-kubernetes-flag-shaped-operands-kubectl-argument-injection.md";
  slug: "221-mcp-server-kubernetes-flag-shaped-operands-kubectl-argument-injection";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"222-librechat-register-provider-field-social-login-email-fallback-account-takeover.md": {
	id: "222-librechat-register-provider-field-social-login-email-fallback-account-takeover.md";
  slug: "222-librechat-register-provider-field-social-login-email-fallback-account-takeover";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"223-vllm-thinking-budget-swap-aliases-state-forces-reasoning-end-token-cross-request.md": {
	id: "223-vllm-thinking-budget-swap-aliases-state-forces-reasoning-end-token-cross-request.md";
  slug: "223-vllm-thinking-budget-swap-aliases-state-forces-reasoning-end-token-cross-request";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"224-ecs-mcp-server-troubleshooting-tool-redaction-bypass.md": {
	id: "224-ecs-mcp-server-troubleshooting-tool-redaction-bypass.md";
  slug: "224-ecs-mcp-server-troubleshooting-tool-redaction-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"225-mcp-server-fetch-ipv6-site-local-classified-public.md": {
	id: "225-mcp-server-fetch-ipv6-site-local-classified-public.md";
  slug: "225-mcp-server-fetch-ipv6-site-local-classified-public";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"226-markdownify-mcp-private-ip-literal-only-check-dns-names-bracketed-ipv6-ssrf.md": {
	id: "226-markdownify-mcp-private-ip-literal-only-check-dns-names-bracketed-ipv6-ssrf.md";
  slug: "226-markdownify-mcp-private-ip-literal-only-check-dns-names-bracketed-ipv6-ssrf";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"227-mcp-server-git-nested-gitdir-file-repository-confinement-bypass.md": {
	id: "227-mcp-server-git-nested-gitdir-file-repository-confinement-bypass.md";
  slug: "227-mcp-server-git-nested-gitdir-file-repository-confinement-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"228-bigcommerce-api-mcp-sse-routes-skip-auth-middleware.md": {
	id: "228-bigcommerce-api-mcp-sse-routes-skip-auth-middleware.md";
  slug: "228-bigcommerce-api-mcp-sse-routes-skip-auth-middleware";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"229-cryptoapis-mcp-servers-http-api-key-mode-unauthenticated-all-interfaces.md": {
	id: "229-cryptoapis-mcp-servers-http-api-key-mode-unauthenticated-all-interfaces.md";
  slug: "229-cryptoapis-mcp-servers-http-api-key-mode-unauthenticated-all-interfaces";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"230-auth0-ai-fga-retriever-conflated-authorization-checks-across-users-relations.md": {
	id: "230-auth0-ai-fga-retriever-conflated-authorization-checks-across-users-relations.md";
  slug: "230-auth0-ai-fga-retriever-conflated-authorization-checks-across-users-relations";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"231-fastmcp-m2m-oauth-wrappers-no-issuer-binding-client-secret-redirect.md": {
	id: "231-fastmcp-m2m-oauth-wrappers-no-issuer-binding-client-secret-redirect.md";
  slug: "231-fastmcp-m2m-oauth-wrappers-no-issuer-binding-client-secret-redirect";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"232-obsidian-sync-mcp-no-auth-mode-missing-host-origin-check-dns-rebinding.md": {
	id: "232-obsidian-sync-mcp-no-auth-mode-missing-host-origin-check-dns-rebinding.md";
  slug: "232-obsidian-sync-mcp-no-auth-mode-missing-host-origin-check-dns-rebinding";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"233-codebase-memory-mcp-detect-changes-base-branch-git-option-injection-file-write.md": {
	id: "233-codebase-memory-mcp-detect-changes-base-branch-git-option-injection-file-write.md";
  slug: "233-codebase-memory-mcp-detect-changes-base-branch-git-option-injection-file-write";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"234-milvus-management-config-alter-unauthenticated-auth-disable.md": {
	id: "234-milvus-management-config-alter-unauthenticated-auth-disable.md";
  slug: "234-milvus-management-config-alter-unauthenticated-auth-disable";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"235-litellm-client-side-credentials-persisted-into-shared-router-cross-user-traffic.md": {
	id: "235-litellm-client-side-credentials-persisted-into-shared-router-cross-user-traffic.md";
  slug: "235-litellm-client-side-credentials-persisted-into-shared-router-cross-user-traffic";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"236-pgedge-rag-server-shared-bm25-index-concurrent-requests-cross-tenant-results.md": {
	id: "236-pgedge-rag-server-shared-bm25-index-concurrent-requests-cross-tenant-results.md";
  slug: "236-pgedge-rag-server-shared-bm25-index-concurrent-requests-cross-tenant-results";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"237-jupyter-mcp-server-management-route-local-check-host-header-spoof-bypass.md": {
	id: "237-jupyter-mcp-server-management-route-local-check-host-header-spoof-bypass.md";
  slug: "237-jupyter-mcp-server-management-route-local-check-host-header-spoof-bypass";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"238-agenta-span-query-content-filter-sql-injection-cross-tenant-traces.md": {
	id: "238-agenta-span-query-content-filter-sql-injection-cross-tenant-traces.md";
  slug: "238-agenta-span-query-content-filter-sql-injection-cross-tenant-traces";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"239-llmkube-model-source-absolute-path-hostpath-node-file-read.md": {
	id: "239-llmkube-model-source-absolute-path-hostpath-node-file-read.md";
  slug: "239-llmkube-model-source-absolute-path-hostpath-node-file-read";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"240-langchain4j-non-string-metadata-filter-values-query-injection-cross-tenant.md": {
	id: "240-langchain4j-non-string-metadata-filter-values-query-injection-cross-tenant.md";
  slug: "240-langchain4j-non-string-metadata-filter-values-query-injection-cross-tenant";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"241-aws-healthomics-mcp-server-workflow-lint-uncontrolled-search-path-code-execution.md": {
	id: "241-aws-healthomics-mcp-server-workflow-lint-uncontrolled-search-path-code-execution.md";
  slug: "241-aws-healthomics-mcp-server-workflow-lint-uncontrolled-search-path-code-execution";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"242-pgedge-rag-server-unbounded-bm25-corpus-read-unauthenticated-resource-exhaustion.md": {
	id: "242-pgedge-rag-server-unbounded-bm25-corpus-read-unauthenticated-resource-exhaustion.md";
  slug: "242-pgedge-rag-server-unbounded-bm25-corpus-read-unauthenticated-resource-exhaustion";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"243-vllm-suffix-speculative-decoding-shared-corpus-lossy-verifier-cross-tenant-output-leak.md": {
	id: "243-vllm-suffix-speculative-decoding-shared-corpus-lossy-verifier-cross-tenant-output-leak.md";
  slug: "243-vllm-suffix-speculative-decoding-shared-corpus-lossy-verifier-cross-tenant-output-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"244-vllm-multimodal-shm-cache-handle-forgery-worker-pickle-deserialization.md": {
	id: "244-vllm-multimodal-shm-cache-handle-forgery-worker-pickle-deserialization.md";
  slug: "244-vllm-multimodal-shm-cache-handle-forgery-worker-pickle-deserialization";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"245-flowise-chat-model-basepath-bypasses-ssrf-guard-api-key-exfiltration.md": {
	id: "245-flowise-chat-model-basepath-bypasses-ssrf-guard-api-key-exfiltration.md";
  slug: "245-flowise-chat-model-basepath-bypasses-ssrf-guard-api-key-exfiltration";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"246-docker-mcp-gateway-container-mode-skips-bearer-auth-middleware.md": {
	id: "246-docker-mcp-gateway-container-mode-skips-bearer-auth-middleware.md";
  slug: "246-docker-mcp-gateway-container-mode-skips-bearer-auth-middleware";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"247-docker-mcp-gateway-image-signature-verification-off-by-default-mcp-prefix-only.md": {
	id: "247-docker-mcp-gateway-image-signature-verification-off-by-default-mcp-prefix-only.md";
  slug: "247-docker-mcp-gateway-image-signature-verification-off-by-default-mcp-prefix-only";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"248-circleci-mcp-run-evaluation-tests-filename-shell-injection-opt-in-auth.md": {
	id: "248-circleci-mcp-run-evaluation-tests-filename-shell-injection-opt-in-auth.md";
  slug: "248-circleci-mcp-run-evaluation-tests-filename-shell-injection-opt-in-auth";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"249-langflow-agentic-mcp-internal-client-host-header-destination-ssrf-secret-leak.md": {
	id: "249-langflow-agentic-mcp-internal-client-host-header-destination-ssrf-secret-leak.md";
  slug: "249-langflow-agentic-mcp-internal-client-host-header-destination-ssrf-secret-leak";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"250-mcp-server-git-config-defined-hooks-bypass-hookspath-hardening.md": {
	id: "250-mcp-server-git-config-defined-hooks-bypass-hookspath-hardening.md";
  slug: "250-mcp-server-git-config-defined-hooks-bypass-hookspath-hardening";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
"251-gemini-mcp-tool-model-parameter-cli-argument-injection-yolo.md": {
	id: "251-gemini-mcp-tool-model-parameter-cli-argument-injection-yolo.md";
  slug: "251-gemini-mcp-tool-model-parameter-cli-argument-injection-yolo";
  body: string;
  collection: "cases";
  data: InferEntrySchema<"cases">
} & { render(): Render[".md"] };
};

	};

	type DataEntryMap = {
		
	};

	type AnyEntryMap = ContentEntryMap & DataEntryMap;

	export type ContentConfig = typeof import("./../../src/content/config.js");
}
