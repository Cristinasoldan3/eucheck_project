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

export interface GuideItem {
  id: number;
  code: string;
  title: string;
  summary: string;
  category?: string | null;
}

export interface DossierComponentItem {
  id: number;
  name: string;
  standardOrDirective: string;
  notes?: string | null;
}

export interface DossierItem {
  id: number;
  name: string;
  productType?: string | null;
  components?: DossierComponentItem[];
}

export interface AuditReportItem {
  id: number;
  documentName?: string | null;
  complianceScore?: number | null;
  status?: string | null;
  summary?: string | null;
  createdAt?: string;
}
function normalizePlan(raw: any): PlanItem {
  const code = String(raw?.code ?? raw?.tier ?? 'PLAN');
  return {
    id: Number(raw?.id ?? 0),
    code,
    name: String(raw?.name ?? code),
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
    throw new Error(message);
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
    return request<any>(`/api/user/account?accountId=${accountId}`).then(
      (data) => ({
        ...data,
        plans: Array.isArray(data?.plans) ? data.plans.map(normalizePlan) : [],
      }),
    );
  },

  async getPlans() {
    const data = await request<any>('/api/user/plans');
    const list = Array.isArray(data) ? data : data?.plans ?? [];
    return list.map(normalizePlan);
  },

  getGuides() {
    return request<GuideItem[]>('/api/user/guides');
  },

  listDossiers(accountId: number) {
    return request<DossierItem[]>(`/api/user/dossiers?accountId=${accountId}`);
  },

  createDossier(payload: {
    accountId: number;
    name: string;
    productType?: string;
  }) {
    return request<DossierItem>('/api/user/dossiers', {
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
      name: string;
      standardOrDirective: string;
      notes?: string;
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

  runAudit(formData: FormData) {
    return request<AuditReportItem>('/api/user/audit', {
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
    planCode: string;
    companyName?: string;
    notes?: string;
  }) {
    return request<{ ok: boolean; message?: string }>('/api/user/orders/b2b', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};