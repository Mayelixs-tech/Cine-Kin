import { useMemo } from "react";
import { Coins, DollarSign, Mail, MonitorSmartphone, ShoppingCart, Zap } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { StatCard, SectionCard } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  computeStatus,
  licenseLabel,
  formatDate,
  formatDateTime,
} from "@/lib/licenseFormat";

function isThisMonth(d: Date | string | null | undefined): boolean {
  if (!d) return false;
  const date = new Date(d);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

export default function OverviewSection() {
  const clients = trpc.admin.appClientList.useQuery();
  const orders = trpc.admin.orderList.useQuery();
  const payments = trpc.admin.paymentList.useQuery();
  const activations = trpc.admin.activationList.useQuery();
  const resellers = trpc.admin.resellerList.useQuery();
  const newsletter = trpc.admin.newsletterList.useQuery();

  const clientNames = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of clients.data ?? []) map.set(c.id, c.name || c.email || c.mac);
    return map;
  }, [clients.data]);

  const activeClients = (clients.data ?? []).filter((c) => computeStatus(c) === "active").length;
  const ordersThisMonth = (orders.data ?? []).filter((o) => isThisMonth(o.createdAt)).length;
  const activationsThisMonth = (activations.data ?? []).filter((a) => isThisMonth(a.createdAt)).length;
  const creditsInCirculation = (resellers.data ?? []).reduce((sum, r) => sum + r.credits, 0);
  const confirmedRevenueUsd = (payments.data ?? [])
    .filter((p) => p.status === "accepted" && p.currency.toUpperCase() === "USD")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const newsletterCount = newsletter.data?.length ?? 0;

  const latestOrders = (orders.data ?? []).slice(0, 5);
  const latestActivations = (activations.data ?? []).slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={DollarSign} label="Revenu encaissé (USD)" value={`${confirmedRevenueUsd} $`} tone="amber" />
        <StatCard icon={MonitorSmartphone} label="Appareils actifs" value={activeClients} tone="emerald" />
        <StatCard icon={ShoppingCart} label="Commandes du mois" value={ordersThisMonth} tone="olive" />
        <StatCard icon={Zap} label="Activations du mois" value={activationsThisMonth} tone="blue" />
        <StatCard icon={Coins} label="Crédits revendeurs" value={creditsInCirculation} tone="amber" />
        <StatCard icon={Mail} label="Abonnés Newsletter" value={newsletterCount} tone="olive" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Dernières commandes">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Formule</TableHead>
                  <TableHead>Prix</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {latestOrders.length ? (
                  latestOrders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-medium text-foreground">{o.customerName}</TableCell>
                      <TableCell>{o.planName}</TableCell>
                      <TableCell>{o.price}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(o.createdAt)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                      Aucune commande
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </SectionCard>

        <SectionCard title="Dernières activations">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Appareil</TableHead>
                  <TableHead>Licence</TableHead>
                  <TableHead>Par</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {latestActivations.length ? (
                  latestActivations.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium text-foreground">
                        {clientNames.get(a.appClientId) ?? a.mac}
                      </TableCell>
                      <TableCell>{licenseLabel(a.licenseType)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            a.activatedByType === "admin"
                              ? "border-blue-500/30 bg-blue-500/10 text-blue-400"
                              : "border-[#C8AA6E]/30 bg-[#738564]/14 text-[#C8AA6E]"
                          }
                        >
                          {a.activatedByType === "admin" ? "Admin" : "Revendeur"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDateTime(a.createdAt)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                      Aucune activation
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
