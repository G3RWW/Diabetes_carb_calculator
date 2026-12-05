"use client";
import { signOut } from "next-auth/react";

export default function LogoutButton({ className = "btn btn-secondary btn-block" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => signOut({ callbackUrl: "/login" })}>
      Atsijungti
    </button>
  );
}
