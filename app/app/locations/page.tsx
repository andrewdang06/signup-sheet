import { DeleteLocationButton, LocationForm } from "@/components/forms/location-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireOrganizationContext } from "@/lib/auth";
import { listLocations } from "@/lib/queries/locations";

function formatAddress(location: {
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
}) {
  return [
    location.address_line_1,
    location.address_line_2,
    [location.city, location.state].filter(Boolean).join(", "),
    location.postal_code,
    location.country,
  ]
    .filter(Boolean)
    .join(" • ");
}

export default async function LocationsPage() {
  const context = await requireOrganizationContext();
  const locations = await listLocations(context.organization.id);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Locations"
        title="Restaurant locations"
        description="Keep each location’s stock and reminders isolated so managers only see what matters to their store."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Add a location</CardTitle>
            <CardDescription>Create the stores or kitchens your team operates.</CardDescription>
          </CardHeader>
          <CardContent>
            <LocationForm mode="create" />
          </CardContent>
        </Card>

        {locations.length === 0 ? (
          <EmptyState
            description="Add your first location to start tracking stock and reminders by store."
            title="No locations yet"
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {locations.map((location) => (
              <Card key={location.id}>
                <CardHeader>
                  <CardTitle>{location.name}</CardTitle>
                  <CardDescription>{formatAddress(location) || "Address not added yet."}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="rounded-2xl bg-stone-100 px-4 py-3 text-sm text-muted">Timezone: {location.timezone}</div>
                  <LocationForm
                    defaultValues={{
                      name: location.name,
                      code: location.code ?? "",
                      addressLine1: location.address_line_1 ?? "",
                      addressLine2: location.address_line_2 ?? "",
                      city: location.city ?? "",
                      state: location.state ?? "",
                      postalCode: location.postal_code ?? "",
                      country: location.country ?? "",
                      timezone: location.timezone,
                    }}
                    locationId={location.id}
                    mode="edit"
                  />
                  {context.membership?.role === "owner" ? <DeleteLocationButton locationId={location.id} /> : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
