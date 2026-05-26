import { useState } from "react";
import { 
  useListWorkers, 
  useCreateWorker, 
  getListWorkersQueryKey, 
  useToggleWorkerStatus 
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner, ErrorState } from "@/components/ui/states";
import { Link } from "wouter";
import { Plus, Search, MoreVertical, Power, PowerOff } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
const WorkerInputDesignation = ["MASON", "ELECTRICIAN", "PLUMBER", "SUPERVISOR", "HELPER"] as const;
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function WorkersList() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [designationFilter, setDesignationFilter] = useState<string>("all");
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newWorker, setNewWorker] = useState({
    name: "",
    phone: "",
    designation: "" as WorkerInputDesignation,
    dailyWageRate: ""
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: workers, isLoading, error } = useListWorkers({
    activeOnly: statusFilter === "active" ? true : undefined,
    designation: designationFilter !== "all" ? designationFilter : undefined,
  });

  const toggleStatus = useToggleWorkerStatus();
  const createWorker = useCreateWorker();

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorState message="Failed to load workers." />;

  const filteredWorkers = workers?.filter(w => 
    w.name.toLowerCase().includes(search.toLowerCase()) || 
    w.phone.includes(search)
  ) || [];

  const handleToggleStatus = (id: number) => {
    toggleStatus.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWorkersQueryKey() });
      }
    });
  };

  const handleAddWorker = (e: React.FormEvent) => {
    e.preventDefault();
    createWorker.mutate({
      data: {
        name: newWorker.name,
        phone: newWorker.phone,
        designation: newWorker.designation,
        dailyWageRate: Number(newWorker.dailyWageRate)
      }
    }, {
      onSuccess: () => {
        toast({ title: "Worker Registered" });
        setIsAddOpen(false);
        setNewWorker({ name: "", phone: "", designation: "" as WorkerInputDesignation, dailyWageRate: "" });
        queryClient.invalidateQueries({ queryKey: getListWorkersQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Workforce Registry</h1>
          <p className="text-muted-foreground font-mono text-sm">Manage field personnel and daily wage rates.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground font-bold rounded-none uppercase tracking-wider">
              <Plus className="w-4 h-4 mr-2" />
              Register Worker
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-none border-2">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-widest font-bold border-b-2 pb-2">Register New Worker</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddWorker} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Full Name</Label>
                <Input 
                  required
                  className="rounded-none border-2 font-mono"
                  value={newWorker.name}
                  onChange={e => setNewWorker({...newWorker, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Phone Number</Label>
                <Input 
                  required
                  className="rounded-none border-2 font-mono"
                  value={newWorker.phone}
                  onChange={e => setNewWorker({...newWorker, phone: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Designation</Label>
                <Select required value={newWorker.designation} onValueChange={(v: any) => setNewWorker({...newWorker, designation: v})}>
                  <SelectTrigger className="rounded-none border-2 font-mono">
                    <SelectValue placeholder="Select Designation" />
                  </SelectTrigger>
                  <SelectContent rounded-none>
                    {Object.values(WorkerInputDesignation).map(d => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Daily Wage Rate ($)</Label>
                <Input 
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  className="rounded-none border-2 font-mono"
                  value={newWorker.dailyWageRate}
                  onChange={e => setNewWorker({...newWorker, dailyWageRate: e.target.value})}
                />
              </div>
              <Button 
                type="submit" 
                className="w-full rounded-none font-bold uppercase tracking-widest h-12"
                disabled={createWorker.isPending}
              >
                {createWorker.isPending ? "PROCESSING..." : "REGISTER WORKER"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

      </div>

      <Card className="rounded-none border-2">
        <div className="p-4 border-b-2 flex flex-col sm:flex-row gap-4 bg-muted/20">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or phone..." 
              className="pl-9 rounded-none border-2 h-10 font-mono"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="rounded-none border-2 h-10 font-mono">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent rounded-none>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-48">
            <Select value={designationFilter} onValueChange={setDesignationFilter}>
              <SelectTrigger className="rounded-none border-2 h-10 font-mono">
                <SelectValue placeholder="Designation" />
              </SelectTrigger>
              <SelectContent rounded-none>
                <SelectItem value="all">All Designations</SelectItem>
                {Object.values(WorkerInputDesignation).map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted text-muted-foreground font-mono uppercase text-xs border-b-2">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Name / Phone</th>
                <th className="px-4 py-3 font-semibold">Designation</th>
                <th className="px-4 py-3 font-semibold text-right">Daily Rate</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredWorkers.map(worker => (
                <tr key={worker.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                  <td className="px-4 py-3 font-mono text-muted-foreground">#{worker.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-foreground uppercase tracking-tight">{worker.name}</div>
                    <div className="text-muted-foreground font-mono text-xs">{worker.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="rounded-none font-mono text-[10px] uppercase border-primary text-primary">
                      {worker.designation}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium">
                    {formatCurrency(worker.dailyWageRate)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={`rounded-none font-mono text-[10px] uppercase ${worker.activeStatus ? 'bg-green-500/10 text-green-700 hover:bg-green-500/20' : 'bg-destructive/10 text-destructive hover:bg-destructive/20'}`}>
                      {worker.activeStatus ? 'ACTIVE' : 'INACTIVE'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {formatDate(worker.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-none border" onClick={() => handleToggleStatus(worker.id)}>
                        {worker.activeStatus ? <PowerOff className="h-4 w-4 text-destructive" /> : <Power className="h-4 w-4 text-green-600" />}
                      </Button>
                      <Link href={`/workers/${worker.id}`} className="inline-flex items-center justify-center h-8 w-8 rounded-none border bg-muted/50 hover:bg-muted transition-colors">
                        <MoreVertical className="h-4 w-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredWorkers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground font-mono text-sm uppercase">
                    NO WORKERS FOUND MATCHING CRITERIA
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
