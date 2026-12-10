import { db } from "@/lib/db";
import type { Coupon } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { PageHead, Panel, Table } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import { DeleteButton } from "@/components/admin/Buttons";
import { deleteCoupon, saveCoupon } from "@/app/admin/actions";

function Fields({ c }: { c?: Coupon }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <label><span className="label">Code</span><input name="code" required defaultValue={c?.code} className="input uppercase" /></label>
      <label><span className="label">Type</span><select name="type" defaultValue={c?.type ?? "percent"} className="input"><option value="percent">% off</option><option value="flat">₹ off</option><option value="freeship">Free shipping</option></select></label>
      <label><span className="label">Value</span><input name="value" type="number" defaultValue={c?.value ?? 10} className="input" /></label>
      <label><span className="label">Min. order (₹)</span><input name="minOrder" type="number" defaultValue={c?.minOrder ?? 0} className="input" /></label>
      <label><span className="label">Max discount (₹)</span><input name="maxDiscount" type="number" defaultValue={c?.maxDiscount ?? ""} className="input" /></label>
      <label><span className="label">Usage limit</span><input name="usageLimit" type="number" defaultValue={c?.usageLimit ?? ""} className="input" placeholder="unlimited" /></label>
      <label><span className="label">Expires on</span><input name="expiresAt" type="date" defaultValue={c?.expiresAt?.slice(0, 10) ?? ""} className="input" /></label>
      <label className="sm:col-span-3 lg:col-span-1"><span className="label">Description (shown to customers)</span><input name="description" defaultValue={c?.description} className="input" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="firstOrderOnly" defaultChecked={c?.firstOrderOnly} className="accent-plum-700" /> First order only</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="accent-plum-700" /> Active</label>
    </div>
  );
}

export default async function Coupons() {
  const coupons = await db.all("coupons");
  return (
    <div className="space-y-6">
      <PageHead title="Discount Coupons" sub="BDAY15 is special: it only works for logged-in customers during their birthday month." />
      <Panel title="Create coupon"><SimpleForm action={saveCoupon} submit="Create coupon"><Fields /></SimpleForm></Panel>
      <Table head={["Code", "Offer", "Min order", "Used", "Expires", "Status", ""]}>
        {coupons.map((c) => (
          <tr key={c.id} className="align-top">
            <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
            <td className="px-4 py-3">{c.description}{c.firstOrderOnly && <span className="ml-1 text-xs text-plum-600">(first order)</span>}
              <details className="mt-2"><summary className="cursor-pointer text-xs text-plum-700 underline">Edit</summary><div className="mt-3 min-w-[600px]"><SimpleForm action={saveCoupon}><Fields c={c} /></SimpleForm></div></details>
            </td>
            <td className="px-4 py-3">₹{c.minOrder}</td>
            <td className="px-4 py-3">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
            <td className="whitespace-nowrap px-4 py-3">{c.expiresAt ? formatDate(c.expiresAt) : "—"}</td>
            <td className="px-4 py-3">{c.active ? "Active" : "Off"}</td>
            <td className="px-4 py-3"><DeleteButton action={deleteCoupon.bind(null, c.id)} label={`Delete coupon ${c.code}?`} /></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
