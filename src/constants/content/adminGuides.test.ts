/// <reference types="node" />

import * as fs from 'fs';
import * as path from 'path';
import { Ionicons } from '@expo/vector-icons';

import { ADMIN_CONTENT_META, ADMIN_GUIDES } from './adminGuides';
import { ADMIN_GUIDE_SEARCH_KEYWORDS, getAdminGuideSearchKeywords } from './adminGuideSearchKeywords';
import type { AdminGuideCategory } from '../../types/content';

const VALID_CATEGORIES: AdminGuideCategory[] = [
  'immigration',
  'visa',
  'daily-law',
  'traffic',
  'health',
  'money',
  'license',
];

const CORE_SETUP_GUIDE_IDS = [
  'residence-card-validity',
  'residence-card-info-change',
  're-entry',
  'spouse-notification',
  'remittance',
];

const NORMAL_STRUCTURED_GUIDE_IDS = [
  'school-enrollment-children',
  'juminzei-local-tax',
  'garbage-sorting-rules',
  'marriage-procedures-japan',
  'annual-health-checkup-kensin',
];

const VISA_IMMIGRATION_STRUCTURED_GUIDE_IDS = [
  'permanent-residency-eijuu',
  'highly-skilled-professional',
  'ginou-jisshu-to-tokutei-ginou',
  'tokutei-katsudo-46-job-hunt',
];

const MONEY_STRUCTURED_GUIDE_IDS = [
  'home-purchase-mortgage',
  'sole-proprietor-kojin-jigyo',
  'credit-card-for-foreigners',
  'nisa-investment',
];

const TRAFFIC_STRUCTURED_GUIDE_IDS = [
  'moped-motorcycle-registration',
  'bicycle-insurance',
  'traffic-accident-response',
];

const LICENSE_STRUCTURED_GUIDE_IDS = [
  'drivers-license',
  'drivers-license-renewal',
  'car-shaken-insurance',
];

const TRUSTED_LICENSE_SOURCE_HOSTS = new Set([
  'www.npa.go.jp',
  'www.keishicho.metro.tokyo.lg.jp',
  'english.jaf.or.jp',
  'www.jaf.or.jp',
  'jaf.or.jp',
  'www.jidoushatouroku-portal.mlit.go.jp',
  'www.mlit.go.jp',
  'soudanguide.sonpo.or.jp',
  'www.sonpo.or.jp',
]);

const REQUIRED_LICENSE_SOURCE_HOSTS: Record<string, string[]> = {
  'drivers-license': ['www.keishicho.metro.tokyo.lg.jp', 'english.jaf.or.jp'],
  'drivers-license-renewal': ['www.npa.go.jp', 'www.keishicho.metro.tokyo.lg.jp'],
  'car-shaken-insurance': ['www.jidoushatouroku-portal.mlit.go.jp', 'soudanguide.sonpo.or.jp'],
};

const REQUIRED_TRAFFIC_ACCIDENT_SOURCE_HOSTS = [
  'www.mlit.go.jp',
  'www.police.pref.kanagawa.jp',
  'www.fdma.go.jp',
  'soudanguide.sonpo.or.jp',
  'www.jsdc.or.jp',
];

const REQUIRED_ADMIN_GUIDE_SEARCH_KEYWORDS: Record<string, string[]> = {
  'traffic-accident-response': ['110', '119', 'jiko', '交通事故証明書'],
  'drivers-license': ['gaimen', '外免切替'],
  'drivers-license-renewal': ['koshin', '免許更新'],
  'car-shaken-insurance': ['shaken', '車検'],
  'residence-card': ['gia han visa', 'zairyu kikan koshin'],
  'permission-activity-outside-status': ['shikakugai', '28 gio'],
  'visa-status-overview': ['zairyu shikaku', 'visa types'],
  'permanent-residency-eijuu': ['eijuu', 'vinh tru'],
  'remittance': ['gui tien', 'wise'],
  'juminzei-local-tax': ['juminzei', 'resident tax'],
  'school-enrollment-children': ['nhap hoc cho con', 'school enrollment'],
  'childcare-parental-leave': ['ikukyu', 'parental leave'],
};

const REQUIRED_SEARCH_KEYWORD_COVERAGE_GUIDE_IDS = Array.from(
  new Set([
    ...CORE_SETUP_GUIDE_IDS,
    ...VISA_IMMIGRATION_STRUCTURED_GUIDE_IDS,
    ...MONEY_STRUCTURED_GUIDE_IDS,
    'residence-card',
    'address-change',
    'job-change-notification',
    'permission-activity-outside-status',
    'bank-account',
    'visa-status-overview',
    'ssw-training-worker-2027',
    'first-7-days-in-japan',
    'first-30-days-work-study-japan',
    'first-90-days-in-japan',
    'family-stay-invitation',
    'short-stay-relative-visit',
    'japan-policy-update-2026-foreign-residents',
    'japan-policy-2026-action-by-user-type',
    'visa-highlights-2026',
    'parents-elderly-relatives',
    'baby-born-in-japan',
    'nursery-kindergarten-guide',
    'divorce-custody-name-residence',
    'renting-and-buying-home',
    'tax-year-end-adjustment-filing',
    'pension-exemption-refund',
    'banking-remittance-anti-fraud',
    'status-of-residence-change',
    'moving-in-notification',
    'my-number-card',
    'daily-law-basics',
    'hanko-inkan',
    'unemployment-benefits',
    'return-to-vietnam-checklist',
    'myna-portal-digital',
    'school-enrollment-children',
    'juminzei-local-tax',
    'garbage-sorting-rules',
    'workplace-accident-rousai',
    'marriage-procedures-japan',
    'childcare-parental-leave',
    'special-fraud-tokushu-sagi',
    'kakutei-shinkoku',
    'payslip-reading',
    'labor-rights-dispute',
    'naturalization-kika',
    'marriage-certificate-vn-japan',
  ])
);

function expectNonEmptyText(value: string) {
  expect(value.trim().length).toBeGreaterThan(0);
}

function expectNonEmptyTextArray(items: string[] | undefined) {
  if (items === undefined) return;

  expect(items.length).toBeGreaterThan(0);

  for (const item of items) {
    expectNonEmptyText(item);
  }
}

function expectRequiredTextArray(items: string[] | undefined) {
  expect(items).toBeDefined();
  expectNonEmptyTextArray(items);
}

function expectRequiredChecklist(items: { label: string; required: boolean; note?: string }[] | undefined) {
  expect(items).toBeDefined();
  expect(items?.length).toBeGreaterThan(0);

  for (const item of items ?? []) {
    expectNonEmptyText(item.label);
    expect(typeof item.required).toBe('boolean');

    if (item.note) {
      expectNonEmptyText(item.note);
    }
  }
}

function expectRequiredFaq(items: { question: string; answer: string }[] | undefined) {
  expect(items).toBeDefined();
  expect(items?.length).toBeGreaterThan(0);

  for (const item of items ?? []) {
    expectNonEmptyText(item.question);
    expectNonEmptyText(item.answer);
  }
}

function collectRequiredAssetPaths() {
  const guidesDir = path.join(__dirname, 'adminGuides', 'guides');
  const guideFiles = fs
    .readdirSync(guidesDir)
    .filter((name) => name.endsWith('.ts') && name !== 'index.ts');

  const out: { absolute: string; declaredIn: string }[] = [];
  for (const name of guideFiles) {
    const filePath = path.join(guidesDir, name);
    const source = fs.readFileSync(filePath, 'utf8');
    for (const match of source.matchAll(/require\('([^']+)'\)/g)) {
      const relative = match[1];
      if (!relative) continue;
      out.push({ absolute: path.resolve(filePath, '..', relative), declaredIn: name });
    }
  }
  return out;
}

describe('ADMIN_GUIDES content quality', () => {
  it('has valid content metadata', () => {
    expect(ADMIN_CONTENT_META.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(ADMIN_CONTENT_META.sources.length).toBeGreaterThan(0);

    for (const source of ADMIN_CONTENT_META.sources) {
      expectNonEmptyText(source.label);
      expect(source.url).toMatch(/^https:\/\//);
    }
  });

  it('uses unique guide ids', () => {
    const ids = ADMIN_GUIDES.map((guide) => guide.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('references only committed assets that exist on disk', () => {
    const assetEntries = collectRequiredAssetPaths();

    expect(assetEntries.length).toBeGreaterThan(0);

    for (const entry of assetEntries) {
      expect(fs.existsSync(entry.absolute)).toBe(true);
    }
  });

  it('has required category and official source links for every guide', () => {
    for (const guide of ADMIN_GUIDES) {
      expect(VALID_CATEGORIES).toContain(guide.category);
      expect(guide.officialLinks.length).toBeGreaterThan(0);

      for (const link of guide.officialLinks) {
        expect(link.label.trim().length).toBeGreaterThan(0);
        expect(link.url).toMatch(/^https:\/\//);
      }
    }
  });

  it('has non-empty display text', () => {
    for (const guide of ADMIN_GUIDES) {
      expectNonEmptyText(guide.title);
      expectNonEmptyText(guide.titleJp);
      expectNonEmptyText(guide.description);
      expect(guide.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(['high', 'normal', undefined]).toContain(guide.priority);
      expect(guide.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(Ionicons.glyphMap[guide.icon]).toBeDefined();

      if (guide.heroImage) {
        expectNonEmptyText(guide.heroImageCaption ?? '');
      }
    }
  });

  it('keeps search keyword metadata clean when present', () => {
    for (const guide of ADMIN_GUIDES) {
      if (!guide.searchKeywords) continue;

      expect(guide.searchKeywords.length).toBeGreaterThan(0);
      expect(new Set(guide.searchKeywords.map((keyword) => keyword.toLowerCase())).size).toBe(
        guide.searchKeywords.length,
      );

      for (const keyword of guide.searchKeywords) {
        expectNonEmptyText(keyword);
      }
    }
  });

  it('keeps centralized search keyword metadata clean', () => {
    for (const [guideId, keywords] of Object.entries(ADMIN_GUIDE_SEARCH_KEYWORDS)) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(keywords.length).toBeGreaterThan(0);
      expect(new Set(keywords.map((keyword) => keyword.toLowerCase())).size).toBe(keywords.length);

      for (const keyword of keywords) {
        expectNonEmptyText(keyword);
      }
    }
  });

  it('covers key admin guide groups with search keywords', () => {
    for (const guideId of REQUIRED_SEARCH_KEYWORD_COVERAGE_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(getAdminGuideSearchKeywords(guide!).length).toBeGreaterThan(0);
    }
  });

  it('keeps critical admin guide search keywords discoverable', () => {
    for (const [guideId, keywords] of Object.entries(REQUIRED_ADMIN_GUIDE_SEARCH_KEYWORDS)) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      const searchKeywords = new Set(getAdminGuideSearchKeywords(guide!).map((keyword) => keyword.toLowerCase()));

      for (const keyword of keywords) {
        expect(searchKeywords).toContain(keyword.toLowerCase());
      }
    }
  });

  it('keeps high-priority guides fully structured', () => {
    const highPriorityGuides = ADMIN_GUIDES.filter((guide) => guide.priority === 'high');

    expect(highPriorityGuides.length).toBeGreaterThan(0);

    for (const guide of highPriorityGuides) {
      expect(guide.heroImage).toBeDefined();
      expectNonEmptyText(guide.heroImageCaption ?? '');
      expectRequiredTextArray(guide.whoIsThisFor);
      expectRequiredTextArray(guide.whenToDo);
      expectRequiredTextArray(guide.whereToDo);
      expectRequiredChecklist(guide.documentsChecklist);
      expectRequiredTextArray(guide.commonMistakes);
      expectRequiredFaq(guide.faq);
    }
  });

  it('keeps core setup guides structured', () => {
    for (const guideId of CORE_SETUP_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(guide?.priority).toBe('normal');
      expect(guide?.heroImage).toBeDefined();
      expectNonEmptyText(guide?.heroImageCaption ?? '');
      expectRequiredTextArray(guide?.whoIsThisFor);
      expectRequiredTextArray(guide?.whenToDo);
      expectRequiredTextArray(guide?.whereToDo);
      expectRequiredChecklist(guide?.documentsChecklist);
      expectRequiredTextArray(guide?.commonMistakes);
      expectRequiredFaq(guide?.faq);
    }
  });

  it('keeps selected normal guides structured', () => {
    for (const guideId of NORMAL_STRUCTURED_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(guide?.priority).toBe('normal');
      expect(guide?.heroImage).toBeDefined();
      expectNonEmptyText(guide?.heroImageCaption ?? '');
      expectRequiredTextArray(guide?.whoIsThisFor);
      expectRequiredTextArray(guide?.whenToDo);
      expectRequiredTextArray(guide?.whereToDo);
      expectRequiredChecklist(guide?.documentsChecklist);
      expectRequiredTextArray(guide?.commonMistakes);
      expectRequiredFaq(guide?.faq);
    }
  });

  it('keeps selected visa and immigration guides structured', () => {
    for (const guideId of VISA_IMMIGRATION_STRUCTURED_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(guide?.priority).toBe('normal');
      expect(guide?.heroImage).toBeDefined();
      expectNonEmptyText(guide?.heroImageCaption ?? '');
      expectRequiredTextArray(guide?.whoIsThisFor);
      expectRequiredTextArray(guide?.whenToDo);
      expectRequiredTextArray(guide?.whereToDo);
      expectRequiredChecklist(guide?.documentsChecklist);
      expectRequiredTextArray(guide?.commonMistakes);
      expectRequiredFaq(guide?.faq);
    }
  });

  it('keeps post-graduation job-hunt guidance distinct from designated activities 46', () => {
    const guide = ADMIN_GUIDES.find((item) => item.id === 'tokutei-katsudo-46-job-hunt');

    expect(guide).toBeDefined();
    expect(guide?.title).not.toContain('46');
    expect(guide?.titleJp).toContain('継続就職活動');
    expect(guide?.description).toContain('khác với 特定活動46号');
    expect(guide?.officialLinks.some((link) => link.url.includes('designatedactivities14'))).toBe(true);
    expect(guide?.officialLinks.some((link) => link.url.includes('designatedactivities11'))).toBe(true);
  });

  it('keeps selected money guides structured', () => {
    for (const guideId of MONEY_STRUCTURED_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(guide?.category).toBe('money');
      expect(guide?.priority).toBe('normal');
      expect(guide?.heroImage).toBeDefined();
      expectNonEmptyText(guide?.heroImageCaption ?? '');
      expectRequiredTextArray(guide?.whoIsThisFor);
      expectRequiredTextArray(guide?.whenToDo);
      expectRequiredTextArray(guide?.whereToDo);
      expectRequiredChecklist(guide?.documentsChecklist);
      expectRequiredTextArray(guide?.commonMistakes);
      expectRequiredFaq(guide?.faq);
    }
  });

  it('uses public source links for NISA guidance', () => {
    const guide = ADMIN_GUIDES.find((item) => item.id === 'nisa-investment');

    expect(guide).toBeDefined();
    expect(guide?.officialLinks.every((link) => link.url.includes('fsa.go.jp') || link.url.includes('nta.go.jp'))).toBe(
      true,
    );
  });

  it('keeps selected traffic guides structured', () => {
    for (const guideId of TRAFFIC_STRUCTURED_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(guide?.category).toBe('traffic');
      expect(guide?.priority).toBe('normal');
      expect(guide?.heroImage).toBeDefined();
      expectNonEmptyText(guide?.heroImageCaption ?? '');
      expectRequiredTextArray(guide?.whoIsThisFor);
      expectRequiredTextArray(guide?.whenToDo);
      expectRequiredTextArray(guide?.whereToDo);
      expectRequiredChecklist(guide?.documentsChecklist);
      expectRequiredTextArray(guide?.commonMistakes);
      expectRequiredFaq(guide?.faq);
    }
  });

  it('keeps motorcycle registration sources pointed at MLIT guidance', () => {
    const guide = ADMIN_GUIDES.find((item) => item.id === 'moped-motorcycle-registration');

    expect(guide).toBeDefined();
    expect(guide?.officialLinks.some((link) => link.url.includes('mlit.go.jp'))).toBe(true);
    expect(guide?.officialLinks.some((link) => link.url.includes('jidoushatouroku-portal.mlit.go.jp'))).toBe(true);
    expect(guide?.officialLinks.some((link) => link.url.includes('keikenkyo.or.jp'))).toBe(false);
  });

  it('keeps traffic accident guidance tied to police, fire, MLIT, insurance, and certificate sources', () => {
    const guide = ADMIN_GUIDES.find((item) => item.id === 'traffic-accident-response');
    const hosts = new Set((guide?.officialLinks ?? []).map((link) => new URL(link.url).hostname));

    expect(guide).toBeDefined();
    expect(guide?.category).toBe('traffic');

    for (const requiredHost of REQUIRED_TRAFFIC_ACCIDENT_SOURCE_HOSTS) {
      expect(hosts).toContain(requiredHost);
    }
  });

  it('keeps selected license guides structured', () => {
    for (const guideId of LICENSE_STRUCTURED_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);

      expect(guide).toBeDefined();
      expect(guide?.category).toBe('license');
      expect(guide?.priority).toBe('normal');
      expect(guide?.heroImage).toBeDefined();
      expectNonEmptyText(guide?.heroImageCaption ?? '');
      expectRequiredTextArray(guide?.whoIsThisFor);
      expectRequiredTextArray(guide?.whenToDo);
      expectRequiredTextArray(guide?.whereToDo);
      expectRequiredChecklist(guide?.documentsChecklist);
      expectRequiredTextArray(guide?.commonMistakes);
      expectRequiredFaq(guide?.faq);
    }
  });

  it('keeps selected license guides tied to trusted official sources', () => {
    for (const guideId of LICENSE_STRUCTURED_GUIDE_IDS) {
      const guide = ADMIN_GUIDES.find((item) => item.id === guideId);
      const hosts = new Set((guide?.officialLinks ?? []).map((link) => new URL(link.url).hostname));

      expect(guide).toBeDefined();

      for (const host of hosts) {
        expect(TRUSTED_LICENSE_SOURCE_HOSTS).toContain(host);
      }

      for (const requiredHost of REQUIRED_LICENSE_SOURCE_HOSTS[guideId] ?? []) {
        expect(hosts).toContain(requiredHost);
      }
    }
  });

  it('has ordered, complete steps', () => {
    for (const guide of ADMIN_GUIDES) {
      expect(guide.steps.length).toBeGreaterThanOrEqual(2);

      guide.steps.forEach((step, index) => {
        expect(step.step).toBe(index + 1);
        expectNonEmptyText(step.title);
        expectNonEmptyText(step.description);
        expect(Array.isArray(step.documents)).toBe(true);

        for (const document of step.documents) {
          expectNonEmptyText(document);
        }

        if (step.tip) {
          expectNonEmptyText(step.tip);
        }

        if (step.image) {
          expectNonEmptyText(step.imageCaption ?? '');
        }
      });
    }
  });

  it('keeps rich guide sections complete when present', () => {
    for (const guide of ADMIN_GUIDES) {
      expectNonEmptyTextArray(guide.whoIsThisFor);
      expectNonEmptyTextArray(guide.whenToDo);
      expectNonEmptyTextArray(guide.whereToDo);
      expectNonEmptyTextArray(guide.fees);

      if (guide.estimatedTime) {
        expectNonEmptyText(guide.estimatedTime);
      }

      for (const item of guide.documentsChecklist ?? []) {
        expectNonEmptyText(item.label);
        expect(typeof item.required).toBe('boolean');

        if (item.note) {
          expectNonEmptyText(item.note);
        }
      }

      for (const item of guide.faq ?? []) {
        expectNonEmptyText(item.question);
        expectNonEmptyText(item.answer);
      }

      expectNonEmptyTextArray(guide.commonMistakes);
    }
  });

  it('gives every guide a legal scope with a review date after its verification date', () => {
    const missing = ADMIN_GUIDES.filter((guide) => !guide.legalScope).map((guide) => guide.id);
    expect(missing).toEqual([]);

    const backwards = ADMIN_GUIDES.filter(
      (guide) => guide.legalScope && guide.legalScope.nextReviewAt < guide.legalScope.sourceVerifiedAt,
    ).map((guide) => guide.id);
    expect(backwards).toEqual([]);
  });

  it('has no guide more than 30 days past its review date', () => {
    // Run `npm run content:review-due` to see what is due soon. A guide may
    // sit up to 30 days past nextReviewAt before this fails, so a review
    // batch can be planned without blocking unrelated work.
    const graceMs = 30 * 24 * 60 * 60 * 1000;
    const cutoff = new Date(Date.now() - graceMs).toISOString().slice(0, 10);
    const overdue = ADMIN_GUIDES.filter(
      (guide) => guide.legalScope && guide.legalScope.nextReviewAt < cutoff,
    ).map((guide) => `${guide.id} (nextReviewAt ${guide.legalScope?.nextReviewAt})`);
    expect(overdue).toEqual([]);
  });

  it('keeps legal scope and quick action metadata complete when present', () => {
    for (const guide of ADMIN_GUIDES) {
      if (guide.legalScope) {
        expect(['national', 'prefecture', 'municipality', 'mixed']).toContain(guide.legalScope.jurisdiction);
        expect(['low', 'medium', 'high']).toContain(guide.legalScope.riskLevel);
        expectNonEmptyText(guide.legalScope.jurisdictionNote);
        expect(guide.legalScope.sourceVerifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(guide.legalScope.nextReviewAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

        if (guide.legalScope.appliesFrom) {
          expect(guide.legalScope.appliesFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }

        if (guide.legalScope.appliesUntil) {
          expect(guide.legalScope.appliesUntil).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }

        expectNonEmptyTextArray(guide.legalScope.whenToAskExpert);
      }

      if (guide.quickAction) {
        expectNonEmptyText(guide.quickAction.deadline);
        expectNonEmptyText(guide.quickAction.office);
        expectRequiredTextArray(guide.quickAction.doNow);
        expectRequiredTextArray(guide.quickAction.bring);
        expectNonEmptyText(guide.quickAction.ifLate);
        expectRequiredTextArray(guide.quickAction.officialSourceLabels);

        for (const sourceLabel of guide.quickAction.officialSourceLabels) {
          expect(guide.officialLinks.some((link) => link.label === sourceLabel)).toBe(true);
        }
      }
    }
  });
});
