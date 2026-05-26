import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import WorkersList from "@/pages/workers/index";
import WorkerDetail from "@/pages/workers/[id]";
import SitesList from "@/pages/sites/index";
import Attendance from "@/pages/attendance/index";
import Overtime from "@/pages/overtime/index";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/workers" component={WorkersList} />
        <Route path="/workers/:id" component={WorkerDetail} />
        <Route path="/sites" component={SitesList} />
        <Route path="/attendance" component={Attendance} />
        <Route path="/overtime" component={Overtime} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
