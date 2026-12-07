
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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

        files.push({ name: item.name, url: signed.signedUrl, contentType: item.metadata?.mimetype || "" });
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
                   
