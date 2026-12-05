import Link from "next/link";
import NavLinks from "./NavLinks";

/** Viršutinė meniu juosta (dizaino dokumento 4.3.1). */
export default function TopBar({
  isAdmin = false,
  diaryDate,
  showNav = true,
}: {
  isAdmin?: boolean;
  /** Pagrindiniame lange vietoje skyrių rodoma pasirinkta diena. */
  diaryDate?: string;
  showNav?: boolean;
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="logo" aria-label="Angliavandenių skaičiuoklė – dienoraštis">
          <span className="logo-mark" aria-hidden>
            AS
          </span>
          <span>Angliavandenių skaičiuoklė</span>
        </Link>
        {showNav && <NavLinks isAdmin={isAdmin} diaryDate={diaryDate} />}
      </div>
    </header>
  );
}
