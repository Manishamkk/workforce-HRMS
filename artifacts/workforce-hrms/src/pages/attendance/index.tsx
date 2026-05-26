import { useState } from "react";
import { 
  useGetActiveAttendances, 
  useGetAttendanceLogs,
  useClockIn,
  useClockOut,
  useListWorkers,
  useListSites,
  getGetActiveAttendancesQueryKey,
  getGetAttendanceLogsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingSpinner, ErrorState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, PlaySquare, Square, AlertTriangle, Search } from "lucide-react";
import { formatDateTime, formatDate } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Attendance() {
  const [activeTab, setActiveTab] = useState<"live" | "log">("live");
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Attendance Control</h1>
          <p className="text-muted-foreground font-mono text-sm">Monitor live shifts and log history.</p>
        </div>
        <div className="flex bg-muted/50 p-1 border-2 rounded-none">
          <Button 
            variant={activeTab === "live" ? "default" : "ghost"} 
            className={`rounded-none font-bold uppercase tracking-wider text-xs ${activeTab === "live" ? "bg-foreground text-background" : ""}`}
            onClick={() => setActiveTab("live")}
          >
            Live Shifts
          </Button>
          <Button 
            variant={activeTab === "log" ? "default" : "ghost"} 
            className={`rounded-none font-bold uppercase tracking-wider text-xs ${activeTab === "log" ? "bg-foreground text-background" : ""}`}
            onClick={() => setActiveTab("log")}
          >
            History Log
          </Button>
        </div>
      </div>

      {activeTab === "live" ? <LiveAttendance /> : <AttendanceLog />}
    </div>
  );
}

function LiveAttendance() {
  const { data: activeAttendances, isLoading, error } = useGetActiveAttendances();
  const { data: workers } = useListWorkers({ activeOnly: true });
  const { data: sites } = useListSites({ activeOnly: true });
  
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
  const [selectedSiteId, setSelectedSiteId] = useState<string>("");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const clockInMutation = useClockIn();
  const clockOutMutation = useClockOut();

  const handleClockIn = () => {
    if (!selectedWorkerId || !selectedSiteId) return;
    
    clockInMutation.mutate({
      data: {
        workerId: Number(selectedWorkerId),
        siteId: Number(selectedSiteId)
      }
    }, {
      onSuccess: () => {
        toast({ title: "Clocked in successfully", variant: "default" });
        setSelectedWorkerId("");
        queryClient.invalidateQueries({ queryKey: getGetActiveAttendancesQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Failed to clock in", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleClockOut = (workerId: number) => {
    clockOutMutation.mutate({
      data: { workerId }
    }, {
      onSuccess: () => {
        toast({ title: "Clocked out successfully", variant: "default" });
        queryClient.invalidateQueries({ queryKey: getGetActiveAttendancesQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Failed to clock out", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Action Panel */}
      <Card className="rounded-none border-2 md:col-span-1 h-fit">
        <CardHeader className="border-b-2 bg-muted/10 pb-4">
          <CardTitle className="uppercase font-bold text-sm tracking-widest flex items-center gap-2">
            <PlaySquare className="w-4 h-4" />
            New Shift Action
          </CardTitle>
          <CardDescription className="font-mono text-xs">Clock in a worker to a site</CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <Label className="font-mono text-xs uppercase text-muted-foreground">Select Site</Label>
            <Select value={selectedSiteId} onValueChange={setSelectedSiteId}>
              <SelectTrigger className="rounded-none border-2 h-12 font-bold uppercase text-sm">
                <SelectValue placeholder="-- CHOOSE SITE --" />
              </SelectTrigger>
              <SelectContent rounded-none>
                {sites?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.siteName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label className="font-mono text-xs uppercase text-muted-foreground">Select Worker</Label>
            <Select value={selectedWorkerId} onValueChange={setSelectedWorkerId}>
              <SelectTrigger className="rounded-none border-2 h-12 font-bold uppercase text-sm">
                <SelectValue placeholder="-- CHOOSE WORKER --" />
              </SelectTrigger>
              <SelectContent rounded-none>
                {workers?.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name} ({w.designation})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <Button 
            className="w-full h-14 rounded-none font-bold text-lg uppercase tracking-widest mt-4"
            disabled={!selectedWorkerId || !selectedSiteId || clockInMutation.isPending}
            onClick={handleClockIn}
          >
            {clockInMutation.isPending ? "PROCESSING..." : "CLOCK IN"}
          </Button>
        </CardContent>
      </Card>

      {/* Live Table */}
      <Card className="rounded-none border-2 md:col-span-2">
        <CardHeader className="border-b-2 bg-primary/5 pb-4">
          <CardTitle className="uppercase font-bold text-sm tracking-widest flex items-center justify-between text-primary">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
              </span>
              Active Shifts
            </div>
            <Badge variant="outline" className="font-mono rounded-none border-primary bg-primary text-primary-foreground">{activeAttendances?.length || 0}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? <LoadingSpinner className="h-40" /> : error ? <ErrorState /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted text-muted-foreground font-mono uppercase text-xs border-b-2">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Worker</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Time In</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeAttendances || []).map(att => (
                    <tr key={att.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-foreground uppercase">{att.workerName}</div>
                        <div className="text-muted-foreground font-mono text-[10px]">ID: {att.workerId}</div>
                      </td>
                      <td className="px-4 py-3 uppercase text-xs font-bold">{att.siteName}</td>
                      <td className="px-4 py-3 font-mono text-xs">{formatDateTime(att.clockInTime)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          className="rounded-none font-bold uppercase tracking-wider text-xs"
                          onClick={() => handleClockOut(att.workerId)}
                          disabled={clockOutMutation.isPending}
                        >
                          <Square className="w-3 h-3 mr-1 fill-current" />
                          CLOCK OUT
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {(!activeAttendances || activeAttendances.length === 0) && (
                    <tr>
                      <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground font-mono text-sm">
                        NO ACTIVE SHIFTS AT THIS TIME
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AttendanceLog() {
  const [workerFilter, setWorkerFilter] = useState("");
  const { data: pagedData, isLoading, error } = useGetAttendanceLogs({});

  return (
    <Card className="rounded-none border-2">
      <div className="p-4 border-b-2 flex flex-col sm:flex-row gap-4 bg-muted/20">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Filter by worker ID..." 
            className="pl-9 rounded-none border-2 h-10 font-mono"
            value={workerFilter}
            onChange={e => setWorkerFilter(e.target.value)}
          />
        </div>
        <Input type="date" className="rounded-none border-2 h-10 w-full sm:w-48 font-mono" placeholder="From Date" />
        <Input type="date" className="rounded-none border-2 h-10 w-full sm:w-48 font-mono" placeholder="To Date" />
        <Button className="rounded-none font-bold uppercase tracking-wider h-10 w-full sm:w-auto px-8">Filter</Button>
      </div>

      {isLoading ? <LoadingSpinner className="h-64" /> : error ? <ErrorState /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted text-muted-foreground font-mono uppercase text-xs border-b-2">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Worker</th>
                <th className="px-4 py-3 font-semibold">Site</th>
                <th className="px-4 py-3 font-semibold">In</th>
                <th className="px-4 py-3 font-semibold">Out</th>
                <th className="px-4 py-3 font-semibold text-right">Hrs</th>
                <th className="px-4 py-3 font-semibold text-right">OT</th>
                <th className="px-4 py-3 font-semibold text-center">Flag</th>
              </tr>
            </thead>
            <tbody>
              {(pagedData?.content || []).map(log => (
                <tr key={log.id} className={`border-b border-border/50 hover:bg-muted/10 transition-colors ${log.flaggedForReview ? 'bg-destructive/5' : ''}`}>
                  <td className="px-4 py-3 font-mono font-bold text-xs">{formatDate(log.clockInTime)}</td>
                  <td className="px-4 py-3 uppercase text-xs font-bold">{log.workerName}</td>
                  <td className="px-4 py-3 uppercase text-[10px]">{log.siteName}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{formatDateTime(log.clockInTime).split(' ')[1]}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{log.clockOutTime ? formatDateTime(log.clockOutTime).split(' ')[1] : '--:--'}</td>
                  <td className="px-4 py-3 text-right font-mono font-medium">{log.totalHoursWorked ? log.totalHoursWorked.toFixed(1) : '-'}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-primary">{log.overtimeHours ? `+${log.overtimeHours.toFixed(1)}` : '-'}</td>
                  <td className="px-4 py-3 text-center">
                    {log.flaggedForReview && <AlertTriangle className="w-4 h-4 text-destructive mx-auto" />}
                  </td>
                </tr>
              ))}
              {(!pagedData?.content || pagedData.content.length === 0) && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground font-mono text-sm">
                    NO LOGS FOUND FOR CRITERIA
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
