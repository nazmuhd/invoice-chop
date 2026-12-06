import { useEffect, useRef, useState } from "react";
import { getImage } from "./imageStore";

export function useImage(src: string | null | undefined): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!src) {
      setImage(null);
      return;
    }
    let cancelled = false;
    const next = new Image();
    next.onload = () => {
      if (!cancelled) setImage(next);
    };
    next.onerror = () => {
      if (!cancelled) setImage(null);
    };
    next.src = src;
    return () => {
      cancelled = true;
      next.onload = null;
      next.onerror = null;
    };
  }, [src]);

  return image;
}

export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) setReady(true);
      });
    } else {
      setReady(true);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  return ready;
}

export function useEscape(handler: () => void, active: boolean): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handlerRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
}

export function useStoredImage(ref: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!ref) {
      setUrl(null);
      return;
    }
    if (ref.startsWith("data:") || ref.startsWith("blob:")) {
      setUrl(ref);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;
    getImage(ref)
      .then((blob) => {
        if (!blob) {
          if (active) setUrl(null);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        if (active) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ref]);

  return url;
}

export function useQrDataUrl(value: string | null): string | null {  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const text = value?.trim();
    if (!text) {
      setDataUrl(null);
      return;
    }
    let cancelled = false;
    import("qrcode")
      .then((module) => {
        const QRCode = module.default ?? module;
        return QRCode.toDataURL(text, {
          margin: 1,
          width: 256,
          errorCorrectionLevel: "M",
          color: { dark: "#1e3a8a", light: "#ffffff" },
        });
      })
      .then((url: string) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [value]);

  return dataUrl;
}
