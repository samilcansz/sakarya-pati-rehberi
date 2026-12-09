import { LogOut } from "lucide-react";
import { signOutAction } from "@/lib/actions/auth";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold text-forest transition hover:bg-mint active:scale-95"
      >
        <LogOut className="size-4" strokeWidth={2} aria-hidden="true" />
        Çıkış yap
      </button>
    </form>
  );
}
