import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertCatalog } from "@shared/routes";

export function useCatalog() {
  return useQuery({
    queryKey: [api.catalog.list.path],
    queryFn: async () => {
      const res = await fetch(api.catalog.list.path);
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
