"use client";
import { useState } from "react";
import {
  MailPlus,
  UserRoundCheck,
  Copy,
  Send,
  MailOpen,
  LockKeyhole,
  UsersRound,
  ChevronRight,
} from "lucide-react";
import { State } from "./common";
import { api } from "./shared";
import { AccessNote, SignOut } from "./provider";

type Props = { data: State; load: () => Promise<void> };
export function AccountLabel({ data }: { data: State }) {
  return (
    <div className="accountLabel">
      <UserRoundCheck />
      <span>{data.accountEmail}</span>
      <SignOut />
    </div>
  );
}
export function Invitations({ data, load }: Props) {
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  if (!data.inbox.length) return null;
  async function respond(action: string, code: string) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const result = await api({ action, code });
      if (result.room) {
        window.location.assign("/?room=" + result.room);
        return;
      }
      await load();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please try again.");
      await load();
    } finally {
      wait(false);
    }
  }
  return (
    <div className="invites">
      <h2>
        <MailOpen /> Partner invitations
      </h2>
      {data.inbox.map((inv) => (
        <div className="incoming" key={inv.code}>
          <strong>{inv.name}</strong>
          <small>{inv.email}</small>
          <p>
            Join their space to see and share memories together.{" "}
            {data.first
              ? "Your current memories stay separate. Any pending invitation you created will be canceled."
              : ""}
          </p>
          <div className="pairActions">
            <button
              className="primary"
              type="button"
              disabled={busy}
              onClick={() => respond("acceptInvite", inv.code)}
            >
              Accept &amp; join
            </button>
            <button
              className="link"
              type="button"
              disabled={busy}
              onClick={() => respond("declineInvite", inv.code)}
            >
              Decline
            </button>
          </div>
        </div>
      ))}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
export function PartnerBar({ data, open }: { data: State; open: () => void }) {
  const count = data.inbox.length;
  if (data.paired) return null;
  return (
    <button className="partnerBar" onClick={open}>
      <span>
        <UsersRound />
      </span>
      <div>
        <strong>
          {data.linked
            ? "Your personal space"
            : count
              ? "Partner invitations (" + count + ")"
              : data.outgoing
                ? "Invitation pending"
                : "Invite your partner"}
        </strong>
        <small>
          {data.linked
            ? "Switch to your shared space"
            : count
              ? "Review requests for " + data.accountEmail
              : data.outgoing?.email || "Connect using their Gmail address"}
        </small>
      </div>
      <ChevronRight />
    </button>
  );
}
export function Partner({ data, load }: Props) {
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [copied, copy] = useState(false);
  const pending = data.outgoing;
  const url = typeof window === "undefined" ? "" : window.location.origin + "/";
  async function update(args: Record<string, string>) {
    if (busy) return;
    wait(true);
    warn("");
    copy(false);
    try {
      await api(args);
      await load();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }
  const draft = pending
    ? "https://mail.google.com/mail/?" +
      new URLSearchParams({
        view: "cm",
        fs: "1",
        to: pending.email,
        su: "Join me on CoupleSpace",
        body:
          "I invited you to share a private space on CoupleSpace. Open " +
          url +
          " and sign in with " +
          pending.email +
          " to review my invitation. It expires in seven days.",
      }).toString()
    : "";
  return (
    <div className="partnerPanel">
      <AccountLabel data={data} />
      <Invitations data={data} load={load} />
      {data.linked ? (
        <div className="incoming">
          <strong>
            {data.paired
              ? "Connected with " + (data.me ? data.first : data.second)
              : "Your personal space"}
          </strong>
          {data.partnerEmail && <small>{data.partnerEmail}</small>}
          <p>
            {data.paired
              ? "Only the two linked accounts can open your shared memories."
              : "These entries are visible only to you."}
          </p>
          {data.otherRoom && (
            <a className="soft" href={"/?room=" + data.otherRoom}>
              {data.paired ? "Open my personal space" : "Open our shared space"}
            </a>
          )}
        </div>
      ) : pending ? (
        <div className="pending">
          <h3>Waiting for acceptance</h3>
          <b>{pending.email}</b>
          <p>
            They’ll see this invitation when they sign in. It expires on{" "}
            {new Date(pending.expires).toLocaleDateString()}. No email has been
            sent.
          </p>
          <AccessNote />
          <div className="pairActions">
            <a
              className="primary"
              href={draft}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Send />
              Open Gmail draft
            </a>
            <button
              className="soft"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  copy(true);
                } catch {
                  warn("Copy this link: " + url);
                }
              }}
            >
              <Copy />
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <button
            className="link"
            disabled={busy}
            onClick={() =>
              update({ action: "cancelInvite", code: pending.code })
            }
          >
            Cancel invitation
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            update({ action: "invite", email: String(fd.get("email")) });
          }}
        >
          <h3>Connect by Gmail</h3>
          <p>
            Enter the exact email they use to sign in. They can accept the
            invitation even if they join later.
          </p>
          <label>
            Partner’s Google account email
            <input
              type="email"
              name="email"
              placeholder="partner@gmail.com"
              required
              maxLength={254}
            />
          </label>
          <div className="pairInfo">
            <LockKeyhole />
            <small>
              Your partner will see your name and email. Accepting gives them
              access to existing and future memories in this space.
            </small>
          </div>
          <AccessNote />
          <button className="primary full" disabled={busy}>
            <MailPlus />
            {busy ? "Creating…" : "Create invitation"}
          </button>
          <small>You can send a Gmail draft or copy the link next.</small>
        </form>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
