import { useState } from "react";
import { 
  useListSites, 
  useToggleSiteStatus, 
  useCreateSite,
  getListSitesQueryKey 
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner, ErrorState } from "@/components/ui/states";
import { Plus, Search, MapPin, Navigation } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function SitesList() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newSite, setNewSite] = useState({ siteName: "", location: "" });

  const { data: sites, isLoading, error } = useListSites({
    activeOnly: statusFilter === "active" ? true : undefined,
  });

  const toggleStatus = useToggleSiteStatus();
  const createSite = useCreateSite();

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorState message="Failed to load construction sites." />;

  const filteredSites = sites?.filter(s => 
    s.siteName.toLowerCase().includes(search.toLowerCase()) || 
    s.location.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleToggleStatus = (id: number) => {
    toggleStatus.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSitesQueryKey() });
      }
    });
  };

  const handleAddSite = (e: React.FormEvent) => {
    e.preventDefault();
    createSite.mutate({
      data: {
        siteName: newSite.siteName,
        location: newSite.location
      }
    }, {
      onSuccess: () => {
        toast({ title: "Site Added" });
        setIsAddOpen(false);
        setNewSite({ siteName: "", location: "" });
        queryClient.invalidateQueries({ queryKey: getListSitesQueryKey() });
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
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Site Operations</h1>
          <p className="text-muted-foreground font-mono text-sm">Manage active construction sites and locations.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground font-bold rounded-none uppercase tracking-wider">
              <Plus className="w-4 h-4 mr-2" />
              Add Site
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-none border-2">
            <DialogHeader>
              <DialogTitle className="uppercase tracking-widest font-bold border-b-2 pb-2">Initialize New Site</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddSite} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Site Name</Label>
                <Input 
                  required
                  className="rounded-none border-2 font-mono"
                  value={newSite.siteName}
                  onChange={e => setNewSite({...newSite, siteName: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Location</Label>
                <Input 
                  required
                  className="rounded-none border-2 font-mono"
                  value={newSite.location}
                  onChange={e => setNewSite({...newSite, location: e.target.value})}
                />
              </div>
              <Button 
                type="submit" 
                className="w-full rounded-none font-bold uppercase tracking-widest h-12"
                disabled={createSite.isPending}
              >
                {createSite.isPending ? "PROCESSING..." : "ADD SITE"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-none border-2 bg-transparent shadow-none border-none">
        <div className="p-4 border-2 flex flex-col sm:flex-row gap-4 bg-card mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by site name or location..." 
              className="pl-9 rounded-none border-2 h-10 font-mono"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="rounded-none border-2 h-10 font-mono bg-card">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent rounded-none>
                <SelectItem value="all">All Sites</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSites.map((site) => (
            <Card key={site.id} className="rounded-none border-2 flex flex-col justify-between hover:border-primary/50 transition-colors">
              <div className="p-6 mb-4">
                <div className="flex justify-between items-start mb-4">
                  <Badge className={`rounded-none font-mono text-[10px] uppercase ${site.activeStatus ? 'bg-green-500/10 text-green-700' : 'bg-destructive/10 text-destructive'}`}>
                    {site.activeStatus ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground bg-muted/50 px-2 py-1 border">SITE #{site.id}</span>
                </div>
                <h3 className="font-bold text-xl uppercase tracking-tight mb-3 flex items-start gap-2">
                  <BuildingIcon />
                  <span className="line-clamp-2">{site.siteName}</span>
                </h3>
                <div className="flex items-start gap-2 text-muted-foreground text-sm font-mono bg-muted/20 p-2 border border-dashed">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{site.location}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 border-t-2 bg-muted/10">
                <Button variant="ghost" className="h-8 rounded-none px-2 font-mono text-xs border border-transparent hover:border-border bg-card">
                  <Navigation className="w-3 h-3 mr-1" />
                  MAPS
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className={`rounded-none font-bold uppercase tracking-wider text-xs border-2 bg-card ${site.activeStatus ? 'border-destructive/50 text-destructive hover:bg-destructive hover:text-destructive-foreground' : 'border-green-600/50 text-green-600 hover:bg-green-600 hover:text-white'}`}
                  onClick={() => handleToggleStatus(site.id)}
                >
                  {site.activeStatus ? 'DEACTIVATE' : 'ACTIVATE'}
                </Button>
              </div>
            </Card>
          ))}
          {filteredSites.length === 0 && (
             <div className="col-span-full p-12 text-center text-muted-foreground font-mono text-sm uppercase bg-card border-2 border-dashed">
               NO SITES FOUND MATCHING CRITERIA
             </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function BuildingIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary shrink-0 mt-0.5"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>
  );
}
