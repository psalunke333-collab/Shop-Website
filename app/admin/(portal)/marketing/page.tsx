import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, inr, waLink } from "@/lib/format";
import { SITE_URL } from "@/lib/site";
import { PageHead, Panel, Table } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import { ActionButton } from "@/components/admin/Buttons";
import { broadcast, sendCartReminder } from "@/app/admin/actions";

export default async function Marketing() {
  const [carts, users, products, notify, subs, outbox] = await Promise.all([db.all("carts"), db.all("users"), db.all("products"), db.all("notifyRequests"), db.all("subscribers"), db.all("outbox")]);
  const now = Date.now();
  const abandoned = carts
    .map((c) => {
      const u = users.find((x) => x.id === c.userId);
      const value = c.lines.reduce((s, l) => { const p = products.find((x) => x.id === l.productId); return s + (p ? (p.salePrice ?? p.price) * l.qty : 0); }, 0);
      return { c, u, value, hours: (now - new Date(c.updatedAt).getTime()) / 3600000 };
    })
    .filter((x) => x.u && x.hours >= 1)
    .sort((a, b) => b.value - a.value);
  const pendingNotify = notify.filter((n) => !n.notified);
  const upcomingBirthdays = users.filter((u) => u.birthday && new Date(u.birthday).getMonth() === new Date().getMonth());
  const upcomingAnniv = users.filter((u) => u.anniversary && new Date(u.anniversary).getMonth() === new Date().getMonth());
  const csv = "data:text/csv;charset=utf-8," + encodeURIComponent("email,source,date\n" + subs.map((s) => `${s.email},${s.source},${s.createdAt}`).join("\n"));

  return (
    <div className="space-y-6">
      <PageHead title="Marketing" sub="Abandoned carts, back-in-stock requests, campaigns and customer celebrations." />

      <Panel title={`Abandoned carts (${abandoned.length})`}>
        <p className="mb-3 text-xs text-plum-900/60">Logged-in customers with items left in their bag for over an hour. “Send reminder” only messages customers who opted in; the WhatsApp link opens a chat for you to send manually.</p>
        <Table head={["Customer", "Items", "Value", "Last active", "Reminded", ""]}>
          {abandoned.map(({ c, u, value }) => (
            <tr key={c.id}>
              <td className="px-4 py-2">{u!.name}<p className="text-xs text-plum-900/50">{u!.email}</p></td>
              <td className="px-4 py-2 text-xs">{c.lines.map((l) => products.find((p) => p.id === l.productId)?.name).filter(Boolean).join(", ")}</td>
              <td className="px-4 py-2">{inr(value)}</td>
              <td className="whitespace-nowrap px-4 py-2">{formatDate(c.updatedAt)}</td>
              <td className="px-4 py-2">{c.remindedAt ? formatDate(c.remindedAt) : "—"}</td>
              <td className="whitespace-nowrap px-4 py-2">
                <ActionButton action={sendCartReminder.bind(null, u!.id)}>Send reminder</ActionButton>
                {u!.phone && <> · <a className="text-xs text-green-700 underline" target="_blank" rel="noopener noreferrer" href={waLink("91" + u!.phone.replace(/\D/g, "").slice(-10), `Hi ${u!.name.split(" ")[0]}, you left some lovely styles in your bag at APARNA COLLECTIONS 💜 ${SITE_URL}/cart`)}>WhatsApp</a></>}
              </td>
            </tr>
          ))}
        </Table>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Send a campaign (new arrivals, festive sale…)">
          <SimpleForm action={broadcast} submit="Send to subscribers" className="space-y-3">
            <input name="subject" placeholder="Subject, e.g. ✨ Diwali Collection is here" className="input" />
            <textarea name="body" rows={5} placeholder="Message…" className="input" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="whatsapp" className="accent-plum-700" /> Also send on WhatsApp to customers who opted in</label>
            <p className="text-xs text-plum-900/50">Only goes to people who subscribed or opted in. Needs RESEND / WhatsApp Cloud API keys to actually deliver – otherwise messages are logged below as “skipped”.</p>
          </SimpleForm>
        </Panel>
        <Panel title={`Newsletter subscribers (${subs.length})`} action={<a href={csv} download="subscribers.csv" className="text-xs text-plum-700 underline">Export CSV</a>}>
          <ul className="max-h-64 space-y-1 overflow-y-auto text-sm">{subs.slice().reverse().map((s) => <li key={s.id} className="flex justify-between"><span>{s.email}</span><span className="text-xs text-plum-900/50">{s.source} · {formatDate(s.createdAt)}</span></li>)}</ul>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`“Notify me” requests (${pendingNotify.length} waiting)`}>
          <p className="mb-2 text-xs text-plum-900/60">Customers are notified automatically when you restock the product/size.</p>
          <ul className="space-y-1 text-sm">
            {pendingNotify.map((n) => { const p = products.find((x) => x.id === n.productId); return <li key={n.id}>{p ? <Link href={`/admin/products/${p.id}`} className="underline">{p.name}</Link> : "?"}{n.size ? ` (${n.size})` : ""} – {n.email ?? n.phone}</li>; })}
            {!pendingNotify.length && <li className="text-plum-900/50">None right now.</li>}
          </ul>
        </Panel>
        <Panel title="Birthdays & anniversaries this month">
          <ul className="space-y-1 text-sm">
            {upcomingBirthdays.map((u) => <li key={u.id}>🎂 {u.name} – {formatDate(u.birthday!)} {u.phone && <a className="text-xs text-green-700 underline" target="_blank" rel="noopener noreferrer" href={waLink("91" + u.phone.replace(/\D/g, "").slice(-10), `Happy Birthday ${u.name.split(" ")[0]}! 🎂 Enjoy 15% off this month at APARNA COLLECTIONS with code BDAY15 💜`)}>Send wishes</a>}</li>)}
            {upcomingAnniv.map((u) => <li key={u.id + "a"}>💍 {u.name} – {formatDate(u.anniversary!)}</li>)}
            {!upcomingBirthdays.length && !upcomingAnniv.length && <li className="text-plum-900/50">No celebrations this month.</li>}
          </ul>
        </Panel>
      </div>

      <Panel title="Message log">
        <Table head={["When", "Channel", "To", "Message", "Status"]}>
          {outbox.slice(-30).reverse().map((m) => (
            <tr key={m.id}>
              <td className="whitespace-nowrap px-4 py-2">{formatDate(m.createdAt)}</td>
              <td className="px-4 py-2">{m.channel}</td>
              <td className="px-4 py-2">{m.to}</td>
              <td className="max-w-md truncate px-4 py-2 text-xs">{m.subject ?? m.body}</td>
              <td className="px-4 py-2 text-xs">{m.status}{m.reason ? ` – ${m.reason}` : ""}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  );
}
