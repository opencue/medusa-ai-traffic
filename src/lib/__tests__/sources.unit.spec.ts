import { classifyAiSource, referrerHost } from "../sources"

describe("classifyAiSource", () => {
  it.each([
    [{ utm_source: "chatgpt.com" }, "chatgpt"],
    [{ utm_source: "ChatGPT.com" }, "chatgpt"],
    [{ utm_source: "perplexity" }, "perplexity"],
    [{ referrer: "https://www.perplexity.ai/search/abc" }, "perplexity"],
    [{ referrer: "https://chatgpt.com/" }, "chatgpt"],
    [{ referrer: "https://claude.ai/chat/1" }, "claude"],
    [{ referrer: "https://gemini.google.com/app" }, "gemini"],
    [{ referrer: "https://copilot.microsoft.com/" }, "copilot"],
    [{ utm_source: "https://chat.deepseek.com/x" }, "deepseek"],
  ])("%j → %s", (input, expected) => {
    expect(classifyAiSource(input)).toBe(expected)
  })

  it("ignores ordinary traffic and look-alike hosts", () => {
    expect(classifyAiSource({ utm_source: "newsletter" })).toBeNull()
    expect(classifyAiSource({ referrer: "https://www.google.com/" })).toBeNull()
    expect(classifyAiSource({ referrer: "https://notchatgpt.com/" })).toBeNull()
    expect(classifyAiSource({ referrer: "https://chatgpt.com.evil.example/" })).toBeNull()
    expect(classifyAiSource({})).toBeNull()
  })

  it("prefers utm_source over the referrer", () => {
    expect(classifyAiSource({ utm_source: "perplexity", referrer: "https://chatgpt.com/" })).toBe("perplexity")
  })
})

describe("referrerHost", () => {
  it("keeps the host only and rejects non-web URLs", () => {
    expect(referrerHost("https://Chatgpt.com/c/secret?x=1")).toBe("chatgpt.com")
    expect(referrerHost("android-app://com.openai.chatgpt")).toBeNull()
    expect(referrerHost("not a url")).toBeNull()
  })
})
