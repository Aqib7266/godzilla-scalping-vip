// Add your Supabase project details here. These are public browser settings.
// NEVER put a Supabase service_role/secret key in this file.
window.GODZILLA_CONFIG = {
  SUPABASE_URL: "PASTE_SUPABASE_PROJECT_URL_HERE",
  SUPABASE_ANON_KEY: "PASTE_SUPABASE_PUBLISHABLE_OR_ANON_KEY_HERE",
  WALLET_ADDRESS: "0x31d336ba91ce549d578b50eb44158c3b7d7f8efb",
  NETWORK_LABEL: "BEP20 (BSC)",
  PLANS: {
    monthly: { label: "Monthly VIP", amount: 15, days: 30 },
    six_months: { label: "6 Months VIP", amount: 60, days: 180 },
    yearly: { label: "Yearly VIP", amount: 150, days: 365 }
  }
};
