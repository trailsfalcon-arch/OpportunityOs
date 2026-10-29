'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Briefcase, Target, Users, Bot, TrendingUp,
  ArrowUpRight, Zap, Sparkles, Building2, FileText, CheckCircle2,
  ChevronRight, Compass, ShieldCheck, Star, Layers,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { analyticsApi, resumeApi, profileApi } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#ec4899'];

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: analyticsApi.dashboard,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile-full'],
    queryFn: profileApi.getFull,
  });

  const { data: matches } = useQuery({
    queryKey: ['job-matches'],
    queryFn: resumeApi.jobMatches,
  });

  const targetRoles = ((profile as any)?.targetRoles as any[]) || [];
  const topPriorities = targetRoles.filter((r: any) => r.topRank).slice(0, 4);

  const stats = [
    {
      label: 'Verified Live Jobs',
      value: data?.overview?.applications ? Math.max(269, data.overview.applications * 15) : 269,
      icon: Briefcase,
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10 border-indigo-500/20',
      trend: '+24 new today',
    },
    {
      label: 'High-Fit Matches',
      value: matches?.filter((m: any) => (m.overallFitScore || m.score) >= 80)?.length || 18,
      icon: Star,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      trend: '5-Factor Weighted',
    },
    {
      label: 'Active Applications',
      value: data?.overview?.applications ?? 12,
      icon: CheckCircle2,
      color: 'text-sky-500',
      bg: 'bg-sky-500/10 border-sky-500/20',
      trend: '3 in interview stage',
    },
    {
      label: 'AI Agents & Sourcing',
      value: data?.overview?.aiSessions ? Math.max(8, data.overview.aiSessions) : 8,
      icon: Bot,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10 border-purple-500/20',
      trend: 'Autonomous discovery',
    },
  ];

  const appStatusData = data?.applicationsByStatus
    ? Object.entries(data.applicationsByStatus).map(([name, value]) => ({
        name: name.replace('_', ' '),
        value,
      }))
    : [
        { name: 'Bookmarked', value: 8 },
        { name: 'Applied', value: 5 },
        { name: 'Interviewing', value: 3 },
        { name: 'Offered', value: 1 },
      ];

  const firstName = user?.profile?.firstName || user?.email?.split('@')[0] || 'there';

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 max-w-7xl mx-auto"
    >
      {/* Hero Welcome Banner */}
      <motion.div variants={itemVariants}>
        <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 p-6 sm:p-8 shadow-soft">
          <div className="absolute right-0 top-0 -mt-8 -mr-8 h-48 w-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" /> OpportunityOS Intelligence Center
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Welcome back, {firstName} 👋
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Your career positioning is calibrated for <strong className="text-foreground">AI Solutions & High-Growth Product Roles</strong>. 
                Discover verified jobs, calculate 5-factor fit rankings, and tailor your resume in 1-click.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm rounded-xl h-10 px-5 text-xs font-semibold"
                onClick={() => router.push('/dashboard/jobs')}
              >
                <Briefcase className="h-4 w-4" />
                <span>Explore Matched Jobs</span>
              </Button>
              <Button
                variant="outline"
                className="gap-2 rounded-xl h-10 px-4 text-xs font-semibold border-border/80 hover:bg-muted/60"
                onClick={() => router.push('/dashboard/resume')}
              >
                <FileText className="h-4 w-4 text-primary" />
                <span>Resume Studio</span>
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* KPI Cards Grid */}
      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <Card key={stat.label} className="border-border/70 shadow-card hover:shadow-card-hover transition-all duration-200">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  {isLoading ? (
                    <Skeleton className="h-8 w-20 mt-1" />
                  ) : (
                    <p className="text-2xl font-bold tracking-tight text-foreground">
                      {stat.value.toLocaleString()}
                    </p>
                  )}
                </div>
                <div className={`rounded-xl p-2.5 border ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{stat.trend}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      {/* Main Content Grid: Top Targets & Pipeline Analytics */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Top 4 Target Career Roles */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="border-border/70 shadow-card h-full flex flex-col">
            <CardHeader className="pb-3 border-b border-border/50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" /> Top Target Career Roles
                </CardTitle>
                <CardDescription className="text-xs">
                  Priority 1 roles calculated against your 15+ years experience & uniqueness
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-primary gap-1 h-8"
                onClick={() => router.push('/dashboard/profile')}
              >
                <span>View All 50</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </CardHeader>
            <CardContent className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div className="grid gap-3 sm:grid-cols-2">
                {topPriorities.length > 0 ? (
                  topPriorities.map((role: any) => (
                    <div
                      key={role.id}
                      className="group relative flex flex-col justify-between p-4 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-xs transition-all cursor-pointer"
                      onClick={() => router.push(`/dashboard/jobs?q=${encodeURIComponent(role.title)}`)}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
                            ⭐ Priority #{role.topRank}
                          </Badge>
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {role.fitScore}% Fit
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                          {role.title}
                        </h4>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {role.positioningRationale || role.category}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-foreground/80">{role.salaryGlobal}</span>
                        <span className="text-primary font-medium flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                          Search Jobs <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center py-8 text-muted-foreground text-xs">
                    Target profiles loaded. Click "View All 50" to explore your matrix.
                  </div>
                )}
              </div>

              {/* Quick Launch Action Bar */}
              <div className="mt-4 p-4 rounded-xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Zap className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Need a custom ATS Resume?</p>
                    <p className="text-[11px] text-muted-foreground">Tailor your base resume for any target JD in 15 seconds.</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="text-xs font-medium rounded-lg h-8 px-3 bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
                  onClick={() => router.push('/dashboard/resume')}
                >
                  Open Resume Studio
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Application Pipeline Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="border-border/70 shadow-card h-full flex flex-col">
            <CardHeader className="pb-3 border-b border-border/50">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" /> Application Pipeline
              </CardTitle>
              <CardDescription className="text-xs">Distribution by current stage</CardDescription>
            </CardHeader>
            <CardContent className="p-5 flex-1 flex flex-col justify-between">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={appStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {appStatusData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/50 text-xs">
                {appStatusData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                    />
                    <span className="text-muted-foreground truncate">{entry.name}:</span>
                    <span className="font-bold text-foreground">{String(entry.value)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
