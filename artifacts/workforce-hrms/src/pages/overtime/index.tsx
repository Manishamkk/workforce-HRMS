import { useState } from "react";
import { 
  useListOvertimeEntries, 
  useSettleOvertime,
  getListOvertimeEntriesQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoadingSpinner, ErrorState } from "@/components/ui/states";
import { Wallet, Search, CheckCircle2, CircleDashed } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Overtime() {
  const currentMonth = format(new Date(), "yyyy-MM");
  const [month, setMonth] = useState(currentMonth);
  const [statusFilter, setStatusFilter] = useState<"all" | "PENDING" | "SETTLED">("all");
  const [workerSearch, setWorkerSearch] = useState("");
  
  const { data: entries, isLoading, error } = useListOvertimeEntries({
    month: month,
    status: statusFilter !== "all" ? statusFilter as any : undefined,
  });

  const settleMutation = useSettleOvertime();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSettle = (workerId: number) => {
    settleMutation.mutate({ workerId, month }, {
      onSuccess: (data) => {
        toast({ 
          title: "Settlement Successful", 
          description: `Settled ${data.settledEntries} entries for ${formatCurrency(data.totalAmountSettled)}`
        });
        queryClient.invalidateQueries({ queryKey: getListOvertimeEntriesQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Settlement Failed", description: err.message, variant: "destructive" });
      }
    });
  };

  const filteredEntries = entries?.filter(e => 
    e.workerName.toLowerCase().includes(workerSearch.toLowerCase()) ||
    e.workerId.toString() === workerSearch
  ) || [];

  // Group by worker to easily calculate pending amount per worker for mass settle button
  const workersPendingAmounts = filteredEntries
    .filter(e => e.settlementStatus === "PENDING")
    .reduce((acc, entry) => {
      acc[entry.workerId] = (acc[entry.workerId] || 0) + entry.amount;
      return acc;
    }, {} as Record<number, number>);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Overtime Settlement</h1>
          <p className="text-muted-foreground font-mono text-sm">Review OT hours and process payouts.</p>
        </div>
      </div>

      <Card className="rounded-none border-2">
        <div className="p-4 border-b-2 flex flex-col sm:flex-row gap-4 bg-muted/20">
          <Input 
            type="month" 
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-none border-2 h-10 font-mono w-full sm:w-48" 
          />
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Filter by worker name or ID..." 
              className="pl-9 rounded-none border-2 h-10 font-mono"
              value={workerSearch}
              onChange={e => setWorkerSearch(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="rounded-none border-2 h-10 font-bold uppercase text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent rounded-none>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending Only</SelectItem>
                <SelectItem value="SETTLED">Settled Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? <LoadingSpinner className="h-64" /> : error ? <ErrorState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted text-muted-foreground font-mono uppercase text-xs border-b-2">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Worker</th>
                  <th className="px-4 py-3 font-semibold text-right">OT Hours</th>
                  <th className="px-4 py-3 font-semibold text-right">Rate</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map(entry => (
                  <tr key={entry.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-xs">{formatDate(entry.overtimeDate)}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold uppercase text-xs">{entry.workerName}</div>
                      <div className="text-muted-foreground font-mono text-[10px]">ID: {entry.workerId}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-primary">+{entry.overtimeHours.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">{formatCurrency(entry.overtimeRateApplied)}/hr</td>
                    <td className="px-4 py-3 text-right font-mono font-bold">{formatCurrency(entry.amount)}</td>
                    <td className="px-4 py-3 text-center">
                      {entry.settlementStatus === "SETTLED" ? (
                        <Badge className="rounded-none bg-green-500/10 text-green-700 hover:bg-green-500/20 font-mono text-[10px]">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> SETTLED
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="rounded-none border-primary text-primary font-mono text-[10px]">
                          <CircleDashed className="w-3 h-3 mr-1" /> PENDING
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {entry.settlementStatus === "PENDING" && workersPendingAmounts[entry.workerId] > 0 && (
                        <Button 
                          size="sm" 
                          className="rounded-none font-bold uppercase tracking-widest text-[10px] h-7"
                          onClick={() => handleSettle(entry.workerId)}
                          disabled={settleMutation.isPending}
                        >
                          Settle {formatCurrency(workersPendingAmounts[entry.workerId])}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredEntries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground font-mono text-sm">
                      NO OVERTIME ENTRIES FOUND
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
