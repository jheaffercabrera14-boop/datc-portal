import { createClient } from "@/lib/supabase/server";
import { CURRENT_TERM } from "@/lib/config";
import { generateBillingReport } from "@/lib/actions/billing";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function BillingPage() {
  const { data } = await createClient().from("government_billing_reports").select("*").order("created_at", { ascending: false });
  const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Government billing</h1>
      <Card><CardHeader><CardTitle>Generate liquidation report</CardTitle></CardHeader>
        <CardContent>
          <form action={generateBillingReport} className="flex flex-wrap items-end gap-4">
            <label className="text-sm">School year<input name="schoolYear" defaultValue={CURRENT_TERM.schoolYear} pattern="\d{4}-\d{4}" className="mt-1 block h-10 rounded-md border border-forest/30 px-3" /></label>
            <label className="text-sm">Semester
              <select name="semester" defaultValue={CURRENT_TERM.semester} className="mt-1 block h-10 rounded-md border border-forest/30 bg-white px-3">
                <option>1st</option><option>2nd</option><option>Summer</option></select></label>
            <Button type="submit">Generate report</Button>
          </form>
        </CardContent></Card>

      <Card><CardHeader><CardTitle>Past reports</CardTitle></CardHeader>
        <CardContent>
          {(data ?? []).length === 0 ? <p>No reports yet. Generate one above to start a claim.</p> : (
            <table className="w-full text-sm"><thead><tr className="text-left"><th className="py-2">Period</th><th>Students</th><th>Subsidy claimed</th><th /></tr></thead>
              <tbody>{data!.map((r) => (
                <tr key={r.id} className="border-t border-forest/10"><td className="py-2">{r.report_period}</td><td>{r.total_students}</td>
                  <td>{peso.format(Number(r.total_subsidy_claimed))}</td>
                  <td className="text-right"><a className="text-forest underline" href={r.pdf_url ?? "#"}>Download CSV</a></td></tr>))}</tbody></table>)}
        </CardContent></Card>
    </div>
  );
}
