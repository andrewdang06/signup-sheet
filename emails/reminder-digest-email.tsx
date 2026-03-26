import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";

export function ReminderDigestEmail({
  restaurantName,
  recipientName,
  dueSoonCount,
  overdueCount,
  items,
}: {
  restaurantName: string;
  recipientName: string;
  dueSoonCount: number;
  overdueCount: number;
  items: Array<{ title: string; locationName: string; dueAt: string; status: string }>;
}) {
  return (
    <Html>
      <Head />
      <Preview>{restaurantName} reminder digest</Preview>
      <Body style={{ backgroundColor: "#f6f1e8", fontFamily: "Arial, sans-serif", padding: "24px" }}>
        <Container style={{ backgroundColor: "#fffaf2", borderRadius: "20px", padding: "32px" }}>
          <Heading style={{ color: "#1f2937", marginTop: 0 }}>Daily reminder digest</Heading>
          <Text style={{ color: "#4b5563" }}>
            {recipientName}, here is the latest operational follow-up for {restaurantName}.
          </Text>
          <Section style={{ backgroundColor: "#f3f4f6", borderRadius: "16px", padding: "16px", margin: "24px 0" }}>
            <Text style={{ color: "#1f2937", margin: 0 }}>Due soon: {dueSoonCount}</Text>
            <Text style={{ color: "#1f2937", marginBottom: 0 }}>Overdue: {overdueCount}</Text>
          </Section>
          {items.map((item) => (
            <Section key={`${item.title}-${item.dueAt}`} style={{ borderTop: "1px solid #e5dccd", padding: "16px 0" }}>
              <Text style={{ color: "#1f2937", fontWeight: 700, margin: 0 }}>{item.title}</Text>
              <Text style={{ color: "#6b7280", margin: "4px 0 0" }}>
                {item.locationName} - {item.status} - {item.dueAt}
              </Text>
            </Section>
          ))}
        </Container>
      </Body>
    </Html>
  );
}
