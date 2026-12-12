
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};


// ───────── Push notifications (Firebase Cloud Messaging v1) ─────────
// Needs one Edge Function secret: FIREBASE_SERVICE_ACCOUNT (the service-account JSON from Firebase).
// Device tokens are kept in the existing avi_shared_content table under id "devices" (no extra SQL needed).
type Tokens = Record<string, string>;

async function loadDevices(admin: any): Promise<Tokens> {
  const { data, error } = await admin.from("avi_shared_content").select("payload").eq("id", "devices").maybeSingle();
  if (error) throw error;
  return (data?.payload?.tokens as Tokens) || {};
}

async function saveDevices(admin: any, tokens: Tokens) {
  const { error } = await admin.from("avi_shared_content").upsert({
    id: "devices",
    payload: { tokens },
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

const b64url = (input: string | ArrayBuffer) => {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let s = "";
  bytes.forEach((c) => (s += String.fromCharCode(c)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

function pemToDer(pem: string): ArrayBuffer {
  const b = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(b);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

let cachedAccess: { token: string; exp: number } | null = null;

async function fcmAccessToken(sa: any): Promise<string> {
  if (cachedAccess && cachedAccess.exp > Date.now() + 60_000) return cachedAccess.token;
  const iat = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat,
    exp: iat + 3600,
  }));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(header + "." + claim));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: header + "." + claim + "." + b64url(sig),
    }),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error_description || "Could not authorise push notifications.");
  cachedAccess = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cachedAccess.token;
}

async function sendPush(sa: any, token: string, title: string, body: string, page: string): Promise<"ok" | "dead" | "fail"> {
  const accessToken = await fcmAccessToken(sa);
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: { token, notification: { title, body }, data: { page }, android: { priority: "HIGH" } },
    }),
  });
  if (res.ok) return "ok";
  const text = await res.text();
  if (res.status === 404 || /UNREGISTERED/.test(text)) return "dead";
  console.error("FCM error", res.status, text);
  return "fail";
}

function buildNotice(kind: string, from: string, text: string, count: number) {
  const who = from || "Someone";
  const n = Math.max(1, count || 1);
  switch (kind) {
    case "message": return { title: "New message ♡", body: `${who}: ${text}`, page: "messages" };
    case "comment": return { title: "New comment ♡", body: `${who}: ${text}`, page: "home" };
    case "like": return { title: "♡", body: `${who} liked one of your memories`, page: "home" };
    case "photo": return { title: "New memory ♡", body: `${who} added ${n > 1 ? n + " photos" : "a photo"}`, page: "memories" };
    case "video": return { title: "New memory ♡", body: `${who} added ${n > 1 ? n + " videos" : "a video"}`, page: "memories" };
    case "song": return { title: "New song ♫", body: `${who} added ${n > 1 ? n + " songs" : "a song"}`, page: "music" };
    default: return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const SHARED_ACCESS_CODE = Deno.env.get("SHARED_ACCESS_CODE")!;

    if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !SHARED_ACCESS_CODE) {
      return json({ error: "The website gateway is not fully configured yet." }, 500);
    }

    const body = await req.json();

    if (!body.code || body.code !== SHARED_ACCESS_CODE) {
      return json({ error: "That shared code isn't correct. Please try again." }, 401);
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const action = body.action;

    if (action === "verify") return json({ ok: true });

    if (action === "list") {
      const bucket = body.bucket;

      if (!["avi-private-gallery", "avi-private-music"].includes(bucket)) {
        return json({ error: "Unknown private library." }, 400);
      }

      const { data, error } = await admin.storage.from(bucket).list("", {
        limit: 100,
        sortBy: { column: "created_at", order: "desc" },
      });

      if (error) throw error;

      const files = [];

      for (const item of (data || [])) {
        if (!item.name || item.name.startsWith(".")) continue;

        const { data: signed, error: signError } =
          await admin.storage.from(bucket).createSignedUrl(item.name, 3600);

        if (signError) throw signError;

        files.push({ name: item.name, url: signed.signedUrl, contentType: item.metadata?.mimetype || "", created_at: item.created_at || "" });
      }

      return json({ files });
    }

    if (action === "upload-ticket") {
      const bucket = body.bucket;

      if (!["avi-private-gallery", "avi-private-music"].includes(bucket)) {
        return json({ error: "Unknown private library." }, 400);
      }

      const safeName = String(body.name || "upload")
        .replace(/[^\w.\-() ]/g, "_")
        .slice(0, 100);

      const path = `${crypto.randomUUID()}-${safeName}`;

      const { data, error } = await admin.storage.from(bucket)
        .createSignedUploadUrl(path, { upsert: false });

      if (error) throw error;

      return json({
        path,
        token: data.token,
        signedUrl: data.signedUrl,
      });
    }

    if (action === "signed-url") {
      const bucket = body.bucket;

      if (!["avi-private-gallery", "avi-private-music"].includes(bucket)) {
        return json({ error: "Unknown private library." }, 400);
      }

      const { data, error } = await admin.storage.from(bucket)
        .createSignedUrl(String(body.name), 3600);

      if (error) throw error;

      return json({ url: data.signedUrl });
    }

    if (action === "delete") {
      const bucket = body.bucket;

      if (!["avi-private-gallery", "avi-private-music"].includes(bucket)) {
        return json({ error: "Unknown private library." }, 400);
      }

      const { error } = await admin.storage.from(bucket).remove([String(body.name)]);

      if (error) throw error;

      return json({ ok: true });
    }

    if (action === "register-device") {
      const device = String(body.device || "").slice(0, 80);
      const token = String(body.token || "").slice(0, 400);
      if (!device || !token) return json({ error: "Missing device details." }, 400);
      const tokens = await loadDevices(admin);
      for (const [d, t] of Object.entries(tokens)) if (t === token && d !== device) delete tokens[d];
      tokens[device] = token;
      await saveDevices(admin, tokens);
      return json({ ok: true });
    }

    if (action === "unregister-device") {
      const device = String(body.device || "").slice(0, 80);
      const tokens = await loadDevices(admin);
      if (tokens[device]) {
        delete tokens[device];
        await saveDevices(admin, tokens);
      }
      return json({ ok: true });
    }

    if (action === "notify") {
      const saRaw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
      if (!saRaw) return json({ ok: true, sent: 0, note: "Push is not configured yet." });

      const notice = buildNotice(
        String(body.kind || ""),
        String(body.from || "").slice(0, 24),
        String(body.text || "").slice(0, 140),
        parseInt(String(body.text || "1"), 10),
      );
      if (!notice) return json({ error: "Unknown notification." }, 400);

      const sa = JSON.parse(saRaw);
      const sender = String(body.device || "");
      const tokens = await loadDevices(admin);
      const targets = Object.entries(tokens).filter(([d]) => d !== sender);
      let sent = 0;
      let pruned = false;

      await Promise.all(targets.map(async ([d, t]) => {
        try {
          const r = await sendPush(sa, t, notice.title, notice.body, notice.page);
          if (r === "ok") sent++;
          if (r === "dead") { delete tokens[d]; pruned = true; }
        } catch (e) {
          console.error("push failed", e);
        }
      }));

      if (pruned) await saveDevices(admin, tokens);
      return json({ ok: true, sent });
    }

    if (action === "get-content") {
      const { data, error } = await admin.from("avi_shared_content")
        .select("payload")
        .eq("id", "shared")
        .maybeSingle();

      if (error) throw error;

      return json({
        content: data?.payload ?? { messages: [] },
      });
    }

    if (action === "save-content") {
      const payload = body.content;

      if (
        !payload ||
        !Array.isArray(payload.messages) ||
        payload.messages.length > 500
      ) {
        return json({ error: "That message update is not valid." }, 400);
      }

      const { error } = await admin.from("avi_shared_content").upsert({
        id: "shared",
        payload,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      return json({ ok: true });
    }

    return json({ error: "Unknown request." }, 400);
  } catch (error) {
    console.error(error);

    return json({
      error: error?.message || "Something went wrong. Please try again.",
    }, 500);
  }
});
                   
