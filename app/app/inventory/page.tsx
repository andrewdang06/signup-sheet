import Link from "next/link";

import { ArchiveInventoryButton, InventoryItemForm, QuantityUpdateForm } from "@/components/forms/inventory-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireOrganizationContext } from "@/lib/auth";
import { listInventoryItems } from "@/lib/queries/inventory";
import { listLocations } from "@/lib/queries/locations";

export default async function InventoryPage() {
  const context = await requireOrganizationContext();
  const [locations, items] = await Promise.all([listLocations(context.organization.id), listInventoryItems(context.organization.id)]);

  const locationOptions = locations.map((location) => ({ id: location.id, name: location.name }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Inventory"
        title="Inventory items"
        description="Track current stock, par levels, and reorder thresholds for each location without spreadsheets."
      />

      {locations.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Add a location first</CardTitle>
            <CardDescription>Inventory items belong to a location, so start there.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" href="/app/locations">
              Go to locations
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[430px_minmax(0,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Add an inventory item</CardTitle>
              <CardDescription>Use clear names and thresholds so low-stock alerts are obvious on shift.</CardDescription>
            </CardHeader>
            <CardContent>
              <InventoryItemForm locations={locationOptions} mode="create" />
            </CardContent>
          </Card>

          {items.length === 0 ? (
            <EmptyState
              description="Add your first stock item to start surfacing low inventory and reminder workflows."
              title="No inventory items yet"
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {items.map((item) => {
                const lowStock = Number(item.current_quantity) <= Number(item.reorder_threshold);

                return (
                  <Card key={item.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle>{item.name}</CardTitle>
                          <CardDescription>
                            {item.locations?.name ?? "Unknown location"} • {item.category}
                          </CardDescription>
                        </div>
                        <Badge variant={lowStock ? "danger" : "success"}>{lowStock ? "Low stock" : "Healthy"}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="grid gap-3 rounded-2xl bg-stone-100 p-4 text-sm text-muted md:grid-cols-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.22em]">Current</p>
                          <p className="mt-1 text-lg font-semibold text-foreground">
                            {item.current_quantity} {item.unit}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.22em]">Par</p>
                          <p className="mt-1 text-lg font-semibold text-foreground">
                            {item.par_level} {item.unit}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.22em]">Reorder</p>
                          <p className="mt-1 text-lg font-semibold text-foreground">
                            {item.reorder_threshold} {item.unit}
                          </p>
                        </div>
                      </div>

                      <QuantityUpdateForm currentQuantity={Number(item.current_quantity)} itemId={item.id} />

                      <InventoryItemForm
                        defaultValues={{
                          locationId: item.location_id,
                          name: item.name,
                          category: item.category,
                          unit: item.unit,
                          currentQuantity: Number(item.current_quantity),
                          parLevel: Number(item.par_level),
                          reorderThreshold: Number(item.reorder_threshold),
                          vendorName: item.vendor_name ?? "",
                          sku: item.sku ?? "",
                          notes: item.notes ?? "",
                        }}
                        itemId={item.id}
                        locations={locationOptions}
                        mode="edit"
                      />

                      <ArchiveInventoryButton itemId={item.id} />
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
