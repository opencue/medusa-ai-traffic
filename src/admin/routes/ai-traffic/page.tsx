import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Sparkles } from "@medusajs/icons"
import { Container, Heading, Select, Table, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Stats = {
  days: number
  totals: { visits: number; visitors: number; carts: number; orders: number; revenue: Record<string, number> }
  by_source: { source: string; label: string; visits: number; visitors: number; carts: number; orders: number; revenue: Record<string, number> }[]
  by_day: { date: string; visits: number; orders: number }[]
  top_pages: { path: string; visits: number; orders: number }[]
}

const money = (r: Record<string, number>) =>
  Object.entries(r).map(([c, v]) => new Intl.NumberFormat(undefined, { style: "currency", currency: c.toUpperCase(), maximumFractionDigits: 0 }).format(v)).join(" + ") || "–"

const rate = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "–")

const AiTrafficPage = () => {
  const [days, setDays] = useState("30")
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    setError(null)
    fetch(`/admin/ai-traffic/stats?days=${days}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((s) => live && setStats(s))
      .catch((e) => live && setError(e.message))
    return () => { live = false }
  }, [days])

  const peak = Math.max(1, ...(stats?.by_day.map((d) => d.visits) ?? [1]))

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">AI traffic</Heading>
          <Text size="small" className="text-ui-fg-subtle">Shoppers sent by ChatGPT, Perplexity, Claude, Gemini, Copilot and other assistants.</Text>
        </div>
        <Select value={days} onValueChange={setDays}>
          <Select.Trigger className="w-40"><Select.Value /></Select.Trigger>
          <Select.Content>
            {["7", "30", "90", "365"].map((d) => <Select.Item key={d} value={d}>Last {d} days</Select.Item>)}
          </Select.Content>
        </Select>
      </Container>
      {error && <Container className="px-6 py-4"><Text className="text-ui-fg-error">Could not load: {error}</Text></Container>}
      {stats && (
        <>
          <Container className="grid grid-cols-2 gap-4 px-6 py-4 md:grid-cols-5">
            {[
              ["Visits", stats.totals.visits],
              ["Visitors", stats.totals.visitors],
              ["Carts", stats.totals.carts],
              ["Orders", `${stats.totals.orders} (${rate(stats.totals.orders, stats.totals.visitors)})`],
              ["Revenue", money(stats.totals.revenue)],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <Text size="small" className="text-ui-fg-subtle">{label}</Text>
                <Text size="xlarge" weight="plus">{value}</Text>
              </div>
            ))}
          </Container>
          <Container className="px-6 py-4">
            <Heading level="h2" className="mb-3">Daily visits</Heading>
            <div className="flex h-24 items-end gap-px">
              {stats.by_day.map((d) => (
                <div key={d.date} title={`${d.date}: ${d.visits} visits, ${d.orders} orders`} className="flex-1 rounded-t bg-ui-fg-interactive" style={{ height: `${(d.visits / peak) * 100}%`, minHeight: d.visits ? 2 : 0 }} />
              ))}
            </div>
          </Container>
          <Container className="p-0">
            <Table>
              <Table.Header><Table.Row>
                <Table.HeaderCell>Source</Table.HeaderCell><Table.HeaderCell>Visits</Table.HeaderCell><Table.HeaderCell>Visitors</Table.HeaderCell>
                <Table.HeaderCell>Carts</Table.HeaderCell><Table.HeaderCell>Orders</Table.HeaderCell><Table.HeaderCell>Revenue</Table.HeaderCell>
              </Table.Row></Table.Header>
              <Table.Body>
                {stats.by_source.map((s) => (
                  <Table.Row key={s.source}>
                    <Table.Cell>{s.label}</Table.Cell><Table.Cell>{s.visits}</Table.Cell><Table.Cell>{s.visitors}</Table.Cell>
                    <Table.Cell>{s.carts}</Table.Cell><Table.Cell>{s.orders} ({rate(s.orders, s.visitors)})</Table.Cell><Table.Cell>{money(s.revenue)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          </Container>
          <Container className="p-0">
            <Table>
              <Table.Header><Table.Row><Table.HeaderCell>Landing page</Table.HeaderCell><Table.HeaderCell>Visits</Table.HeaderCell><Table.HeaderCell>Orders</Table.HeaderCell></Table.Row></Table.Header>
              <Table.Body>
                {stats.top_pages.map((p) => (
                  <Table.Row key={p.path}><Table.Cell className="font-mono">{p.path}</Table.Cell><Table.Cell>{p.visits}</Table.Cell><Table.Cell>{p.orders}</Table.Cell></Table.Row>
                ))}
              </Table.Body>
            </Table>
          </Container>
        </>
      )}
    </div>
  )
}

export const config = defineRouteConfig({ label: "AI traffic", icon: Sparkles })

export default AiTrafficPage
