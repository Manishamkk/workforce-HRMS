import { useParams, Link } from "wouter";
import { 
  useGetWorker, 
  useGetAttendanceLogs, 
  useGetOvertimeSummary,
  getGetWorkerQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner, ErrorState } from "@/components/ui/states";
import { ArrowLeft, UserSquare2, Phone, Calendar, Wallet, Clock, History } from "lucide-react";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { useState } from "react";
import { format } from "date-fns";

export default function WorkerDetail() {
  const { id } = useParams();
  const workerId = Number(id);
  const currentMonth = format(new Date(), "yyyy-MM");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const { data: worker, isLoading: workerLoading, error: workerError } = useGetWorker(workerId, {
    query: { enabled: !!workerId, queryKey: getGetWorkerQueryKey(workerId) }
  });

  const { data: attendanceData, isLoading: attendanceLoading } = useGetAttendanceLogs({
    workerId, size: 20
  });

  const { data: overtime, isLoading: overtimeLoading } = useGetOvertimeSummary(workerId, selectedMonth, {
    query: { enabled: !!workerId }
  });

  if (workerLoading) return <LoadingSpinner />;
  if (workerError || !worker) return <ErrorState message="Worker not found or error loading details." />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/workers" className="p-2 border-2 hover:bg-muted transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">{worker.name}</h1>
          <p className="text-muted-foreground font-mono text-sm">WORKER #{worker.id}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="rounded-none border-2 md:col-span-1">
          <CardHeader className="border-b-2 bg-muted/10 pb-4">
            <CardTitle className="uppercase font-bold text-sm tracking-widest flex items-center gap-2">
              <UserSquare2 className="w-4 h-4" />
              Profile Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y-2 border-b-2 border-t-0">
              <div className="p-4 flex flex-col gap-1">
                <span className="text-xs font-mono text-muted-foreground">STATUS</span>
                <div>
                  <Badge className={`rounded-none font-mono text-[10px] uppercase ${worker.activeStatus ? 'bg-green-500/10 text-green-700' : 'bg-destructive/10 text-destructive'}`}>
                    {worker.activeStatus ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                </div>
              </div>
              <div className="p-4 flex flex-col gap-1">
                <span className="text-xs font-mono text-muted-foreground">DESIGNATION</span>
                <div className="font-bold uppercase tracking-wider">{worker.designation}</div>
              </div>
              <div className="p-4 flex flex-col gap-1">
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-2"><Phone className="w-3 h-3"/> PHONE</span>
                <div className="font-mono text-sm">{worker.phone}</div>
              </div>
              <div className="p-4 flex flex-col gap-1">
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-2"><Wallet className="w-3 h-3"/> DAILY WAGE</span>
                <div className="font-mono font-bold text-lg text-primary">{formatCurrency(worker.dailyWageRate)}</div>
              </div>
              <div className="p-4 flex flex-col gap-1">
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-2"><Calendar className="w-3 h-3"/> JOINED</span>
                <div className="font-mono text-sm">{formatDate(worker.createdAt)}</div>
              </div>
            </div>
            <div className="p-4">
              <Button variant="outline" className="w-full rounded-none border-2 font-bold uppercase tracking-widest">
                Edit Profile
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <Card className="rounded-none border-2">
            <CardHeader className="border-b-2 bg-primary/5 pb-4 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="uppercase font-bold text-sm tracking-widest flex items-center gap-2 text-primary">
                <Clock className="w-4 h-4" />
                Overtime Summary
              </CardTitle>
              <Badge variant="outline" className="rounded-none border-primary text-primary font-mono">{selectedMonth}</Badge>
            </CardHeader>
            <CardContent className="p-6">
              {overtimeLoading ? <LoadingSpinner className="h-24" /> : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-muted-foreground">TOTAL HOURS</p>
                    <p className="text-2xl font-mono font-bold">{overtime?.totalOvertimeHours || 0} <span className="text-sm text-muted-foreground">hrs</span></p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-muted-foreground">TOTAL AMOUNT</p>
                    <p className="text-2xl font-mono font-bold text-primary">{formatCurrency(overtime?.totalOvertimeAmount || 0)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-muted-foreground">PENDING ENTRIES</p>
                    <p className="text-2xl font-mono font-bold">{overtime?.pendingEntries || 0}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-muted-foreground">CAP REMAINING</p>
                    <p className="text-2xl font-mono font-bold">{overtime?.remainingCapHours || 0} <span className="text-sm text-muted-foreground">hrs</span></p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-none border-2">
            <CardHeader className="border-b-2 bg-muted/10 pb-4">
              <CardTitle className="uppercase font-bold text-sm tracking-widest flex items-center gap-2">
                <History className="w-4 h-4" />
                Recent Attendance Log
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {attendanceLoading ? <LoadingSpinner className="h-32" /> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted/50 text-muted-foreground font-mono uppercase text-[10px] border-b-2">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Site</th>
                        <th className="px-4 py-3 font-semibold">Clock In</th>
                        <th className="px-4 py-3 font-semibold">Clock Out</th>
                        <th className="px-4 py-3 font-semibold text-right">Hours</th>
                        <th className="px-4 py-3 font-semibold text-right">OT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(attendanceData?.content || []).map(log => (
                        <tr key={log.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-xs">{formatDate(log.clockInTime)}</td>
                          <td className="px-4 py-3 uppercase text-xs">{log.siteName}</td>
                          <td className="px-4 py-3 font-mono text-xs">{formatDateTime(log.clockInTime).split(' ')[1]}</td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            {log.clockOutTime ? formatDateTime(log.clockOutTime).split(' ')[1] : '--:--'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-medium">
                            {log.totalHoursWorked ? log.totalHoursWorked.toFixed(1) : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-primary">
                            {log.overtimeHours ? `+${log.overtimeHours.toFixed(1)}` : '-'}
                          </td>
                        </tr>
                      ))}
                      {attendanceData?.content.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground font-mono text-sm">
                            NO ATTENDANCE RECORDS FOUND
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
      </div>
    </div>
  );
}
