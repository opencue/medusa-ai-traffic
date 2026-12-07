import { InputError, landingPath, parseCartLink, parseDays, parseVisit } from "../input"

const key = "a".repeat(32)

describe("parseVisit", () => {
  it("strips query strings and bounds every field", () => {
    const v = parseVisit({ visitor_key: key, landing_path: "/termek/x?email=a@b.hu#top", utm_source: "chatgpt.com", referrer: "https://chatgpt.com/" + "x".repeat(2000) })
    expect(v.landing_path).toBe("/termek/x")
    expect(v.referrer!.length).toBe(1024)
    expect(v.utm_medium).toBeNull()
  })

  it("accepts a full URL as the landing and keeps only its path", () => {
    expect(landingPath("https://shop.example/kategoria/ermek/?utm_source=chatgpt.com")).toBe("/kategoria/ermek/")
    expect(landingPath("")).toBe("/")
    expect(landingPath("termek")).toBe("/termek")
  })

  it("rejects bad visitor keys and non-string fields", () => {
    expect(() => parseVisit({ visitor_key: "short" })).toThrow(InputError)
    expect(() => parseVisit({ visitor_key: key + "<script>" })).toThrow(InputError)
    expect(() => parseVisit({ visitor_key: key, utm_source: 5 })).toThrow(InputError)
  })
})

describe("parseCartLink", () => {
  it("needs a Medusa cart id", () => {
    expect(parseCartLink({ visitor_key: key, cart_id: "cart_01JABCDEFGHJKMNPQRS" }).cart_id).toBe("cart_01JABCDEFGHJKMNPQRS")
    expect(() => parseCartLink({ visitor_key: key, cart_id: "order_1" })).toThrow(InputError)
  })
})

describe("parseDays", () => {
  it("clamps to 1..365", () => {
    expect(parseDays(undefined)).toBe(30)
    expect(parseDays("0")).toBe(1)
    expect(parseDays("9999")).toBe(365)
    expect(parseDays("abc")).toBe(30)
  })
})
