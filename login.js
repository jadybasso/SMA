// Tempo máximo (em ms) que esperamos a ESP32 responder (10 segundos)
const TIMEOUT_CONEXAO = 10000;

// Rota que a ESP32 deve responder
const ROTA_ESP = "/dados";

const form = document.getElementById("loginForm");
const ipInput = document.getElementById("espIp");
const msg = document.getElementById("loginMsg");
const btn = document.getElementById("btnConectar");
const btnEntrarAssim = document.getElementById("btnEntrarAssim");

// Se o usuário já tinha digitado um IP antes, pré-preenche o campo
const ipSalvo = localStorage.getItem("esp_ip");
if (ipSalvo) {
  ipInput.value = ipSalvo;
}

// Valida se a string é um IPv4 válido (ex: 192.168.1.50)
function ipValido(ip) {
  const partes = ip.split(".");
  if (partes.length !== 4) return false;
  return partes.every((parte) => {
    if (!/^\d{1,3}$/.test(parte)) return false;
    const numero = Number(parte);
    return numero >= 0 && numero <= 255;
  });
}

// Tenta se conectar na ESP32 via HTTP Fetch com AbortController para Timeout
function testarConexao(ip) {
  return new Promise((resolve) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_CONEXAO);

    fetch(`http://${ip}${ROTA_ESP}`, { 
      method: "GET",
      signal: controller.signal 
    })
      .then((res) => {
        clearTimeout(timeoutId);
        resolve(res.ok); // Retorna true se status for 200 OK
      })
      .catch((erro) => {
        clearTimeout(timeoutId);
        console.warn("Erro ao tentar conectar com a ESP32:", erro.message);
        resolve(false);
      });
  });
}

function mostrarMensagem(texto, tipo) {
  msg.textContent = texto;
  msg.dataset.tipo = tipo;
}

function alternarCarregando(carregando) {
  btn.disabled = carregando;
  ipInput.disabled = carregando;
  btn.textContent = carregando ? "Conectando..." : "Conectar";
}

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const ip = ipInput.value.trim();

  if (!ipValido(ip)) {
    mostrarMensagem("Digite um IP válido. Ex: 192.168.1.50", "erro");
    return;
  }

  alternarCarregando(true);
  mostrarMensagem("Procurando a ESP32 na rede...", "info");
  if (btnEntrarAssim) btnEntrarAssim.hidden = true;

  const conectou = await testarConexao(ip);

  alternarCarregando(false);

  if (conectou) {
    localStorage.setItem("esp_ip", ip);
    mostrarMensagem("ESP32 conectada! Entrando...", "ok");
    setTimeout(() => {
      window.location.href = "site.html";
    }, 500);
  } else {
    mostrarMensagem(
      "Não foi possível conectar à ESP32 nesse IP. Verifique se ela está ligada e na mesma rede Wi-Fi.",
      "erro"
    );
    localStorage.setItem("esp_ip", ip);
    if (btnEntrarAssim) btnEntrarAssim.hidden = false;
  }
});

// Permite entrar no site mesmo sem a ESP32 responder
if (btnEntrarAssim) {
  btnEntrarAssim.addEventListener("click", () => {
    window.location.href = "site.html";
  });
}