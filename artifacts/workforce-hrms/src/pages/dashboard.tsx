import { useGetDashboardStats, useGetRecentActivity, useGetDesignationBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSpinner, ErrorState } from "@/components/ui/states";
import { Users, Building2, MapPin, AlertTriangle, Clock, History } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading, error: statsError } = useGetDashboardStats();
  const { data: recentActivity, isLoading: activityLoading } = useGetRecentActivity({ limit: 5 });
  const { data: designationBreakdown, isLoading: breakdownLoading } = useGetDesignationBreakdown();
  
  if (statsLoading) return <LoadingSpinner />;
  if (statsError) return <ErrorState message="Could not load dashboard statistics." />;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight uppercase">System Overview</h1>
        <p className="text-muted-foreground font-mono text-sm">Live operations data across all sites.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-none border-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 border-b-2 bg-muted/10">
            <CardTitle className="text-xs font-mono font-bold tracking-wider uppercase">Active Shifts</CardTitle>
            <Clock className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-4xl font-bold font-mono text-primary">{stats?.currentlyClockedIn || 0}</div>
            <p className="text-xs font-mono text-muted-foreground mt-2 uppercase">
              Clocked in right now
            </p>
          </CardContent>
        </Card>
        
        <Card className="rounded-none border-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 border-b-2 bg-muted/10">
            <CardTitle className="text-xs font-mono font-bold tracking-wider uppercase">Today's Footfall</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-4xl font-bold font-mono">{stats?.todayAttendanceCount || 0}</div>
            <p className="text-xs font-mono text-muted-foreground mt-2 uppercase">
              Total present today
            </p>
          </CardContent>
        </Card>
        
        <Card className="rounded-none border-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 border-b-2 bg-muted/10">
            <CardTitle className="text-xs font-mono font-bold tracking-wider uppercase">Active Sites</CardTitle>
            <MapPin className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-4xl font-bold font-mono">{stats?.activeSites || 0}</div>
            <p className="text-xs font-mono text-muted-foreground mt-2 uppercase">
              Out of {stats?.totalSites || 0} total sites
            </p>
          </CardContent>
        </Card>

        <Card className="border-destructive/50 bg-destructive/5 rounded-none border-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 border-b-2 border-destructive/20 bg-destructive/10">
            <CardTitle className="text-xs font-mono font-bold tracking-wider uppercase text-destructive">Flagged Review</CardTitle>
            <AlertTriangle className="w-4 h-4 text-destructive" />
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-4xl font-bold font-mono text-destructive">{stats?.flaggedCount || 0}</div>
            <p className="text-xs font-mono text-destructive/80 mt-2 uppercase">
              Action required
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-none border-2">
          <CardHeader className="border-b-2 bg-muted/10">
            <CardTitle className="text-sm font-bold tracking-wider uppercase flex items-center gap-2">
              <History className="w-4 h-4" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {activityLoading ? <LoadingSpinner /> : (
              <div className="divide-y-2">
                {recentActivity?.map((activity, i) => (
                  <div key={i} className="p-4 flex gap-4 hover:bg-muted/5 transition-colors">
                    <div className="w-12 h-12 bg-muted border-2 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="font-bold text-sm uppercase">{activity.workerName}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {activity.type === 'CLOCK_IN' ? 'CLOCKED IN AT' : 'CLOCKED OUT FROM'} <span className="font-bold text-foreground">{activity.siteName}</span>
                      </div>
                    </div>
                    <div className="text-xs font-mono text-muted-foreground text-right whitespace-nowrap">
                      {formatDateTime(activity.timestamp).split(' ')[1]}
                    </div>
                  </div>
                ))}
                {(!recentActivity || recentActivity.length === 0) && (
                   <div className="p-8 text-center text-muted-foreground font-mono text-sm uppercase">No recent activity</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-none border-2">
          <CardHeader className="border-b-2 bg-muted/10">
            <CardTitle className="text-sm font-bold tracking-wider uppercase flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Workforce Composition
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {breakdownLoading ? <LoadingSpinner className="h-[300px]" /> : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={designationBreakdown || []} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" hide />
                    <YAxis dataKey="designation" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontFamily: 'monospace', fill: 'hsl(var(--foreground))' }} />
                    <Tooltip 
                      cursor={{fill: 'hsl(var(--muted))'}}
                      contentStyle={{ borderRadius: 0, border: '2px solid hsl(var(--border))', fontFamily: 'monospace', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
