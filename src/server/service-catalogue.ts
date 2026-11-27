import 'server-only';

import { SERVICE_IDS, type ServiceId } from '../data/serviceCatalogue.ts';
import { createSupabaseServiceClient } from './supabase.ts';

export type PublicServiceOption = {
  id: ServiceId;
  label: string;
  combinedPackage: boolean;
};

export type ServiceCatalogueResult =
  | { status: 'live'; services: readonly PublicServiceOption[] }
  | { status: 'unavailable'; services: readonly PublicServiceOption[] };

type CatalogueRow = {
  service_code: string | null;
  label: string | null;
  is_combined_package: boolean | null;
};

export async function getPublicServiceCatalogue(
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
): Promise<ServiceCatalogueResult> {
  try {
    const client = createSupabaseServiceClient(env);
    const { data, error } = await client
      .from('service_catalogue')
      .select('service_code, label, is_combined_package')
      .eq('active', true);

    if (error || !Array.isArray(data)) {
      return { status: 'unavailable', services: [] };
    }

    const byId = new Map<ServiceId, PublicServiceOption>();
    for (const row of data as CatalogueRow[]) {
      const code = row.service_code;
      if (!code || !SERVICE_IDS.includes(code as ServiceId)) continue;
      if (typeof row.label !== 'string' || row.label.trim().length === 0) continue;
      byId.set(code as ServiceId, {
        id: code as ServiceId,
        label: row.label,
        combinedPackage: row.is_combined_package === true,
      });
    }

    const services = SERVICE_IDS.map((id) => byId.get(id)).filter(
      (item): item is PublicServiceOption => Boolean(item),
    );

    return { status: 'live', services };
  } catch {
    return { status: 'unavailable', services: [] };
  }
}
