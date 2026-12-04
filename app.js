(() => {
  const cfg = window.GODZILLA_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const ready = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("PASTE_") &&
                cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  $("year").textContent = new Date().getFullYear();
  const plans = cfg.PLANS || {
    monthly:{label:"Monthly VIP",amount:15,days:30},
    six_months:{label:"6 Months VIP",amount:60,days:180},
    yearly:{label:"Yearly VIP",amount:150,days:365}
  };
  let selectedPlanCode = "monthly";
  function selectPlan(code) {
    if (!plans[code]) return;
    selectedPlanCode = code;
    const plan = plans[code];
    $("amount").value = Number(plan.amount).toFixed(2);
    $("selectedPlanLabel").textContent = `Selected plan: ${plan.label} — ${plan.amount} USDT (${plan.days} days)`;
    document.querySelectorAll(".select-plan").forEach(b => b.classList.toggle("selected", b.dataset.plan === code));
  }
  document.querySelectorAll(".select-plan").forEach(b => b.addEventListener("click", () => {
    selectPlan(b.dataset.plan);
    $("account").scrollIntoView({behavior:"smooth"});
    if (!currentUser) toast("Sign in with Google first, then submit your payment.");
  }));
  selectPlan("monthly");
  $("walletAddress").textContent = cfg.WALLET_ADDRESS || "Not configured";
  $("networkLabel").textContent = cfg.NETWORK_LABEL || "BEP20 (BSC)";
  let supabase = null, currentUser = null, currentProfile = null;

  function toast(msg) {
    $("toast").textContent = msg; $("toast").classList.add("show");
    setTimeout(() => $("toast").classList.remove("show"), 2800);
  }
  function message(msg, ok=false) {
    $("formMessage").textContent = msg;
    $("formMessage").style.color = ok ? "#55c99a" : "#f0a0a0";
  }
  function dateText(v) {
    if (!v) return "—";
    return new Date(v).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});
  }
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  async function refreshProfile() {
    const {data,error} = await supabase.from("profiles").select("*").eq("id",currentUser.id).single();
    if (error) throw error;
    currentProfile = data;
    const active = data.membership_expires_at && new Date(data.membership_expires_at) > new Date();
    $("memberStatus").textContent = active ? "ACTIVE MEMBER" : "NOT ACTIVE";
    $("memberStatus").classList.toggle("active",!!active);
    $("memberPlan").textContent = active ? (data.membership_plan || "Monthly VIP") : "No active plan";
    $("memberExpiry").textContent = active ? dateText(data.membership_expires_at) : "—";
    $("adminPanel").classList.toggle("hidden",!data.is_admin);
  }
  async function loadMyRequests() {
    const {data,error} = await supabase.from("payment_requests").select("*").eq("user_id",currentUser.id).order("created_at",{ascending:false});
    if (error) throw error;
    $("myRequests").innerHTML = data.length ? data.map(r =>
      `<div class="request"><div><b>${escapeHtml(r.amount_usdt)} USDT · ${escapeHtml(r.status.toUpperCase())}</b><small>${escapeHtml(r.tx_hash)} · ${dateText(r.created_at)}</small></div></div>`
    ).join("") : "No requests yet.";
  }
  async function loadAdmin() {
    if (!currentProfile?.is_admin) return;
    const {data,error} = await supabase.from("payment_requests").select("*, profiles(email)").order("created_at",{ascending:false}).limit(100);
    if (error) throw error;
    $("adminRequests").innerHTML = data.length ? data.map(r => `
      <div class="request">
        <div><b>${escapeHtml(r.amount_usdt)} USDT · ${escapeHtml(r.status.toUpperCase())}</b>
        <small>${escapeHtml(r.profiles?.email || r.user_id)} · ${escapeHtml(r.tx_hash)} · ${dateText(r.created_at)}</small></div>
        ${r.status === "pending" ? `<div class="request-actions"><button class="btn btn-small approve" data-approve="${r.id}">Approve 30 days</button><button class="btn btn-small reject" data-reject="${r.id}">Reject</button></div>` : ""}
      </div>`).join("") : "No payment requests.";
  }
  async function loadApp() {
    $("loginBtn").classList.add("hidden"); $("logoutBtn").classList.remove("hidden");
    $("dashboard").classList.remove("hidden"); $("accountHint").textContent = "Your account and membership details.";
    $("userEmail").textContent = currentUser.email || "Google account";
    await refreshProfile(); await loadMyRequests(); await loadAdmin();
  }
  async function init() {
    if (!ready || !window.supabase) {
      $("accountHint").textContent = "Setup needed: add your Supabase URL and publishable/anon key in config.js, then refresh.";
      $("loginBtn").disabled = true; return;
    }
    supabase = window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    const {data:{session}} = await supabase.auth.getSession();
    if (session) { currentUser = session.user; try { await loadApp(); } catch(e) { toast(e.message); } }
    supabase.auth.onAuthStateChange(async (_event,session) => {
      currentUser = session?.user || null;
      if (currentUser) { try { await loadApp(); } catch(e) { toast(e.message); } }
      else {
        currentProfile = null; $("dashboard").classList.add("hidden");
        $("loginBtn").classList.remove("hidden"); $("logoutBtn").classList.add("hidden");
        $("accountHint").textContent = "Sign in with Google to view your membership and submit a payment.";
      }
    });
  }
  $("loginBtn").addEventListener("click", async () => {
    if (!supabase) return;
    const {error} = await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin}});
    if (error) toast(error.message);
  });
  $("logoutBtn").addEventListener("click", async () => { const {error}=await supabase.auth.signOut(); if(error)toast(error.message); });
  $("choosePlanBtn").addEventListener("click", () => {
    $("account").scrollIntoView({behavior:"smooth"});
    if (!currentUser) toast("Sign in with Google first.");
  });
  $("copyWalletBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(cfg.WALLET_ADDRESS || ""); toast("Wallet address copied"); }
    catch { toast("Copy unavailable. Select the address manually."); }
  });
  $("paymentForm").addEventListener("submit", async e => {
    e.preventDefault(); if (!currentUser) return;
    const tx = $("txHash").value.trim(), amount = Number($("amount").value);
    if (!tx || !Number.isFinite(amount) || amount <= 0) return message("Enter a valid transaction ID and amount.");
    const {error} = await supabase.from("payment_requests").insert({
      user_id:currentUser.id, tx_hash:tx, sender_wallet:$("senderWallet").value.trim() || null,
      amount_usdt:amount, status:"pending", plan_code:selectedPlanCode
    });
    if (error) return message(error.message);
    $("paymentForm").reset(); message("Request submitted. Your membership will activate after admin verification.",true);
    await loadMyRequests();
  });
  $("refreshAdmin").addEventListener("click", async () => { try { await loadAdmin(); toast("Requests refreshed"); } catch(e) { toast(e.message); } });
  $("adminRequests").addEventListener("click", async e => {
    const approve = e.target.closest("[data-approve]"), reject = e.target.closest("[data-reject]");
    const id = approve?.dataset.approve || reject?.dataset.reject; if (!id) return;
    try {
      const {data:req,error:readErr} = await supabase.from("payment_requests").select("*").eq("id",id).single();
      if (readErr) throw readErr;
      if (approve) {
        const {data:profile,error:profileErr} = await supabase.from("profiles").select("membership_expires_at").eq("id",req.user_id).single();
        if (profileErr) throw profileErr;
        const now = new Date(), old = profile.membership_expires_at ? new Date(profile.membership_expires_at) : now;
        const start = old > now ? old : now;
        const plan = plans[req.plan_code] || plans.monthly;
        start.setDate(start.getDate() + Number(plan.days));
        const {error:updateProfileErr} = await supabase.from("profiles").update({
          membership_plan:(plans[req.plan_code] || plans.monthly).label, membership_expires_at:start.toISOString()
        }).eq("id",req.user_id);
        if (updateProfileErr) throw updateProfileErr;
        const {error:updateReqErr} = await supabase.from("payment_requests").update({status:"approved",reviewed_at:new Date().toISOString()}).eq("id",id);
        if (updateReqErr) throw updateReqErr;
      } else {
        const {error} = await supabase.from("payment_requests").update({status:"rejected",reviewed_at:new Date().toISOString()}).eq("id",id);
        if (error) throw error;
      }
      await refreshProfile(); await loadMyRequests(); await loadAdmin(); toast(approve ? "Membership activated for 30 days" : "Request rejected");
    } catch(err) { toast(err.message || "Admin action failed"); }
  });
  init().catch(e => toast(e.message));
})();
