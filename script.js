// Limites normativos
const LIMITS = {
  ph: { min: 6.0, max: 9.0 },
  turbidez: { max: 5.0 },
  tds: { max: 1000 },
};

const UPDATE_INTERVAL = 2000;

// Pegando os ids do HTML
const els = {
  statusHero: document.getElementById("statusHero"),

  cardPh: document.getElementById("cardPh"),
  phValue: document.getElementById("phValue"),
  phGauge: document.getElementById("phGauge"),
  phTag: document.getElementById("phTag"),

  cardTurbidez: document.getElementById("cardTurbidez"),
  turbidezValue: document.getElementById("turbidezValue"),
  turbidezGauge: document.getElementById("turbidezGauge"),
  turbidezTag: document.getElementById("turbidezTag"),

  cardTds: document.getElementById("cardTds"),
  tdsValue: document.getElementById("tdsValue"),
  tdsGauge: document.getElementById("tdsGauge"),
  tdsTag: document.getElementById("tdsTag"),

  statusValue: document.getElementById("statusValue"),
  statusDetail: document.getElementById("statusDetail"),
  statusTimestamp: document.getElementById("statusTimestamp"),

  tablePhValue: document.getElementById("tablePhValue"),
  tablePhSituation: document.getElementById("tablePhSituation"),
  tableTurbidezValue: document.getElementById("tableTurbidezValue"),
  tableTurbidezSituation: document.getElementById("tableTurbidezSituation"),

  tableTdsValue: document.getElementById("tableTdsValue"),
  tableTdsSituation: document.getElementById("tableTdsSituation"),

  signalDot: document.getElementById("signalDot"),
  deviceText: document.getElementById("deviceText"),
};

/* Atualiza a bolinha e o texto de status da ESP32 no cabeçalho */
function updateDeviceStatus(conectado) {
  if (!els.signalDot || !els.deviceText) return;

  els.signalDot.dataset.status = conectado ? "online" : "offline";
  els.deviceText.textContent = conectado ? "ESP32 conectada" : "ESP32 offline";
}

/* Converte um valor em uma porcentagem para o preenchimento do "gauge" */
function toGaugePercent(value, displayMin, displayMax) {
  const clamped = Math.min(Math.max(value, displayMin), displayMax);
  return ((clamped - displayMin) / (displayMax - displayMin)) * 100;
}

/* Avalia o pH */
function evaluatePh(value) {
  if (value < LIMITS.ph.min || value > LIMITS.ph.max) {
    return { ok: false, level: "danger", label: "Fora da faixa" };
  }
  const nearLimit = value < LIMITS.ph.min + 0.4 || value > LIMITS.ph.max - 0.4;
  return nearLimit
    ? { ok: true, level: "warn", label: "Dentro do limite" }
    : { ok: true, level: "ok", label: "Adequado" };
}

/* Avalia a turbidez */
function evaluateTurbidez(value) {
  if (value >= LIMITS.turbidez.max) {
    return { ok: false, level: "danger", label: "Acima do limite" };
  }
  const nearLimit = value >= LIMITS.turbidez.max - 1;
  return nearLimit
    ? { ok: true, level: "warn", label: "Próximo do limite" }
    : { ok: true, level: "ok", label: "Adequado" };
}

/* Avalia o TDS */
function evaluateTds(value) {
  if (value >= LIMITS.tds.max) {
    return { ok: false, level: "danger", label: "Acima do limite" };
  }
  const nearLimit = value >= LIMITS.tds.max - 150;
  return nearLimit
    ? { ok: true, level: "warn", label: "Próximo do limite" }
    : { ok: true, level: "ok", label: "Adequado" };
}

/* Mapeia o nível (ok/warn/danger) para a cor usada no preenchimento do gauge */
function corDoNivel(level) {
  if (level === "danger") return "var(--perigo)";
  if (level === "warn") return "var(--cuidado)";
  return "var(--ok)";
}

/* Atualiza o cartão de pH na tela. */
function renderPh(value) {
  const evaluation = evaluatePh(value);

  els.phValue.textContent = value.toFixed(2);
  els.phGauge.style.width = `${toGaugePercent(value, 0, 14)}%`;
  els.phGauge.style.background = corDoNivel(evaluation.level);

  els.phTag.textContent = evaluation.label;
  els.phTag.dataset.level = evaluation.level;

  if (els.cardPh) els.cardPh.dataset.level = evaluation.level;

  els.tablePhValue.textContent = `${value.toFixed(2)} pH`;
  els.tablePhSituation.textContent = evaluation.ok ? "Adequado" : "Inadequado";
  els.tablePhSituation.dataset.level = evaluation.ok ? "ok" : "danger";

  return evaluation;
}

/* Atualiza o cartão de Turbidez na tela. */
function renderTurbidez(value) {
  const evaluation = evaluateTurbidez(value);

  els.turbidezValue.textContent = value.toFixed(1);
  els.turbidezGauge.style.width = `${toGaugePercent(value, 0, 10)}%`;
  els.turbidezGauge.style.background = corDoNivel(evaluation.level);

  els.turbidezTag.textContent = evaluation.label;
  els.turbidezTag.dataset.level = evaluation.level;

  if (els.cardTurbidez) els.cardTurbidez.dataset.level = evaluation.level;

  els.tableTurbidezValue.textContent = `${value.toFixed(1)} NTU`;
  els.tableTurbidezSituation.textContent = evaluation.ok ? "Adequado" : "Inadequado";
  els.tableTurbidezSituation.dataset.level = evaluation.ok ? "ok" : "danger";

  return evaluation;
}

/* Atualiza o cartão de TDS na tela. */
function renderTds(value) {
  const evaluation = evaluateTds(value);

  els.tdsValue.textContent = value.toFixed(0);
  els.tdsGauge.style.width = `${toGaugePercent(value, 0, 1200)}%`;
  els.tdsGauge.style.background = corDoNivel(evaluation.level);

  els.tdsTag.textContent = evaluation.label;
  els.tdsTag.dataset.level = evaluation.level;

  if (els.cardTds) els.cardTds.dataset.level = evaluation.level;

  els.tableTdsValue.textContent = `${value.toFixed(0)} mg/L`;
  els.tableTdsSituation.textContent = evaluation.ok ? "Adequado" : "Inadequado";
  els.tableTdsSituation.dataset.level = evaluation.ok ? "ok" : "danger";

  return evaluation;
}

/* Define o status geral da Água com base na validação do pH, turbidez e TDS. */
function updateOverallStatus(phEval, turbidezEval, tdsEval) {
  const isAdequada = phEval.ok && turbidezEval.ok && tdsEval.ok;

  els.statusValue.textContent = isAdequada ? "Adequada" : "Imprópria";
  els.statusValue.dataset.state = isAdequada ? "adequada" : "impropria";

  if (els.statusHero) {
    els.statusHero.dataset.state = isAdequada ? "adequada" : "impropria";
  }

  if (isAdequada) {
    els.statusDetail.textContent =
      "pH, turbidez e TDS dentro dos limites normativos. Estação operando normalmente.";
  } else {
    const motivos = [];
    if (!phEval.ok) motivos.push("pH fora da faixa de 6.0 a 9.0");
    if (!turbidezEval.ok) motivos.push("turbidez acima de 5 NTU");
    if (!tdsEval.ok) motivos.push("TDS acima de 1000 mg/L");
    els.statusDetail.textContent = `Atenção: ${motivos.join(", ")}. Verifique a fonte de água.`;
  }
}

/* Ela Busca os dados da API do ESP32 */
async function runSensorCycle() {
  try {
    let data;

    if (SIMULAR_DADOS) {
      data = gerarDadosSimulados();
    } else {
      const res = await fetch(CONFIG.API_URL);
      if (!res.ok) throw new Error("Resposta inválida da ESP32");
      data = await res.json();
    }

    updateDeviceStatus(true);

    const phEval = renderPh(data.ph);
    const turbidezEval = renderTurbidez(data.turbidez);
    const tdsEval = renderTds(data.tds);

    updateOverallStatus(phEval, turbidezEval, tdsEval);

  } catch (erro) {
    console.error("Erro ao buscar dados:", erro);
    updateDeviceStatus(false);
  }
}

/* Leituras da página */
document.addEventListener("DOMContentLoaded", () => {
  runSensorCycle();

  setInterval(runSensorCycle, UPDATE_INTERVAL);
});