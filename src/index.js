export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== "/connect") {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "POST") {
      return Response.json({ success: false, message: "POST only" }, { status: 405 });
    }

    const body = await request.json().catch(() => ({}));
    const key = String(body.key || "").trim();
    const device = String(body.device || "").trim();

    if (!key || !device) {
      return Response.json({ success: false, message: "Key aur device lazmi hai" });
    }

    const headers = {
      apikey: env.SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      "Content-Type": "application/json"
    };

    const res = await fetch(
      `${env.SUPABASE_URL}/rest/v1/license_keys?code=eq.${encodeURIComponent(key)}&select=*`,
      { headers }
    );
    const rows = await res.json();
    const lic = rows[0];

    if (!lic) return Response.json({ success: false, message: "Galat key" });
    if (lic.banned) return Response.json({ success: false, message: "Key banned hai" });
    if (lic.expires && new Date(lic.expires) < new Date()) {
      return Response.json({ success: false, message: "Key expire ho gayi" });
    }

    if (!lic.device) {
      await fetch(`${env.SUPABASE_URL}/rest/v1/license_keys?id=eq.${lic.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ device })
      });
    } else if (lic.device !== device) {
      return Response.json({ success: false, message: "Yeh key dusri device par lagi hai" });
    }

    let script = "";
    if (lic.lua_id) {
      const sRes = await fetch(
        `${env.SUPABASE_URL}/rest/v1/lua_scripts?id=eq.${lic.lua_id}&select=code`,
        { headers }
      );
      const sRows = await sRes.json();
      script = sRows[0]?.code || "";
    }

    return Response.json({
      success: true,
      message: "Key sahi hai",
      name: lic.name,
      type: lic.type,
      expires: lic.expires,
      script
    });
  }
};
