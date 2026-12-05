"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Field from "../components/Field";
import { normalizeScannedBarcode, validateBarcode } from "@/lib/validation";

const CAMERA_ERROR = "Kamera neprieinama. Leiskite naudoti kamerą arba įveskite kodą ranka.";

/** Skenavimo langas (L5): F3, F4, NF6, NF7. */
export default function Scanner({ date, startManual }: { date: string | null; startManual: boolean }) {
  const router = useRouter();
  const [cameraState, setCameraState] = useState<"starting" | "running" | "error">("starting");
  const [manualOpen, setManualOpen] = useState(startManual);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);
  const dateQuery = date ? `?date=${date}` : "";

  useEffect(() => {
    let stopped = false;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Nėra kameros API");
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        if (stopped) return;
        scanner = new Html5Qrcode("barcode-reader", {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
          ],
          useBarCodeDetectorIfSupported: true,
          verbose: false,
        });
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 260, height: 150 } },
          (decoded) => {
            // Kodas nuskaitomas automatiškai – mygtuko spausti nereikia (NF6).
            if (handled.current) return;
            const normalized = normalizeScannedBarcode(decoded);
            if (!validateBarcode(normalized).ok) return;
            handled.current = true;
            router.push(`/lookup/${normalized}${dateQuery}`);
          },
          () => {},
        );
        if (stopped) {
          scanner.stop().catch(() => {});
          return;
        }
        setCameraState("running");
      } catch {
        if (!stopped) {
          setCameraState("error");
          setManualOpen(true);
        }
      }
    })();

    return () => {
      stopped = true;
      if (scanner?.isScanning) scanner.stop().catch(() => {});
    };
  }, [router, dateQuery]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const check = validateBarcode(code);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    router.push(`/lookup/${check.value}${dateQuery}`);
  }

  return (
    <div className="grid-2">
      <div className="camera" aria-label="Kameros vaizdas">
        <div id="barcode-reader" />
        {cameraState !== "running" && (
          <div className="camera-frame" style={{ position: "absolute" }} aria-hidden>
            ||| || |||
          </div>
        )}
      </div>

      <section className="stack">
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>
            Skenavimas
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Nukreipkite kamerą į brūkšninį kodą. Kodas nuskaitomas automatiškai.
          </p>
        </div>

        {cameraState === "error" ? (
          <div className="alert alert-note" role="alert">
            {CAMERA_ERROR}
          </div>
        ) : (
          <div className="alert alert-note">
            Jei kamera neprieinama arba kodas nenuskaitomas, įveskite jį ranka.
          </div>
        )}

        {manualOpen ? (
          <form className="stack" onSubmit={handleSearch} noValidate>
            <Field
              id="barcode"
              label="Brūkšninis kodas"
              inputMode="numeric"
              autoComplete="off"
              placeholder="5901234123457"
              value={code}
              error={error}
              autoFocus={cameraState === "error" || startManual}
              onChange={(e) => setCode(e.target.value)}
            />
            <button type="submit" className="btn btn-block">
              Ieškoti
            </button>
          </form>
        ) : (
          <button type="button" className="btn btn-block" onClick={() => setManualOpen(true)}>
            Įvesti kodą ranka
          </button>
        )}

        <Link href={date ? `/?date=${date}` : "/"} style={{ textAlign: "center" }}>
          Atgal į dienoraštį
        </Link>
      </section>
    </div>
  );
}
