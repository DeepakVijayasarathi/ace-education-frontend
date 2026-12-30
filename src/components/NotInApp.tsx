import { Card } from "@/components/ui/card";

/** Shown in the mobile app in place of fee and payment screens (store rules). Nothing to tap, on purpose. */
export function NotInApp() {
  return (
    <Card className="mx-auto max-w-md p-8 text-center" role="status">
      <h1 className="text-lg font-bold text-foreground">Not available in the app</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This section is not part of the mobile app. For questions about your account, contact ACE Education (I).
      </p>
    </Card>
  );
}
