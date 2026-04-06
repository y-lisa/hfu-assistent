interface TavilyResult {
  title: string;
  content: string;
  url: string;
}

interface TavilyResponse {
  results?: TavilyResult[];
  answer?: string;
}

export async function webSearch(query: string): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return "";

  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        max_results: 5,
        topic: "general",
      }),
    });

    if (!res.ok) {
      console.error(`[web-search] Tavily API error: ${res.status}`);
      return "";
    }

    const data: TavilyResponse = await res.json();
    const results = data.results ?? [];

    if (!results.length) return "";

    return results
      .map((r, i) => `[${i + 1}] ${r.title}\n${r.content}\nKilde: ${r.url}`)
      .join("\n\n");
  } catch (err) {
    console.error("[web-search] Failed:", err);
    return "";
  }
}
