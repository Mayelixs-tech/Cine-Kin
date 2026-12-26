import { useMemo, useState } from "react";
import { Download, Mail, Search, Trash2 } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useToast } from "@/components/Toast";
import { StatCard, SectionCard } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/licenseFormat";

export default function NewsletterSection() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const { data: rows = [], isLoading } = trpc.admin.newsletterList.useQuery();
  const [search, setSearch] = useState("");

  const remove = trpc.admin.newsletterDelete.useMutation({
    onSuccess: async () => {
      toast("Abonné supprimé", "success");
      await utils.admin.newsletterList.invalidate();
    },
    onError: (e) => toast(e.message || "Suppression impossible", "error"),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.email.toLowerCase().includes(q));
  }, [rows, search]);

  const exportCsv = () => {
    const header = "id,email,created_at\n";
    const body = filtered
      .map((r) => `${r.id},"${r.email.replace(/"/g, '""')}",${new Date(r.createdAt).toISOString()}`)
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cine-kin-newsletter.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Mail} label="Abonnés Newsletter" value={rows.length} tone="olive" />
      </div>

      <SectionCard
        title="Liste des abonnés"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un e-mail…"
                className="h-9 w-48 rounded-lg border-white/[0.12] bg-[#0A0B0D] pl-8 text-xs text-white sm:w-56"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="h-9 rounded-lg border-white/[0.12] bg-white/[0.03] text-xs text-white hover:bg-white/[0.08]"
            >
              <Download className="mr-1.5 h-3.5 w-3.5 text-[#C8AA6E]" />
              Exporter CSV
            </Button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Adresse e-mail</TableHead>
                <TableHead>Date d&apos;inscription</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : filtered.length ? (
                filtered.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium text-foreground">{sub.email}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(sub.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={() => remove.mutate({ id: sub.id })}
                        disabled={remove.isPending}
                        title="Supprimer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                    Aucun abonné newsletter
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </SectionCard>
    </div>
  );
}
