import { db } from "@/lib/db";
import { formatDate, inr } from "@/lib/format";
import { PageHead, Panel, Table } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/Buttons";
import { adjustPoints, markMessageHandled } from "@/app/admin/actions";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").toLowerCase();
  const [users, orders, messages, subs] = await Promise.all([db.find("users", (u) => u.role === "customer"), db.all("orders"), db.all("messages"), db.all("subscribers")]);
  const rows = users
    .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q) || (u.phone ?? "").includes(q))
    .map((u) => {
      const mine = orders.filter((o) => o.userId === u.id && o.status !== "cancelled" && o.status !== "pending_payment");
      return { u, count: mine.length, spend: mine.reduce((s, o) => s + o.total, 0) };
    })
    .sort((a, b) => b.spend - a.spend);
  const guests = new Map<string, { name: string; phone: string; count: number; spend: number }>();
  orders.filter((o) => !o.userId && o.status !== "pending_payment").forEach((o) => {
    const g = guests.get(o.phone) ?? { name: o.address.name, phone: o.phone, count: 0, spend: 0 };
    g.count++;
    g.spend += o.total;
    guests.set(o.phone, g);
  });
  const openMsgs = messages.filter((m) => !m.handled).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-6">
      <PageHead title="Customers" sub={`${users.length} registered · ${guests.size} guest buyers · ${subs.length} newsletter subscribers`} />
      {openMsgs.length > 0 && (
        <Panel title={`New contact messages (${openMsgs.length})`}>
          <ul className="space-y-3 text-sm">
            {openMsgs.map((m) => (
              <li key={m.id} className="rounded-xl bg-lilac-50 p-3">
                <p className="font-medium">{m.name} <span className="font-normal text-plum-900/60">· {m.email} {m.phone} · {formatDate(m.createdAt)}</span></p>
                <p className="mt-1 whitespace-pre-wrap">{m.message}</p>
                <ActionButton action={markMessageHandled.bind(null, m.id)}>Mark as handled</ActionButton>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <form><input name="q" placeholder="Search name, email, phone…" className="input max-w-sm bg-white" /></form>
      <Table head={["Customer", "Contact", "Joined", "Orders", "Spent", "Points", "Birthday", "Consent", ""]}>
        {rows.map(({ u, count, spend }) => (
          <tr key={u.id}>
            <td className="px-4 py-3 font-medium">{u.name}<p className="text-xs font-normal text-plum-900/50">Ref: {u.referralCode}</p></td>
            <td className="px-4 py-3">{u.email}<p className="text-xs text-plum-900/50">{u.phone}</p></td>
            <td className="whitespace-nowrap px-4 py-3">{formatDate(u.createdAt)}</td>
            <td className="px-4 py-3">{count}</td>
            <td className="px-4 py-3 tabular-nums">{inr(spend)}</td>
            <td className="px-4 py-3">{u.loyaltyPoints}</td>
            <td className="whitespace-nowrap px-4 py-3">{u.birthday ? formatDate(u.birthday) : "—"}</td>
            <td className="px-4 py-3 text-xs">{[u.consent.email && "Email", u.consent.whatsapp && "WhatsApp"].filter(Boolean).join(", ") || "—"}</td>
            <td className="whitespace-nowrap px-4 py-3"><ActionButton action={adjustPoints.bind(null, u.id, 100)}>+100 pts</ActionButton> <ActionButton action={adjustPoints.bind(null, u.id, -100)}>−100</ActionButton></td>
          </tr>
        ))}
      </Table>
      {guests.size > 0 && (
        <Panel title="Guest buyers">
          <Table head={["Name", "Phone", "Orders", "Spent"]}>
            {[...guests.values()].map((g) => <tr key={g.phone}><td className="px-4 py-2">{g.name}</td><td className="px-4 py-2">{g.phone}</td><td className="px-4 py-2">{g.count}</td><td className="px-4 py-2">{inr(g.spend)}</td></tr>)}
          </Table>
        </Panel>
      )}
    </div>
  );
}
