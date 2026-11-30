import { PhoneFrame } from "@/components/app/phone-frame";
import { SignupForm } from "@/components/signup-form";

export const dynamic = "force-dynamic";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  const role = params.role === "teacher" ? "teacher" : "student";
  return (
    <PhoneFrame innerClassName="overflow-hidden">
      <SignupForm role={role} />
    </PhoneFrame>
  );
}
