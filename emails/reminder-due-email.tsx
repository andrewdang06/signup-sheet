import { Body, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";

export function ReminderDueEmail({
  restaurantName,
  reminderTitle,
  locationName,
  dueAt,
}: {
  restaurantName: string;
  reminderTitle: string;
  locationName: string;
  dueAt: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>{reminderTitle} is due in StockPing</Preview>
      <Body style={{ backgroundColor: "#f6f1e8", fontFamily: "Arial, sans-serif", padding: "24px" }}>
        <Container style={{ backgroundColor: "#fffaf2", borderRadius: "20px", padding: "32px" }}>
          <Heading style={{ color: "#1f2937", marginTop: 0 }}>Reminder due</Heading>
          <Text style={{ color: "#4b5563" }}>
            {restaurantName} has a reminder that needs attention at {locationName}.
          </Text>
          <Section style={{ backgroundColor: "#fef3c7", borderRadius: "16px", padding: "16px", margin: "24px 0" }}>
            <Text style={{ color: "#78350f", fontSize: "18px", fontWeight: 700, margin: 0 }}>{reminderTitle}</Text>
            <Text style={{ color: "#92400e", marginBottom: 0 }}>Due: {dueAt}</Text>
          </Section>
          <Text style={{ color: "#6b7280", marginBottom: 0 }}>Open StockPing to mark it complete or leave a completion note.</Text>
        </Container>
      </Body>
    </Html>
  );
}
