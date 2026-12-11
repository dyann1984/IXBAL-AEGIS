"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function setLang(lang: string) {
  if (lang !== "es" && lang !== "en") return; // validate untrusted input
  (await cookies()).set("lang", lang, { path: "/", maxAge: 31536000, sameSite: "lax", httpOnly: false });
  revalidatePath("/", "layout");
}
