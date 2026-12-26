import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  MessageCircle,
  Search,
  XCircle,
} from "lucide-react";
import { trpc } from "@/providers/trpc";
import { StatCard, SectionCard } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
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

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  accepted: {
    label: "Confirmé",
    className: "border-[#8A9E79]/40 bg-[#738564]/20 text-[#A5B796]",
  },
  pending: {
    label: "En attente",
    className: "border-[#C8AA6E]/35 bg-[#C8AA6E]/12 text-[#DEC696]",
  },
  initiated: {
    label: "Initialisé",
    className: "border-white/15 bg-white/5 text-white/60",
  },
  refused: {
    label: "Refusé",
    className: "border-red-500/30 bg-red-500/10 text-red-400",
  },
  expired: {
    label: "Expiré",
    className: "border-white/15 bg-white/5 text-white/50",
  },
  cancelled: {
    label: "Annulé",
    className: "border-red-500/25 bg-red-500/10 text-red-300",
  },
};

export default function PaymentsSection() {
  const { data: rows = [], isLoading } = trpc.admin.paymentList.useQuery();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const stats = useMemo(() => {
    let revenueUsd = 0;
    let accepted = 0;
    let pending = 0;
    let failed = 0;
    for (const r of rows) {
      if (r.status === "accepted") {
        accepted += 1;
        if (r.currency.toUpperCase() === "USD") revenueUsd += Number(r.amount) || 0;
      } else if (r.status === "pending" || r.status === "initiated") {
        pending += 1;
      } else {
        failed += 1;
      }
    }
    return { revenueUsd, accepted, pending, failed };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.merchantTransactionId.toLowerCase().includes(q) ||
        (r.customerName ?? "").toLowerCase().includes(q) ||
        (r.customerPhone ?? "").toLowerCase().includes(q) ||
        (r.planName ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={DollarSign}
          label="Revenu encaissé (USD)"
          value={`${stats.revenueUsd} $`}
          tone="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Paiements confirmés"
          value={stats.accepted}
          tone="emerald"
        />
        <StatCard
          icon={Clock}
          label="En attente"
          value={stats.pending}
          tone="olive"
        />
        <StatCard
          icon={XCircle}
          label="Annulés / Refusés"
          value={stats.failed}
          tone="blue"
        />
      </div>

      <SectionCard
        title="Transactions OPTGateway"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Référence, client, tél…"
                className="h-9 w-48 rounded-lg border-white/[0.12] bg-[#0A0B0D] pl-8 text-xs text-white sm:w-56"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrer par statut"
              className="h-9 rounded-lg border border-white/[0.12] bg-[#0A0B0D] px-2.5 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8AA6E]"
            >
              <option value="all">Tous les statuts</option>
              <option value="accepted">Confirmés</option>
              <option value="pending">En attente</option>
              <option value="refused">Refusés</option>
              <option value="cancelled">Annulés</option>
              <option value="expired">Expirés</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Référence</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Formule</TableHead>
                <TableHead>Montant</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    Chargement des paiements…
                  </TableCell>
                </TableRow>
              ) : filtered.length ? (
                filtered.map((p) => {
                  const badge = STATUS_BADGES[p.status] ?? STATUS_BADGES.initiated;
                  const cleanPhone = (p.customerPhone ?? "").replace(/[^\d]/g, "");
                  const waHref = cleanPhone
                    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                        `Bonjour ${p.customerName ?? ""}, nous confirmons la réception de votre paiement (${p.amount} ${p.currency} · Réf ${p.merchantTransactionId}) pour ${p.planName ?? "Ciné Kin Premium"}. Voici vos accès :`,
                      )}`
                    : null;

                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs text-white/85">
                        <div className="flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-[#C8AA6E]" />
                          {p.merchantTransactionId}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{p.customerName ?? "—"}</div>
                        <div className="text-xs text-muted-foreground">{p.customerPhone ?? p.customerEmail ?? ""}</div>
                      </TableCell>
                      <TableCell>{p.planName ?? "—"}</TableCell>
                      <TableCell className="font-semibold tabular-nums text-[#DEC696]">
                        {p.amount} {p.currency}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={badge.className}>
                          {badge.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(p.paidAt ?? p.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {waHref ? (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#25D366]/30 bg-[#25D366]/10 px-2.5 py-1 text-xs font-medium text-[#5EE88E] hover:bg-[#25D366]/20"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        ) : (
                          <span className="text-xs text-white/30">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    Aucune transaction enregistrée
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
