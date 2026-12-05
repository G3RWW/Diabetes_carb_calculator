import { redirect } from "next/navigation";
import TopBar from "../components/TopBar";
import LoginForm from "./LoginForm";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <>
      <TopBar showNav={false} />
      <main className="page-narrow">
        <LoginForm />
      </main>
    </>
  );
}
