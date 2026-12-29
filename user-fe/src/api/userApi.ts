import type { UserSession } from '@/components/layout/Navbar';

export interface PlanItem {
  id: number;
  code: string;
  name: string;
  priceEur: number;
  tokensIncluded: number;
  unlimitedScans: boolean;
  canExportPdf?: boolean;
  hasLabDiscounts?: boolean;
  description?: string | null;
}

type PlanResponse = Partial<PlanItem> & {
  tier?: string;
  display_name?: string;
  price_eur?: string | number;
  tokens_included?: number;
  has_unlimited_scans?: boolean;
  can_export_pdf?: boolean;
  has_lab_discounts?: boolean;
};

export interface GuideStandard {
  id: number;
  code: string;
  title: string;
  description: string | null;
  official_url: string | null;
  compliance_rules: {
    id: number;
    clause_reference: string;
    title: string;
  }[];
}

export interface GuidesOverview {
  standards: GuideStandard[];
  checklist: string[];
  sampleReport: {
    fileName: string;
    score: number;
    passedRules: string[];
    missingRules: string[];
    recommendation: string;
  };
}

export interface DossierComponentItem {
  id: number;
  component_name: string;
  has_ce_mark: boolean;
  is_rohs_compliant: boolean;
}

export interface CreatedDossier {
  id: number;
  title: string;
  internal_reference: string | null;
}

export interface DossierItem extends CreatedDossier {
  dossier_components: DossierComponentItem[];
}

export interface AuditReportItem {
  id: number;
  documentName?: string | null;
  complianceScore?: number | null;
  status?: string | null;
  summary?: string | null;
  createdAt?: string;
}

export interface AuditRuleResult {
  id: number;
  clause: string;
  title: string;
  recommendation?: string | null;
}

export interface AuditStandard {
  id: number;
  code: string;
  title: string;
  activeRuleCount: number;
}

export interface AuditResult {
  report: { id: number; file_name: string };
  tokenCost: number;
  tokensBalance: number;
  evaluation: {
    tier: string;
    score: number;
    passedRules: AuditRuleResult[];
    missingRules: AuditRuleResult[];
    recommendationsIncluded: boolean;
    canExportPdf: boolean;
    labDiscountCode: string | null;
  };
}
function normalizePlan(raw: PlanResponse): PlanItem {
  const code = String(raw?.code ?? raw?.tier ?? 'PLAN');
  return {
    id: Number(raw?.id ?? 0),
    code,
    name: String(raw?.name ?? raw?.display_name ?? code),
    priceEur: Number(raw?.priceEur ?? raw?.price_eur ?? 0),
    tokensIncluded: Number(raw?.tokensIncluded ?? raw?.tokens_included ?? 0),
    unlimitedScans: Boolean(
      raw?.unlimitedScans ?? raw?.has_unlimited_scans ?? false,
    ),
    canExportPdf: Boolean(raw?.canExportPdf ?? raw?.can_export_pdf ?? false),
    hasLabDiscounts: Boolean(
      raw?.hasLabDiscounts ?? raw?.has_lab_discounts ?? false,
    ),
    description: raw?.description ?? null,
  };
}

class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('eucheck_token');
  const headers: HeadersInit = {
    ...(init?.headers ?? {}),
  };

  if (!(init?.body instanceof FormData)) {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...init,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      Array.isArray(data?.message)
        ? data.message.join(', ')
        : data?.message || `Eroare HTTP ${res.status}`;
    throw new ApiRequestError(message, res.status);
  }

  return data as T;
}

export const userApi = {
  login(email: string, password: string) {
    return request<{ accessToken?: string; token?: string; user: UserSession }>(
      '/api/user/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
    );
  },

  register(payload: { email: string; password: string; full_name?: string }) {
    return request<{ accessToken?: string; token?: string; user: UserSession }>(
      '/api/user/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  getAccount(accountId: number) {
    return request<{ plans?: PlanResponse[]; [key: string]: unknown }>(`/api/user/account?accountId=${accountId}`).then(
      (data) => ({
        ...data,
        plans: Array.isArray(data?.plans) ? data.plans.map(normalizePlan) : [],
      }),
    );
  },

  async getPlans(signal?: AbortSignal) {
    const data = await request<PlanResponse[] | { plans?: PlanResponse[] }>('/api/user/plans', { signal });
    const list = Array.isArray(data) ? data : data?.plans ?? [];
    return list.map(normalizePlan);
  },

  getGuides(signal?: AbortSignal) {
    return request<GuidesOverview>('/api/user/guides', { signal });
  },

  listDossiers(accountId: number, signal?: AbortSignal) {
    return request<DossierItem[]>(`/api/user/dossiers?accountId=${accountId}`, { signal });
  },

  createDossier(payload: {
    accountId: number;
    title: string;
    internalReference?: string;
  }) {
    return request<CreatedDossier>('/api/user/dossiers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteDossier(id: number, accountId: number) {
    return request<{ deleted: boolean }>(
      `/api/user/dossiers/${id}?accountId=${accountId}`,
      { method: 'DELETE' },
    );
  },

  addComponent(
    dossierId: number,
    payload: {
      accountId: number;
      componentName: string;
      hasCeMark: boolean;
      isRohsCompliant: boolean;
    },
  ) {
    return request<DossierComponentItem>(
      `/api/user/dossiers/${dossierId}/components`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async listAuditStandards(signal?: AbortSignal) {
    const options = { signal, cache: 'no-store' } as const;
    try {
      const standards = await request<AuditStandard[]>('/api/user/audit/standards', options);
      return { standards, needsServerRestart: false };
    } catch (error) {
      if (!(error instanceof ApiRequestError) || error.status !== 404) throw error;

      const { standards } = await request<GuidesOverview>('/api/user/guides', options);
      return {
        standards: standards.map(({ id, code, title, compliance_rules }) => ({
          id, code, title, activeRuleCount: compliance_rules.length,
        })),
        needsServerRestart: true,
      };
    }
  },

  runAudit(formData: FormData) {
    return request<AuditResult>('/api/user/audit', {
      method: 'POST',
      body: formData,
    });
  },

  listReports(accountId: number) {
    return request<AuditReportItem[]>(`/api/user/reports?accountId=${accountId}`);
  },

  deleteReport(id: number, accountId: number) {
    return request<{ deleted: boolean }>(
      `/api/user/reports/${id}?accountId=${accountId}`,
      { method: 'DELETE' },
    );
  },

  requestB2bOrder(payload: {
    accountId: number;
    tier: string;
    isCompany: boolean;
    requestId: string;
    password: string;
    invoiceName?: string;
    invoiceVatNumber?: string;
    billingAddress?: string;
    country?: string;
  }) {
    return request<{ account: UserSession; order: { id: number; status: string }; message: string }>('/api/user/orders/b2b', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
