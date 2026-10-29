'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Briefcase, Users, Target, FileText,
  Bot, BarChart3, Settings, Zap,
  Globe, LogOut, Shield, User, Radar, Building2, ChevronRight,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface NavGroup {
  title: string;
  items: {
    href: string;
    icon: any;
    label: string;
    badge?: string;
    badgeVariant?: 'default' | 'secondary' | 'outline' | 'destructive';
  }[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
      { href: '/dashboard/jobs', icon: Briefcase, label: 'Jobs & Fit Match', badge: 'AI Match', badgeVariant: 'secondary' },
      { href: '/dashboard/companies', icon: Building2, label: 'Companies' },
      { href: '/dashboard/sources', icon: Radar, label: 'Job Sources' },
    ],
  },
  {
    title: 'Pipeline',
    items: [
      { href: '/dashboard/leads', icon: Target, label: 'Business Leads' },
      { href: '/dashboard/crm', icon: Users, label: 'CRM & Contacts' },
      { href: '/dashboard/freelance', icon: Globe, label: 'Freelance' },
    ],
  },
  {
    title: 'AI & Intelligence',
    items: [
      { href: '/dashboard/resume', icon: FileText, label: 'Resume Studio' },
      { href: '/dashboard/ai', icon: Bot, label: 'AI Agents' },
      { href: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
    ],
  },
  {
    title: 'Account',
    items: [
      { href: '/dashboard/profile', icon: User, label: 'Profile & Fit Matrix' },
      { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const initials = user?.profile
    ? `${user.profile.firstName?.[0] || ''}${user.profile.lastName?.[0] || ''}`
    : user?.email?.[0]?.toUpperCase() ?? 'U';

  const displayName = user?.profile?.firstName
    ? `${user.profile.firstName} ${user.profile.lastName || ''}`.trim()
    : user?.email?.split('@')[0] || 'User';

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar select-none transition-colors duration-200">
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 px-5 border-b border-sidebar-border/60">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-indigo-500 shadow-sm text-primary-foreground">
          <Zap className="h-5 w-5 fill-current" />
          <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-bold tracking-tight text-foreground flex items-center gap-1.5">
            Opportunity<span className="text-primary font-extrabold">OS</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground truncate flex items-center gap-1">
            <Sparkles className="h-2.5 w-2.5 text-primary" /> Career & Business AI
          </span>
        </div>
      </div>

      {/* Nav Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-none">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              {group.title}
            </h3>
            <nav className="space-y-0.5 pt-1">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/dashboard' && pathname.startsWith(item.href));

                return (
                  <Link key={item.href} href={item.href} className="block">
                    <div
                      className={cn(
                        'group relative flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/10 hover:text-foreground'
                      )}
                    >
                      <item.icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105',
                          isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'
                        )}
                      />
                      <span className="truncate">{item.label}</span>

                      {item.badge && (
                        <Badge
                          variant="secondary"
                          className={cn(
                            'ml-auto text-[10px] px-1.5 py-0 h-4 font-medium transition-colors',
                            isActive
                              ? 'bg-primary-foreground/20 text-primary-foreground border-none'
                              : 'bg-primary/10 text-primary border-primary/20'
                          )}
                        >
                          {item.badge}
                        </Badge>
                      )}

                      {isActive && !item.badge && (
                        <div className="ml-auto flex items-center">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}

        {isAdmin && (
          <div className="space-y-1 pt-2">
            <h3 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              Administration
            </h3>
            <nav className="pt-1">
              <Link href="/admin" className="block">
                <div
                  className={cn(
                    'group flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150',
                    pathname.startsWith('/admin')
                      ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent/10 hover:text-foreground'
                  )}
                >
                  <Shield className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>Admin Console</span>
                  <Badge variant="outline" className="ml-auto text-[9px] px-1 py-0 border-amber-500/30 text-amber-600 dark:text-amber-400">
                    Staff
                  </Badge>
                </div>
              </Link>
            </nav>
          </div>
        )}
      </div>

      {/* User Footer Profile Card */}
      <div className="p-3 border-t border-sidebar-border/80 bg-sidebar/80 backdrop-blur-xs">
        <div className="flex items-center gap-3 p-2 rounded-xl bg-card border border-border/70 shadow-xs">
          <Avatar className="h-8 w-8 border border-border/80 ring-1 ring-primary/20">
            <AvatarImage src={user?.profile?.avatarUrl} />
            <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                  onClick={() => logout()}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p className="text-xs">Sign out</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </aside>
  );
}
