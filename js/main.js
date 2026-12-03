/* ===========================================================================
   Petshop ANIMAHTML - js/main.js
   Funções temporais (saudação, status da loja, ano), imagens com plano B,
   e formulário de cadastro/agendamento (validação, CPF, calendário).
   =========================================================================== */

// ---- Dados do negócio -------------------------------------------------------
const HORARIO = { abre: 8, fecha: 18 };   // atendimento de segunda a sábado
const SERVICOS = { banho: { nome: "Banho", preco: 60 }, tosa: { nome: "Tosa", preco: 80 } };

// ---- Utilitários ------------------------------------------------------------
const moeda = valor => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Escapa HTML para que o que o usuário digitou nunca seja interpretado como código. */
const escapar = texto => String(texto).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---- Funções temporais ------------------------------------------------------
/** Escreve o ano atual no rodapé. */
function atualizarAno() {
    document.querySelectorAll(".ano-atual").forEach(el => { el.textContent = new Date().getFullYear(); });
}

/** Saudação conforme o horário do dia. */
function mostrarSaudacao() {
    const el = document.getElementById("saudacao");
    if (!el) return;
    const hora = new Date().getHours();
    const periodo = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
    el.textContent = `${periodo}! Bem-vindo ao Petshop ANIMAHTML.`;
}

/** Retorna true se o petshop está em horário de atendimento (segunda a sábado, 8h-18h). */
function lojaAberta(agora = new Date()) {
    const dia = agora.getDay(), hora = agora.getHours();
    return dia >= 1 && dia <= 6 && hora >= HORARIO.abre && hora < HORARIO.fecha;
}

/** Mostra "Aberto agora" ou "Fechado agora" e se atualiza a cada minuto. */
function atualizarStatusLoja() {
    const el = document.getElementById("status-loja");
    if (!el) return;
    const aberto = lojaAberta();
    el.textContent = aberto ? "Aberto agora" : "Fechado agora";
    el.className = "badge " + (aberto ? "text-bg-success" : "text-bg-secondary");
}

// ---- Imagens ----------------------------------------------------------------
/** Se uma imagem de produto não carregar, troca por uma imagem local de aviso. */
function configurarImagens() {
    document.querySelectorAll("img[data-fallback]").forEach(img => {
        const trocar = () => { img.src = "img/placeholder.svg"; };
        img.addEventListener("error", trocar, { once: true });
        if (img.complete && img.naturalWidth === 0) trocar();
    });
}

// ---- Formulário -------------------------------------------------------------
/** Data de hoje no formato AAAA-MM-DD (hora local), usada como data mínima do calendário. */
function hojeISO() {
    const h = new Date(), p = n => String(n).padStart(2, "0");
    return `${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}`;
}

/** Aplica a máscara 000.000.000-00 enquanto o usuário digita. */
function mascararCpf(valor) {
    return valor.replace(/\D/g, "").slice(0, 11)
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

/** Valida o CPF pelos dois dígitos verificadores. */
function cpfValido(cpf) {
    const n = cpf.replace(/\D/g, "");
    if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
    const digito = qtd => {
        let soma = 0;
        for (let i = 0; i < qtd; i++) soma += Number(n[i]) * (qtd + 1 - i);
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };
    return digito(9) === Number(n[9]) && digito(10) === Number(n[10]);
}

/** Não há atendimento aos domingos. */
function validarData(campo) {
    if (!campo.value) { campo.setCustomValidity(""); return; }
    const domingo = new Date(campo.value + "T00:00").getDay() === 0;
    campo.setCustomValidity(domingo ? "Não atendemos aos domingos." : "");
}

/** Monta o texto de confirmação com os dados informados. */
function montarResumo(form) {
    const valor = nome => form.elements[nome].value.trim();
    const marcado = nome => form.querySelector(`input[name="${nome}"]:checked`).value;
    const servico = SERVICOS[marcado("servico")];
    const [ano, mes, dia] = valor("data").split("-");
    const metodo = marcado("metodo") === "telebusca"
        ? "Tele-busca (buscamos o pet no endereço informado)"
        : "Entrega do pet no local (você leva até o petshop)";

    return `<h2 class="h5">Agendamento recebido!</h2>
        <p class="mb-1"><strong>Cliente:</strong> ${escapar(valor("nome"))} (${escapar(valor("email"))})</p>
        <p class="mb-1"><strong>Pet:</strong> ${escapar(valor("pet-nome"))}, ${escapar(valor("especie"))}, ${escapar(valor("raca"))}, ${escapar(valor("idade"))} ano(s)</p>
        <p class="mb-1"><strong>Serviço:</strong> ${servico.nome} (a partir de ${moeda(servico.preco)})</p>
        <p class="mb-1"><strong>Método:</strong> ${metodo}</p>
        <p class="mb-0"><strong>Quando:</strong> ${dia}/${mes}/${ano} às ${escapar(valor("horario"))}</p>`;
}

/** Liga as validações e o envio do formulário de cadastro e agendamento. */
function configurarFormulario() {
    const form = document.getElementById("form-cadastro");
    if (!form) return;

    const cpf = form.elements.cpf, data = form.elements.data;
    const resultado = document.getElementById("resultado");

    // Serviço pré-selecionado pelo link da página inicial (cadastro.html?servico=banho)
    const servicoUrl = new URLSearchParams(location.search).get("servico");
    const opcao = servicoUrl && form.querySelector(`input[name="servico"][value="${CSS.escape(servicoUrl)}"]`);
    if (opcao) opcao.checked = true;

    data.min = hojeISO();   // calendário não permite datas passadas

    cpf.addEventListener("input", () => { cpf.value = mascararCpf(cpf.value); cpf.setCustomValidity(""); });
    data.addEventListener("input", () => validarData(data));

    // Depois da primeira tentativa de envio, mantém os avisos de erro atualizados enquanto o usuário corrige
    form.addEventListener("input", () => { if (form.classList.contains("was-validated")) atualizarErros(form); });

    form.addEventListener("submit", evento => {
        evento.preventDefault();
        cpf.setCustomValidity(cpfValido(cpf.value) ? "" : "CPF inválido.");
        validarData(data);

        if (!form.checkValidity()) {
            form.classList.add("was-validated");
            atualizarErros(form);
            form.querySelector("input:invalid, select:invalid, textarea:invalid").focus();
            return;
        }

        const html = montarResumo(form);   // lê os dados antes de limpar o formulário
        form.reset();
        resultado.innerHTML = html;
        resultado.classList.remove("d-none");
        resultado.focus();
    });

    form.addEventListener("reset", () => {
        form.classList.remove("was-validated");
        limparErros(form);
        resultado.classList.add("d-none");
    });
}

// ---- Carrossel --------------------------------------------------------------
/** Botão para pausar/retomar a troca automática. Respeita "reduzir movimento" do sistema. */
function configurarCarrossel() {
    const el = document.getElementById("destaques"), botao = document.getElementById("pausar-carrossel");
    if (!el || !botao || typeof bootstrap === "undefined") return;
    const carrossel = bootstrap.Carousel.getOrCreateInstance(el);
    let pausado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const atualizar = () => {
        pausado ? carrossel.pause() : carrossel.cycle();
        botao.textContent = pausado ? "Retomar destaques" : "Pausar destaques";
        botao.setAttribute("aria-pressed", String(pausado));
    };
    botao.addEventListener("click", () => { pausado = !pausado; atualizar(); });
    if (pausado) atualizar();
}

// ---- Acessibilidade dos erros do formulário ---------------------------------
/** Marca campos inválidos com aria-invalid e liga a mensagem de erro ao campo (leitor de tela lê o motivo). */
function atualizarErros(form) {
    form.querySelectorAll("input, select, textarea").forEach(campo => {
        const msg = campo.parentElement.querySelector(".invalid-feedback");
        if (!msg) return;
        if (!msg.id) msg.id = "erro-" + campo.id;
        if (campo.dataset.base === undefined) campo.dataset.base = campo.getAttribute("aria-describedby") || "";
        const invalido = !campo.checkValidity();
        const ids = invalido ? `${campo.dataset.base} ${msg.id}`.trim() : campo.dataset.base;
        campo.setAttribute("aria-invalid", String(invalido));
        if (ids) campo.setAttribute("aria-describedby", ids); else campo.removeAttribute("aria-describedby");
    });
}

/** Remove as marcações de erro (usado ao limpar o formulário). */
function limparErros(form) {
    form.querySelectorAll("[aria-invalid]").forEach(campo => {
        campo.removeAttribute("aria-invalid");
        if (campo.dataset.base) campo.setAttribute("aria-describedby", campo.dataset.base);
        else campo.removeAttribute("aria-describedby");
    });
}

// ---- Inicialização ----------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    atualizarAno();
    mostrarSaudacao();
    atualizarStatusLoja();
    setInterval(atualizarStatusLoja, 60000);
    configurarImagens();
    configurarCarrossel();
    configurarFormulario();
});
