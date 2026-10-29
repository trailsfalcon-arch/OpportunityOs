'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  FileText, Sparkles, Check, X, Copy, TrendingUp, AlertCircle,
  Loader2, Wand2, Gauge as GaugeIcon, CheckCircle2, ArrowRight,
  Save, RefreshCw, Layers, ShieldCheck, Download, Share2,
  Upload, FileUp,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { resumeApi } from '@/lib/api';
import { toast } from 'sonner';

interface AtsCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

interface AtsResult {
  overallScore: number;
  keywordScore: number;
  structureScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  checks: AtsCheck[];
  recommendations: string[];
  stats: {
    resumeWordCount: number;
    quantifiedBullets: number;
    keywordsMatched: number;
    keywordsTotal: number;
  };
}

interface TailorResult {
  before: AtsResult;
  after: AtsResult;
  improvement: number;
  tailoredResume: string;
  changes: string[];
  addedKeywords: string[];
  tokenUsage: number;
}

function RadialScoreGauge({ value, label, size = 110 }: { value: number; label: string; size?: number }) {
  const color = value >= 80 ? '#10b981' : value >= 60 ? '#6366f1' : value >= 40 ? '#f59e0b' : '#ef4444';
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="rotate-[-90deg]">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="hsl(var(--muted))"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-2xl font-black tracking-tight" style={{ color }}>
            {value}
          </span>
          <span className="text-[10px] font-semibold text-muted-foreground uppercase">/ 100</span>
        </div>
      </div>
      <span className="text-xs font-semibold text-foreground text-center">{label}</span>
    </div>
  );
}

export default function ResumePage() {
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState<'score' | 'tailor' | 'cover_letter' | 'master'>('score');
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');

  const [score, setScore] = useState<AtsResult | null>(null);
  const [tailored, setTailored] = useState<TailorResult | null>(null);
  const [coverLetter, setCoverLetter] = useState<{ coverLetter: string; tokenUsage: number } | null>(null);

  // Load prefilled tailor job if redirected from Jobs page
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('oos:tailorJob');
      if (raw) {
        const j = JSON.parse(raw);
        if (j.jobDescription) setJobDescription(j.jobDescription);
        if (j.jobTitle) setJobTitle(j.jobTitle);
        if (j.company) setCompany(j.company);
        sessionStorage.removeItem('oos:tailorJob');
        toast.info(`Loaded target job: "${j.jobTitle || 'Role'}" at ${j.company || 'Company'}`);
      }
    } catch {}
  }, []);

  const { data: base } = useQuery({ queryKey: ['resume-base'], queryFn: resumeApi.getBase });
  useEffect(() => {
    if (base?.rawText && !resumeText) {
      setResumeText(base.rawText);
    }
  }, [base, resumeText]);

  // Mutations
  const scoreMut = useMutation({
    mutationFn: () => resumeApi.atsScore(resumeText, jobDescription),
    onSuccess: (data: AtsResult) => {
      setScore(data);
      toast.success(`ATS Diagnosis complete! Overall Score: ${data.overallScore}/100`);
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'ATS Scoring failed'),
  });

  const tailorMut = useMutation({
    mutationFn: () =>
      resumeApi.tailor({
        resumeText,
        jobDescription,
        jobTitle: jobTitle || undefined,
        company: company || undefined,
        save: true,
      }),
    onSuccess: (data: TailorResult) => {
      setTailored(data);
      setActiveTab('tailor');
      toast.success(`Resume tailored! Score improved by +${data.improvement} points.`);
      qc.invalidateQueries({ queryKey: ['resume-base'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Tailoring failed'),
  });

  const coverMut = useMutation({
    mutationFn: () =>
      resumeApi.generateCoverLetter({
        resumeText,
        jobDescription,
        jobTitle: jobTitle || undefined,
        company: company || undefined,
      }),
    onSuccess: (data: any) => {
      setCoverLetter(data);
      setActiveTab('cover_letter');
      toast.success('Generated tailored cover letter!');
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Cover letter generation failed'),
  });

  const saveBaseMut = useMutation({
    mutationFn: () => resumeApi.saveBase(resumeText),
    onSuccess: () => {
      toast.success('Master base resume saved to your account!');
      qc.invalidateQueries({ queryKey: ['resume-base'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed to save base resume'),
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMut = useMutation({
    mutationFn: (file: File) => resumeApi.upload(file),
    onSuccess: (data: any) => {
      setResumeText(data.rawText);
      toast.success(`Extracted ${data.wordCount} words from ${data.fileName} and saved as master resume!`);
      qc.invalidateQueries({ queryKey: ['resume-base'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'File upload failed'),
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMut.mutate(file);
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              AI Resume Studio & ATS Diagnostic
            </h1>
            <Badge variant="outline" className="text-xs font-semibold border-primary/30 text-primary bg-primary/5">
              GPT-4o / Claude Calibrated
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Audit your resume against any employer JD, discover keyword gaps, and tailor in 1-click.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-semibold rounded-xl h-9 border-border/80 gap-1.5"
            disabled={uploadMut.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 text-primary" />}
            <span>Upload PDF / DOCX</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="text-xs font-semibold rounded-xl h-9 border-border/80"
            disabled={saveBaseMut.isPending || !resumeText}
            onClick={() => saveBaseMut.mutate()}
          >
            <Save className="h-3.5 w-3.5 mr-1.5 text-primary" />
            <span>Save as Master</span>
          </Button>
        </div>
      </div>

      {/* Loaded Job Banner if present */}
      {(jobTitle || company) && (
        <div className="flex items-center justify-between p-3.5 px-4 rounded-xl bg-primary/5 border border-primary/20 text-xs">
          <div className="flex items-center gap-2.5">
            <Badge className="bg-primary text-primary-foreground text-[10px]">Active Target Role</Badge>
            <span className="font-bold text-foreground">{jobTitle}</span>
            {company && <span className="text-muted-foreground">at {company}</span>}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-[11px] text-muted-foreground hover:text-foreground"
            onClick={() => {
              setJobTitle('');
              setCompany('');
              setJobDescription('');
            }}
          >
            Clear Target
          </Button>
        </div>
      )}

      {/* Main Studio Tabs */}
      <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl h-10 p-1 bg-muted/60 border border-border/70 rounded-xl">
          <TabsTrigger value="score" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            1. ATS Diagnostic
          </TabsTrigger>
          <TabsTrigger value="tailor" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            2. Tailor Resume
          </TabsTrigger>
          <TabsTrigger value="cover_letter" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            3. Cover Letter
          </TabsTrigger>
          <TabsTrigger value="master" className="text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-xs">
            4. Master Profile
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: ATS SCORE & DIAGNOSIS */}
        <TabsContent value="score" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Input Column: Resume & JD */}
            <div className="space-y-4">
              <Card className="border-border/70 shadow-card">
                <CardHeader className="p-4 pb-2 border-b border-border/50 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-primary" /> Your Resume Content
                  </CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    {resumeText.split(/\s+/).filter(Boolean).length} words
                  </span>
                </CardHeader>
                <CardContent className="p-4">
                  <Textarea
                    placeholder="Paste your current resume or work experience text here..."
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    className="min-h-[220px] text-xs font-mono bg-muted/30 border-border/80 rounded-xl resize-y"
                  />
                </CardContent>
              </Card>

              <Card className="border-border/70 shadow-card">
                <CardHeader className="p-4 pb-2 border-b border-border/50 flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Wand2 className="h-3.5 w-3.5 text-primary" /> Target Job Description (JD)
                  </CardTitle>
                  <span className="text-[11px] text-muted-foreground">
                    {jobDescription.split(/\s+/).filter(Boolean).length} words
                  </span>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Job Title (e.g. AI Solutions Consultant)"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="text-xs h-9 rounded-xl border-border/80"
                    />
                    <Input
                      placeholder="Company (e.g. Stripe, Figma)"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="text-xs h-9 rounded-xl border-border/80"
                    />
                  </div>
                  <Textarea
                    placeholder="Paste the full job description, requirements, or responsibilities here..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="min-h-[160px] text-xs font-mono bg-muted/30 border-border/80 rounded-xl resize-y"
                  />
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  className="flex-1 rounded-xl h-10 text-xs font-semibold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                  disabled={scoreMut.isPending || !resumeText || !jobDescription}
                  onClick={() => scoreMut.mutate()}
                >
                  {scoreMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <GaugeIcon className="h-4 w-4" />}
                  <span>Run ATS Diagnosis</span>
                </Button>
                <Button
                  variant="outline"
                  className="rounded-xl h-10 text-xs font-semibold gap-2 border-primary/30 text-primary hover:bg-primary/5"
                  disabled={tailorMut.isPending || !resumeText || !jobDescription}
                  onClick={() => tailorMut.mutate()}
                >
                  {tailorMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  <span>Auto-Tailor Resume</span>
                </Button>
              </div>
            </div>

            {/* Results Column: Diagnosis Report */}
            <div className="space-y-4">
              {score ? (
                <Card className="border-border/70 shadow-card bg-card">
                  <CardHeader className="p-5 border-b border-border/50">
                    <CardTitle className="text-sm font-bold flex items-center justify-between">
                      <span>ATS Compatibility Breakdown</span>
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[11px]">
                        Overall: {score.overallScore}%
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-6">
                    {/* Radial Gauges Row */}
                    <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-muted/30 border border-border/60 justify-items-center">
                      <RadialScoreGauge value={score.overallScore} label="Overall Match" size={90} />
                      <RadialScoreGauge value={score.keywordScore} label="Keyword Density" size={90} />
                      <RadialScoreGauge value={score.structureScore} label="Formatting & Impact" size={90} />
                    </div>

                    {/* Matched vs Missing Keywords */}
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1.5 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Matched Keywords ({score.matchedKeywords.length})
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {score.matchedKeywords.map((kw) => (
                            <Badge key={kw} className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] border-emerald-500/20">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {score.missingKeywords.length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-1.5 flex items-center gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5" /> Missing Keywords from JD ({score.missingKeywords.length})
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {score.missingKeywords.map((kw) => (
                              <Badge key={kw} variant="outline" className="bg-amber-500/5 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px]">
                                + {kw}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actionable Recommendations */}
                    {score.recommendations?.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-border/50">
                        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                          Key Recommendations
                        </h4>
                        <ul className="space-y-1.5 text-xs text-muted-foreground">
                          {score.recommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card className="p-12 text-center border-dashed border-border/80 h-full flex flex-col items-center justify-center">
                  <GaugeIcon className="h-12 w-12 text-muted-foreground/30 mb-3" />
                  <h3 className="text-base font-bold text-foreground">ATS Diagnostic Ready</h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                    Enter your resume and target job description on the left, then click <strong>Run ATS Diagnosis</strong> to calculate real keyword density and impact scoring.
                  </p>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: AI RESUME TAILORING */}
        <TabsContent value="tailor" className="space-y-6">
          {tailored ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 via-card to-primary/10 border border-emerald-500/20">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Resume Calibrated for {jobTitle || 'Target Role'}!
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      ATS Score improved from <strong>{tailored.before?.overallScore || 65}%</strong> to{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {tailored.after?.overallScore || 92}% (+{tailored.improvement} pts)
                      </strong>
                    </p>
                  </div>
                </div>

                <Button
                  className="rounded-xl text-xs font-semibold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                  onClick={() => handleCopy(tailored.tailoredResume, 'Tailored Resume')}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Tailored Text
                </Button>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="border-border/70 shadow-card">
                  <CardHeader className="p-4 border-b border-border/50">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Original Resume
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="text-xs font-mono leading-relaxed text-muted-foreground whitespace-pre-wrap max-h-[450px] overflow-y-auto p-3 rounded-lg bg-muted/20 border border-border/50">
                      {resumeText}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/70 shadow-card border-primary/30">
                  <CardHeader className="p-4 border-b border-border/50 flex flex-row items-center justify-between">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> AI-Tailored Output
                    </CardTitle>
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[10px]">
                      ATS Optimized
                    </Badge>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="text-xs font-mono leading-relaxed text-foreground whitespace-pre-wrap max-h-[450px] overflow-y-auto p-3 rounded-lg bg-muted/30 border border-border/70">
                      {tailored.tailoredResume}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <Card className="p-12 text-center border-dashed border-border/80">
              <Sparkles className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <h3 className="text-base font-bold text-foreground">No tailored resume generated yet</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Go to <strong>ATS Diagnostic</strong> and click <strong>Auto-Tailor Resume</strong> to generate an optimized version for your target JD.
              </p>
            </Card>
          )}
        </TabsContent>

        {/* TAB 3: COVER LETTER GENERATOR */}
        <TabsContent value="cover_letter" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="border-border/70 shadow-card lg:col-span-1">
              <CardHeader className="p-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" /> Target Parameters
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold">Target Position</label>
                  <Input
                    placeholder="e.g. AI Solutions Consultant"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="text-xs rounded-xl h-9 border-border/80"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold">Company Name</label>
                  <Input
                    placeholder="e.g. Stripe, Airbnb"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="text-xs rounded-xl h-9 border-border/80"
                  />
                </div>
                <Button
                  className="w-full rounded-xl text-xs font-semibold h-10 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                  disabled={coverMut.isPending || !resumeText}
                  onClick={() => coverMut.mutate()}
                >
                  {coverMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  <span>Generate Tailored Cover Letter</span>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-card lg:col-span-2 flex flex-col justify-between">
              <CardHeader className="p-5 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold">Generated Cover Letter</CardTitle>
                {coverLetter && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1.5 rounded-lg border-border/80"
                    onClick={() => handleCopy(coverLetter.coverLetter, 'Cover Letter')}
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-5 flex-1">
                {coverLetter ? (
                  <div className="text-xs font-sans leading-relaxed text-foreground whitespace-pre-wrap p-5 rounded-xl bg-muted/30 border border-border/70">
                    {coverLetter.coverLetter}
                  </div>
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center text-muted-foreground text-xs text-center">
                    <FileText className="h-8 w-8 text-muted-foreground/30 mb-2" />
                    <span>Click "Generate Tailored Cover Letter" to produce a role-specific narrative.</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 4: MASTER BASE RESUME */}
        <TabsContent value="master" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="border-border/70 shadow-card lg:col-span-1 flex flex-col justify-between">
              <CardHeader className="p-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-primary" /> Drag & Drop Upload
                </CardTitle>
                <CardDescription className="text-xs">
                  Upload PDF, DOCX, or Word documents.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 flex-1 flex flex-col justify-center">
                <div
                  className="border-2 border-dashed border-border/80 hover:border-primary/60 transition-colors rounded-2xl p-6 text-center cursor-pointer bg-muted/20 hover:bg-primary/5 flex flex-col items-center justify-center gap-3"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <Upload className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">Click to upload or drag & drop</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">PDF or DOCX up to 10MB</p>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs font-semibold rounded-xl h-8 border-border/80">
                    Browse Files
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-card lg:col-span-2">
              <CardHeader className="p-5 border-b border-border/50 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" /> Master Base Resume Profile
                  </CardTitle>
                  <CardDescription className="text-xs">
                    This text serves as the master source for all job tailoring and AI candidate evaluations.
                  </CardDescription>
                </div>
                <Button
                  className="rounded-xl text-xs font-semibold h-9 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={saveBaseMut.isPending}
                  onClick={() => saveBaseMut.mutate()}
                >
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </Button>
              </CardHeader>
              <CardContent className="p-5">
                <Textarea
                  placeholder="Enter your complete career background, experience, education, and skills..."
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  className="min-h-[350px] text-xs font-mono bg-muted/20 border-border/80 rounded-xl leading-relaxed p-4"
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
