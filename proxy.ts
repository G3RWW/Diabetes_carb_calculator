import type { NextFetchEvent, NextRequest } from "next/server";
import { auth } from "@/auth";

type Handler = (req: NextRequest, ev: NextFetchEvent) => Promise<Response | undefined>;
const authProxy = auth as unknown as Handler;

/**
 * Prisijungimo patikra visiems puslapiams (`authorized` atgalinis kvietimas `auth.ts`).
 *
 * Auth.js kiekvienam per tarpinį sluoksnį einančiam atsakymui iš naujo nustato sesijos slapuką
 * (slenkantis galiojimas). Jei užklausa (pvz., nuorodos išankstinis įkėlimas) dar vykdoma, kai
 * vartotojas atsijungia, jos atsakymas atkurtų ką tik ištrintą slapuką ir sesija liktų galioti
 * (TA2.1). Todėl čia sesijos slapukas nebeatnaujinamas: sesija galioja 30 d. nuo prisijungimo.
 */
export async function proxy(req: NextRequest, ev: NextFetchEvent) {
  const res = await authProxy(req, ev);
  if (!res) return res;
  const cookies = res.headers.getSetCookie();
  if (!cookies.some(isSessionCookie)) return res;
  res.headers.delete("set-cookie");
  for (const c of cookies) if (!isSessionCookie(c)) res.headers.append("set-cookie", c);
  return res;
}

function isSessionCookie(setCookie: string) {
  const name = setCookie.slice(0, setCookie.indexOf("=")).trim();
  return /^(__Secure-)?authjs\.session-token(\.\d+)?$/.test(name);
}

export const config = {
  matcher: [
    "/((?!login|signup|api/auth|api/signup|_next/static|_next/image|favicon.ico|icon.svg).*)",
  ],
};
