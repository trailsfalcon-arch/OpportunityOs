import { Injectable } from '@nestjs/common';

// ─── Result shapes ───────────────────────────────────────────────────────────
export interface KeywordHit {
  term: string;
  weight: number;
  matched: boolean;
  hardSkill: boolean;
}

export interface AtsCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  weight: number;
}

export interface AtsResult {
  overallScore: number; // 0-100
  keywordScore: number; // 0-100
  structureScore: number; // 0-100
  matchedKeywords: string[];
  missingKeywords: string[];
  keywords: KeywordHit[];
  checks: AtsCheck[];
  recommendations: string[];
  stats: {
    resumeWordCount: number;
    jobDescriptionWordCount: number;
    quantifiedBullets: number;
    keywordsMatched: number;
    keywordsTotal: number;
  };
}

// ─── Static lexicons ─────────────────────────────────────────────────────────
const STOPWORDS = new Set(
  `a an the and or but if then else for to of in on at by with from as is are was were be been being this that these those you your we our they their he she it its will shall can could would should may might must do does did have has had not no yes into out over under again further once here there all any both each few more most other some such only own same so than too very just about above below up down off out i me my mine us who whom which what whose when where why how also per via etc into within across among between during before after while about role team work working experience years year strong good excellent ability able help using use used need required requirement responsibilities responsible looking join company candidate ideal plus preferred etc`.split(
    /\s+/,
  ),
);

// Multi-word and single-word hard skills we prioritise when present in the JD.
const HARD_SKILLS = [
  'javascript','typescript','python','java','c#','c++','go','golang','rust','ruby','php','kotlin','swift','scala','sql','nosql','html','css','sass',
  'react','react native','next.js','nextjs','angular','vue','svelte','node','node.js','nodejs','express','nestjs','django','flask','fastapi','spring','spring boot','laravel','rails','.net','dotnet',
  'rest','rest api','graphql','grpc','microservices','websocket',
  'postgresql','postgres','mysql','mongodb','redis','elasticsearch','dynamodb','sqlite','oracle','prisma','sequelize','typeorm',
  'aws','azure','gcp','google cloud','docker','kubernetes','terraform','ansible','jenkins','github actions','ci/cd','cicd','nginx','linux',
  'git','jira','agile','scrum','kanban','tdd','unit testing','integration testing','pytest','jest','cypress','playwright',
  'machine learning','deep learning','nlp','tensorflow','pytorch','pandas','numpy','data analysis','data science','etl','tableau','power bi','excel',
  'figma','ui','ux','tailwind','bootstrap','redux','webpack','vite',
  'project management','product management','stakeholder management','communication','leadership','problem solving','erp','saas','b2b','api','crm','seo',
];
const HARD_SKILL_SET = new Set(HARD_SKILLS.map((s) => s.toLowerCase()));

const ACTION_VERBS = new Set(
  `built designed developed led managed created implemented improved delivered launched architected engineered optimized optimised increased reduced automated migrated scaled shipped drove owned coordinated mentored analyzed analysed established streamlined spearheaded`.split(
    /\s+/,
  ),
);

const REQUIREMENT_CUES = /require|must|responsib|qualif|experience with|proficien|expertise|skill|knowledge of|familiar/i;

@Injectable()
export class AtsScoringService {
  score(resumeText: string, jobDescription: string): AtsResult {
    const resumeNorm = this.normalize(resumeText);
    const resumeWords = new Set(resumeNorm.split(' ').filter(Boolean));
    const resumeStems = new Set([...resumeWords].map((w) => this.stem(w)));

    const keywords = this.extractKeywords(jobDescription);
    const hits: KeywordHit[] = keywords.map((k) => ({
      ...k,
      matched: this.isPresent(k.term, resumeNorm, resumeStems),
    }));

    const totalWeight = hits.reduce((s, h) => s + h.weight, 0) || 1;
    const matchedWeight = hits.filter((h) => h.matched).reduce((s, h) => s + h.weight, 0);
    const keywordScore = Math.round((matchedWeight / totalWeight) * 100);

    const { checks, quantifiedBullets } = this.structureChecks(resumeText, resumeNorm);
    const structTotal = checks.reduce((s, c) => s + c.weight, 0) || 1;
    const structPassed = checks.filter((c) => c.passed).reduce((s, c) => s + c.weight, 0);
    const structureScore = Math.round((structPassed / structTotal) * 100);

    const overallScore = Math.round(0.6 * keywordScore + 0.4 * structureScore);

    const matchedKeywords = hits.filter((h) => h.matched).map((h) => h.term);
    const missingKeywords = hits.filter((h) => !h.matched).map((h) => h.term);

    return {
      overallScore,
      keywordScore,
      structureScore,
      matchedKeywords,
      missingKeywords,
      keywords: hits,
      checks,
      recommendations: this.recommendations(hits, checks, missingKeywords),
      stats: {
        resumeWordCount: resumeText.trim().split(/\s+/).filter(Boolean).length,
        jobDescriptionWordCount: jobDescription.trim().split(/\s+/).filter(Boolean).length,
        quantifiedBullets,
        keywordsMatched: matchedKeywords.length,
        keywordsTotal: hits.length,
      },
    };
  }

  // ─── Keyword extraction ────────────────────────────────────────────────────
  private extractKeywords(jd: string): Array<Omit<KeywordHit, 'matched'>> {
    const norm = this.normalize(jd);
    const lines = jd.split(/\r?\n/);
    const emphasized = this.normalize(lines.filter((l) => REQUIREMENT_CUES.test(l)).join(' '));

    const weights = new Map<string, { weight: number; hardSkill: boolean }>();
    const add = (term: string, base: number, hardSkill: boolean) => {
      const cur = weights.get(term);
      if (cur) cur.weight = Math.max(cur.weight, base);
      else weights.set(term, { weight: base, hardSkill });
    };

    // 1) Hard skills (multi-word first) that appear in the JD.
    const claimed: string[] = [];
    for (const skill of HARD_SKILLS) {
      if (this.phraseInText(skill, norm)) {
        const emph = this.phraseInText(skill, emphasized) ? 2 : 0;
        add(skill, 4 + emph, true);
        if (skill.includes(' ')) claimed.push(skill);
      }
    }

    // 2) Frequent single-word terms not already covered by a claimed phrase.
    const freq = new Map<string, number>();
    for (const w of norm.split(' ')) {
      if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
      if (claimed.some((p) => p.split(' ').includes(w))) continue;
      freq.set(w, (freq.get(w) ?? 0) + 1);
    }
    for (const [w, f] of freq) {
      if (weights.has(w)) continue;
      if (f < 2 && !HARD_SKILL_SET.has(w)) continue; // keep rare words only if they're skills
      const emph = emphasized.includes(w) ? 1 : 0;
      add(w, Math.min(f, 3) + emph, HARD_SKILL_SET.has(w));
    }

    return [...weights.entries()]
      .map(([term, v]) => ({ term, weight: v.weight, hardSkill: v.hardSkill }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 24);
  }

  // ─── Structure / formatting checks ─────────────────────────────────────────
  private structureChecks(raw: string, norm: string): { checks: AtsCheck[]; quantifiedBullets: number } {
    const words = raw.trim().split(/\s+/).filter(Boolean);
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const quantifiedBullets = lines.filter((l) => /\d/.test(l) && /%|\d/.test(l)).filter((l) => /[a-z]/i.test(l)).length;
    const actionVerbLines = lines.filter((l) => ACTION_VERBS.has(this.normalize(l).split(' ')[0])).length;

    const has = (re: RegExp) => re.test(raw);
    const checks: AtsCheck[] = [
      { id: 'email', label: 'Contact email present', weight: 2, passed: has(/[\w.+-]+@[\w-]+\.[\w.-]+/), detail: 'ATS parsers expect a plain-text email.' },
      { id: 'phone', label: 'Phone number present', weight: 1, passed: has(/(\+?\d[\d\s().-]{7,}\d)/), detail: 'Include a reachable phone number.' },
      { id: 'links', label: 'LinkedIn / portfolio link', weight: 1, passed: has(/linkedin\.com|github\.com|https?:\/\//i), detail: 'Add a LinkedIn or portfolio URL.' },
      { id: 'experience', label: 'Experience section', weight: 2, passed: /experience|employment|work history|professional background/i.test(norm), detail: 'A clearly labelled experience section helps ATS categorise roles.' },
      { id: 'education', label: 'Education section', weight: 1, passed: /education|b\.?tech|bachelor|master|degree|university|diploma/i.test(norm), detail: 'Add an education section.' },
      { id: 'skills', label: 'Skills section', weight: 1, passed: /skills|technolog|tech stack|competenc/i.test(norm), detail: 'A dedicated skills section boosts keyword parsing.' },
      { id: 'length', label: 'Appropriate length (200–1000 words)', weight: 2, passed: words.length >= 200 && words.length <= 1000, detail: `Currently ${words.length} words.` },
      { id: 'quantified', label: 'Quantified achievements (≥3)', weight: 2, passed: quantifiedBullets >= 3, detail: `Found ${quantifiedBullets} lines with numbers/metrics.` },
      { id: 'actionverbs', label: 'Action-verb bullet points (≥5)', weight: 1, passed: actionVerbLines >= 5, detail: `Found ${actionVerbLines} bullets starting with a strong verb.` },
    ];
    return { checks, quantifiedBullets };
  }

  private recommendations(hits: KeywordHit[], checks: AtsCheck[], missing: string[]): string[] {
    const recs: string[] = [];
    const missingHard = hits.filter((h) => !h.matched && h.hardSkill).map((h) => h.term);
    if (missingHard.length) {
      recs.push(`Add these missing hard-skill keywords where you truthfully have them: ${missingHard.slice(0, 8).join(', ')}.`);
    }
    const missingSoft = missing.filter((m) => !missingHard.includes(m));
    if (missingSoft.length) {
      recs.push(`Weave in other job-description terms naturally: ${missingSoft.slice(0, 8).join(', ')}.`);
    }
    for (const c of checks.filter((c) => !c.passed)) {
      recs.push(`${c.label}: ${c.detail}`);
    }
    if (!recs.length) recs.push('Strong match — no critical gaps detected. Fine-tune wording to mirror the job description.');
    return recs;
  }

  // ─── Text helpers ──────────────────────────────────────────────────────────
  private normalize(text: string): string {
    return (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9+#./\s-]/g, ' ')
      .split(/\s+/)
      // Trim dangling . / - from token ends (sentence periods, list slashes)
      // while keeping symbols that are internal to a token: node.js, ci/cd,
      // front-end. Keep + and # so c++ / c# survive.
      .map((t) => t.replace(/^[./-]+/, '').replace(/[./-]+$/, ''))
      .filter(Boolean)
      .join(' ');
  }

  private stem(w: string): string {
    return w.replace(/(ing|ed|es|s)$/i, '');
  }

  private phraseInText(phrase: string, normText: string): boolean {
    const p = this.normalize(phrase);
    if (!p) return false;
    // Boundary: preceded by start/non-alphanumeric; not followed by another
    // alphanumeric, and not followed by an internal symbol+alphanumeric. The
    // second lookahead stops a term from matching as a prefix of a symbol-joined
    // token — e.g. "node" must NOT match inside "node.js" — while still allowing
    // a trailing sentence period ("postgresql.") to count as a boundary.
    return new RegExp(`(^|[^a-z0-9])${this.escape(p)}(?![a-z0-9])(?![./+#-][a-z0-9])`).test(normText);
  }

  private isPresent(term: string, resumeNorm: string, resumeStems: Set<string>): boolean {
    if (term.includes(' ') || /[+#./-]/.test(term)) return this.phraseInText(term, resumeNorm);
    return resumeStems.has(this.stem(term));
  }

  private escape(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
