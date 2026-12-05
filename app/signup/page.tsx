import Link from "next/link";
import { redirect } from "next/navigation";
import TopBar from "../components/TopBar";
import SignupForm from "./SignupForm";
import { getCurrentUser } from "@/lib/session";
import { isRegistrationEnabled } from "@/lib/system";
import { MSG } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/");
  const enabled = await isRegistrationEnabled();
  return (
    <>
      <TopBar showNav={false} />
      <main className="page-narrow">
        {enabled ? (
          <SignupForm />
        ) : (
          <div className="card stack">
            <h1 className="page-title" style={{ marginBottom: 0 }}>
              Sukurkite paskyrą
            </h1>
            <div className="alert alert-note" role="alert">
              {MSG.registrationDisabled} Jei jums reikia paskyros, kreipkitės į sistemos administratorių.
            </div>
            <p className="muted" style={{ textAlign: "center", margin: 0 }}>
              Jau turite paskyrą? <Link href="/login">Prisijungti</Link>
            </p>
          </div>
        )}
      </main>
    </>
  );
}
