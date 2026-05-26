import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  MapPin, 
  Clock, 
  Wallet,
  Settings
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Workers", href: "/workers", icon: Users },
  { name: "Sites", href: "/sites", icon: MapPin },
  { name: "Attendance", href: "/attendance", icon: Clock },
  { name: "Overtime", href: "/overtime", icon: Wallet },
];

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background font-sans">
      {/* Sidebar */}
      <div className="hidden w-64 flex-col border-r border-border bg-sidebar md:flex">
        <div className="flex h-16 items-center px-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight text-sidebar-foreground">
            <div className="size-6 bg-primary rounded-sm flex items-center justify-center text-primary-foreground">
              <span className="font-mono font-bold leading-none text-sm">W</span>
            </div>
            WORKFORCE
          </div>
        </div>
        <div className="flex-1 overflow-auto py-4">
          <nav className="grid gap-1 px-3">
            {navigation.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-sidebar-primary text-sidebar-primary-foreground" 
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className="size-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="flex h-16 items-center border-b border-border bg-card px-4 md:hidden">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <div className="size-6 bg-primary rounded-sm flex items-center justify-center text-primary-foreground">
              <span className="font-mono font-bold leading-none text-sm">W</span>
            </div>
            WORKFORCE
          </div>
        </header>

        <main className="flex-1 overflow-auto bg-muted/30">
          {children}
        </main>
      </div>
    </div>
  );
}
