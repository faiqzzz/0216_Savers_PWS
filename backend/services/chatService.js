const env = require("../config/env");
const dashboardService = require("./dashboardService");

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function buildFallbackReply(message, summary) {
  const lower = message.toLowerCase();
  const totalSavings = formatRupiah(summary.total_savings);
  const income = formatRupiah(summary.monthly_income);
  const expense = formatRupiah(summary.monthly_expense);
  const net = formatRupiah(summary.net_cashflow);

  if (lower.includes("tabungan") || lower.includes("target") || lower.includes("saldo")) {
    const targetList =
      summary.priority_targets && summary.priority_targets.length > 0
        ? summary.priority_targets
            .map(
              (t) =>
                `- **${t.title}**: ${formatRupiah(t.current_amount)} / ${formatRupiah(t.target_amount)} (${t.progress_percent}%, tenggat ${t.deadline})`
            )
            .join("\n")
        : "- Belum ada target tabungan aktif. Yuk buat target pertamamu di menu Target!";

    return (
      `Total tabungan terkumpul Anda saat ini sebesar **${totalSavings}** dengan **${summary.target_counts.active} target aktif**.\n\n` +
      `Target prioritas Anda:\n${targetList}\n\n` +
      `Saran Savers: Sisihkan minimal 20% dari pemasukan bulanan untuk mempercepat pencapaian target prioritas terdekat.`
    );
  }

  if (lower.includes("pengeluaran") || lower.includes("hemat") || lower.includes("boros") || lower.includes("budget")) {
    return (
      `Ringkasan arus kas Anda pada periode ${summary.period.month}/${summary.period.year}:\n` +
      `- Pemasukan: **${income}**\n` +
      `- Pengeluaran: **${expense}**\n` +
      `- Arus Kas Bersih: **${net}**\n\n` +
      `Saran Savers: Terapkan prinsip alokasi 50/30/20 (50% kebutuhan pokok, 30% keinginan, 20% tabungan). ` +
      (summary.role === "PRO"
        ? `Sebagai pengguna **PRO**, Anda dapat memanfaatkan modul **Anggaran Bulanan** untuk memantau ambang peringatan 80% dan 100%.`
        : `Anda dapat mengaktifkan simulasi paket **PRO** pada menu Profil untuk mengakses pemantauan Anggaran Bulanan dan Rencana Berkala.`)
    );
  }

  return (
    `Selamat datang di **Asisten Keuangan Savers**.\n\n` +
    `Ringkasan kondisi keuangan Anda saat ini:\n` +
    `- Total Tabungan: **${totalSavings}** (${summary.target_counts.active} target aktif)\n` +
    `- Pemasukan Bulan Ini: **${income}**\n` +
    `- Pengeluaran Bulan Ini: **${expense}**\n` +
    `- Arus Kas Bersih: **${net}**\n\n` +
    `Silakan ajukan pertanyaan terkait *progres target tabungan*, *evaluasi pengeluaran*, atau *strategi pencapaian target Anda*.`
  );
}

async function sendMessage(userId, { message, history = [] }) {
  const summary = await dashboardService.getSummary(userId);

  const systemPrompt = [
    "Anda adalah Asisten Keuangan Savers yang profesional dan sopan dalam Bahasa Indonesia baku (gunakan sapaan 'Anda').",
    "Jawab secara ringkas, terstruktur, praktis, dan berbasis data finansial pengguna berikut (jangan mengarang angka lain):",
    `- Role akun: ${summary.role}`,
    `- Total Tabungan Terkumpul: ${formatRupiah(summary.total_savings)}`,
    `- Pemasukan Bulan Ini: ${formatRupiah(summary.monthly_income)}`,
    `- Pengeluaran Bulan Ini: ${formatRupiah(summary.monthly_expense)}`,
    `- Arus Kas Bersih Bulan Ini: ${formatRupiah(summary.net_cashflow)}`,
    `- Jumlah Target Aktif: ${summary.target_counts.active}, Selesai: ${summary.target_counts.completed}`,
    `- Target Prioritas: ${JSON.stringify(summary.priority_targets.map((t) => ({ title: t.title, current: t.current_amount, target: t.target_amount, progress: t.progress_percent, deadline: t.deadline })))}`,
  ].join("\n");

  const contextSnapshot = {
    total_savings: summary.total_savings,
    monthly_income: summary.monthly_income,
    monthly_expense: summary.monthly_expense,
    active_targets: summary.target_counts.active,
  };

  if (!env.openRouterApiKey) {
    return {
      reply: buildFallbackReply(message, summary),
      provider: "local-fallback",
      model: "savers-rule-assistant",
      context_snapshot: contextSnapshot,
    };
  }

  try {
    const messages = [
      { role: "system", content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user", content: message },
    ];

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.openRouterApiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": env.openRouterSiteUrl,
        "X-Title": env.openRouterAppName,
      },
      body: JSON.stringify({
        model: env.openRouterModel,
        messages,
        temperature: 0.6,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenRouter HTTP ${response.status}`);
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content?.trim() || buildFallbackReply(message, summary);

    return {
      reply,
      provider: "openrouter",
      model: data?.model || env.openRouterModel,
      context_snapshot: contextSnapshot,
    };
  } catch {
    return {
      reply: buildFallbackReply(message, summary),
      provider: "local-fallback",
      model: "savers-rule-assistant",
      fallback_reason: "OpenRouter tidak dapat dijangkau sementara.",
      context_snapshot: contextSnapshot,
    };
  }
}

module.exports = {
  sendMessage,
};
