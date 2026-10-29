'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Bell, Search, Moon, Sun, Sparkles, Command, SlidersHorizontal,
  ChevronRight, Compass,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const routeTitles: Record<string, { title: string; category: string }> = {
  '/dashboard': { title: 'Overview', category: 'Workspace' },
  '/dashboard/jobs': { title: 'Job Discovery & AI Fit Ranking', category: 'Workspace' },
  '/dashboard/companies': { title: 'Top Companies Directory', category: 'Workspace' },
  '/dashboard/sources': { title: 'ATS Job Sources & Feeds', category: 'Workspace' },
  '/dashboard/leads': { title: 'Business Leads Pipeline', category: 'Pipeline' },
  '/dashboard/crm': { title: 'CRM & Network Contacts', category: 'Pipeline' },
  '/dashboard/freelance': { title: 'Freelance Projects & Proposals', category: 'Pipeline' },
  '/dashboard/resume': { title: 'AI Resume Studio & ATS Scorer', category: 'AI & Intelligence' },
  '/dashboard/ai': { title: 'Autonomous AI Agents', category: 'AI & Intelligence' },
  '/dashboard/analytics': { title: 'Opportunity & Pipeline Analytics', category: 'AI & Intelligence' },
  '/dashboard/profile': { title: 'Target Roles & Career Matrix', category: 'Account' },
  '/dashboard/settings': { title: 'Settings & Integrations', category: 'Account' },
  '/admin': { title: 'System Administration', category: 'Admin' },
};

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();

  const currentRoute = routeTitles[pathname] || {
    title: pathname.split('/').filter(Boolean).pop()?.toUpperCase() || 'OpportunityOS',
    category: 'Dashboard',
  };

  const isDark = resolvedTheme === 'dark';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/70 bg-background/85 px-6 backdrop-blur-md transition-colors duration-200">
      {/* Context Title & Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 hidden sm:inline">
          {currentRoute.category}
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 hidden sm:inline" />
        <h1 className="text-sm sm:text-base font-bold text-foreground truncate">
          {currentRoute.title}
        </h1>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-3">
        {/* Global Search Bar */}
        <div className="relative w-48 sm:w-64 md:w-80">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search anything..."
            className="pl-8.5 pr-10 h-8.5 text-xs bg-muted/40 hover:bg-muted/70 focus:bg-background border-border/80 rounded-xl transition-all"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const target = (e.target as HTMLInputElement).value;
                if (target.trim()) router.push(`/dashboard/jobs?q=${encodeURIComponent(target.trim())}`);
              }
            }}
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 hidden h-4.5 select-none items-center gap-0.5 rounded border border-border bg-card px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
            ⌘K
          </kbd>
        </div>

        {/* AI Quick Assistant Trigger */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8.5 gap-1.5 px-3 text-xs font-medium border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary rounded-xl hidden md:flex"
                onClick={() => router.push('/dashboard/ai')}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Agents</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Launch AI Assistant & Research Agents</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Notifications */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-8.5 w-8.5 rounded-xl text-muted-foreground hover:text-foreground">
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Notifications & Job Alerts</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* Direct 1-Click Theme Toggle */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8.5 w-8.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-amber-400 transition-transform rotate-0 scale-100" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700 transition-transform rotate-0 scale-100" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Switch to {isDark ? 'Light' : 'Dark'} Mode</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </header>
  );
}
