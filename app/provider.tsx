"use client";
import { useRef, useState, useEffect } from "react";
async function login(action: string, credential?: string) {
  const response = await fetch("/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-couplespace": "1" },
    body: JSON.stringify({ action, credential }),
  });
  if (!response.ok)
    throw Error(
      ((await response.json()) as { error: string }).error || "Sign-in failed.",
    );
  window.location.replace("/");
}
export function SignOut() {
  return (
    <button
      type="button"
      className="accountExit"
      onClick={() =>
        login("logout").catch(() => alert("Couldn’t sign out. Please retry."))
      }
    >
      Sign out
    </button>
  );
}
export function SignIn() {
  const target = useRef<HTMLDivElement>(null);
  const [demo, test] = useState(false),
    [error, warn] = useState(""),
    [status, note] = useState("Loading sign-in…");
  useEffect(() => {
    let active = true;
    async function init() {
      const options = (await fetch("/auth", { cache: "no-store" }).then((r) =>
        r.json(),
      )) as { error?: string; clientId: string; nonce: string; demo?: boolean };
      if (!active) return;
      if (options.error) throw Error(options.error);
      if (options.demo) {
        test(true);
        note(
          "Local test mode. Try one account here and the other in a private window.",
        );
        return;
      }
      if (!options.clientId)
        throw Error(
          "Google sign-in needs a Web client ID. See GOOGLE-SETUP.md.",
        );
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onerror = () => {
        if (active)
          warn(
            "Couldn’t load Google sign-in. Check your connection and reload.",
          );
      };
      script.onload = () => {
        if (!active || !target.current) return;
        const identity = (window as any).google?.accounts?.id;
        if (!identity) {
          warn("Google sign-in is unavailable. Try a different browser.");
          return;
        }
        identity.initialize({
          client_id: options.clientId,
          nonce: options.nonce,
          auto_select: false,
          callback: ({ credential }: { credential: string }) => {
            note("Verifying your account…");
            login("google", credential).catch((e) => {
              note("");
              warn(e.message);
            });
          },
        });
        identity.renderButton(target.current, {
          type: "standard",
          text: "continue_with",
          size: "large",
          theme: "outline",
          shape: "pill",
          width: Math.min(320, target.current.clientWidth),
        });
        note(
          "Use the Gmail address your partner invited or start your own space.",
        );
      };
      document.head.appendChild(script);
    }
    init().catch((e) => {
      if (active) warn(e.message);
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="accountLogin">
      <h1>Welcome to CoupleSpace</h1>
      {status && !error && <p>{status}</p>}
      {!demo && <div className="googleButton" ref={target} />}
      {demo &&
        ["first", "second"].map((id) => (
          <button
            key={id}
            className="soft full"
            onClick={() => login(id).catch((e) => warn(e.message))}
          >
            {id}@example.test
          </button>
        ))}
      {error && (
        <>
          <p role="alert">{error}</p>
          <button className="primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </>
      )}
    </div>
  );
}
export function AccessNote() {
  return (
    <small className="accessNote">
      Only the invited account can accept. Use the exact email shown in their
      account.
    </small>
  );
}
