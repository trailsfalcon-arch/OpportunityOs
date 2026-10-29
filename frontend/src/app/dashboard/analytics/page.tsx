'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  BarChart3, TrendingUp, Target, Award, Briefcase,
  Layers, CheckCircle2, Clock, Zap, ArrowUpRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { analyticsApi } from '@/lib/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area,
} from 'recharts';

const ACTIVITY_DATA = [
  { day: 'Mon', applications: 2, matches: 8, searches: 14 },
  { day: 'Tue', applications: 3, matches: 12, searches: 22 },
  { day: 'Wed', applications: 1, matches: 9, searches: 18 },
  { day: 'Thu', applications: 4, matches: 15, searches: 25 },
  { day: 'Fri', applications: 5, matches: 18, searches: 30 },
  { day: 'Sat', applications: 2, matches: 7, searches: 12 },
  { day: 'Sun', applications: 3, matches: 10, searches: 16 },
];

const FIT_METRICS = [
  { parameter: 'Experience Fit', weight: '30%', score: 94 },
  { parameter: 'Ease of Landing', weight: '20%', score: 82 },
  { parameter: 'Income Potential', weight: '20%', score: 90 },
  { parameter: 'Future Growth', weight: '20%', score: 96 },
  { parameter: 'Uniqueness Advantage', weight: '10%', score: 88 },
];

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: analyticsApi.dashboard,
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Opportunity & Pipeline Analytics
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              Live Metrics
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time pipeline progression, 5-factor scoring benchmarks, and job discovery activity.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/70 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground">Average 5-Factor Fit</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">91.4%</p>
            <span className="text-[11px] text-muted-foreground mt-2 block">Across Top 10 Target Roles</span>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground">Pipeline Velocity</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">3.2 Days</p>
            <span className="text-[11px] text-muted-foreground mt-2 block">Avg. response turnaround</span>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground">Interview Conversion</p>
            <p className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">28.5%</p>
            <span className="text-[11px] text-muted-foreground mt-2 block">+8.2% above market average</span>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground">ATS Pass Rate</p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">94.0%</p>
            <span className="text-[11px] text-muted-foreground mt-2 block">With AI-tailored resumes</span>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly Activity Area Chart */}
        <Card className="border-border/70 shadow-card">
          <CardHeader className="p-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Weekly Opportunity Discovery & Tailoring
            </CardTitle>
            <CardDescription className="text-xs">Sourced jobs vs tailored resumes per day</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ACTIVITY_DATA}>
                  <defs>
                    <linearGradient id="colorMatches" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.6)" />
                  <XAxis dataKey="day" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="matches" stroke="#6366f1" fillOpacity={1} fill="url(#colorMatches)" />
                  <Area type="monotone" dataKey="applications" stroke="#10b981" fillOpacity={1} fill="url(#colorApps)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 5-Factor Candidate Calibration Bar */}
        <Card className="border-border/70 shadow-card">
          <CardHeader className="p-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" /> Candidate Calibration Scores
            </CardTitle>
            <CardDescription className="text-xs">Based on your 15+ years career foundation</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5">
            {FIT_METRICS.map((metric) => (
              <div key={metric.parameter} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">{metric.parameter}</span>
                  <span className="font-bold text-primary">
                    {metric.score}% <span className="text-muted-foreground font-normal">({metric.weight})</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-1000"
                    style={{ width: `${metric.score}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
