import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { InsertCatalog } from "@shared/schema";

export function useCatalog(type?: 'front' | 'back') {
  return useQuery({
    queryKey: type ? [api.catalog.list.path, { type }] : [api.catalog.list.path],
    queryFn: async () => {
      const url = type ? `${api.catalog.list.path}?type=${type}` : api.catalog.list.path;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch catalog");
      return api.catalog.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateCatalogItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertCatalog) => {
      // Ensure numerics are converted if schema requires
      const payload = {
        ...data,
        costPrice: Number(data.costPrice),
        sellPrice: Number(data.sellPrice),
        vatRate: data.vatRate ? Number(data.vatRate) : 0.16
      };

      const res = await fetch(api.catalog.create.path, {
        method: api.catalog.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to create item");
      return api.catalog.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.catalog.list.path] }),
  });
}
