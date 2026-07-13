async function maybePolishSummary(text, instruction = "Polish this workflow output into concise business language.") {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;

  if (!apiKey || !model || !text) {
    return text;
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_output_tokens: 220,
        input: [
          {
            role: "system",
            content: [{ type: "input_text", text: instruction }],
          },
          {
            role: "user",
            content: [{ type: "input_text", text }],
          },
        ],
      }),
    });

    if (!response.ok) {
      return text;
    }

    const data = await response.json();
    if (typeof data.output_text === "string" && data.output_text.trim()) {
      return data.output_text.trim();
    }

    const contentParts = [];
    for (const item of data.output || []) {
      for (const part of item.content || []) {
        if (part.type === "output_text" && part.text) {
          contentParts.push(part.text);
        }
      }
    }

    const polished = contentParts.join("\n").trim();
    return polished || text;
  } catch (error) {
    console.error("OPENAI POLISH ERROR:", error.message);
    return text;
  }
}

module.exports = {
  maybePolishSummary,
};
