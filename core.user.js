// ==UserScript==
// @name         Feegow TV - Fala de Chamada Core Injector
// @namespace    https://github.com/Nicker2
// @version      1.1.0
// @description  Baixa do GitHub e executa o script da fala de chamada do painel de TV do Feegow, com cache de 60 minutos e cópia de reserva.
// @author       Nicolas Bonza Cavalari Borges
// @downloadURL  https://raw.githubusercontent.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/main/core.user.js
// @updateURL    https://raw.githubusercontent.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/main/core.meta.js
// @match        https://core.feegow.com/tvcall/panelV3/*
// @icon         https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://app.feegow.com/&size=16
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function() {
    'use strict';

    // DEFINA O TEMPO AQUI (em minutos)
    const TEMPO_CACHE_MINUTOS = 60;
    const URL_SCRIPT = 'https://raw.githubusercontent.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/main/Feegow%20Triagem%20-%20Interceptar%20e%20Modificar%20Fala.user.js';

    const agora = Date.now();
    const ultimoFetch = GM_getValue('last_fetch_time', 0);
    const scriptEmCache = GM_getValue('cached_script', '');

    // Core atualizado pelo Tampermonkey: baixa o script na hora, sem esperar o cache vencer.
    const versaoCore = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '';
    const coreAtualizado = !!versaoCore && GM_getValue('core_versao', '') !== versaoCore;

    let versaoRodando = '';
    const versaoDe = codigo => (String(codigo).match(/@version\s+([\d.]+)/) || [])[1] || '';
    const maisNova = (a, b) => {
        const x = a.split('.').map(Number), y = b.split('.').map(Number);
        for (let i = 0; i < Math.max(x.length, y.length); i++) {
            if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
        }
        return false;
    };

    // Executa no contexto da página, igual ao script instalado avulso (@grant none):
    // enxerga o speechSynthesis do painel e não recebe as permissões do Core.
    function executar(codigo, origem) {
        try {
            unsafeWindow.eval(codigo);
            versaoRodando = versaoDe(codigo);
            console.log('[Core TV] Script executado a partir de ' + origem + '.');
            return true;
        } catch (e) {
            console.error('[Core TV] Erro ao executar o script (' + origem + '):', e);
            unsafeWindow.__feegowTvFalaAtivo = false; // libera a trava para a cópia de reserva poder rodar
            return false;
        }
    }

    // Sem rede, GitHub fora ou resposta inválida: usa a cópia guardada, mesmo vencida.
    // Sem cópia guardada (primeira vez), tenta de novo a cada 10 segundos, até 30 vezes.
    function falhou(motivo, tentativa) {
        if (scriptEmCache) {
            console.warn('[Core TV] ' + motivo + ' Usando a versão guardada.');
            executar(scriptEmCache, 'memória local (reserva)');
        } else if (tentativa < 30) {
            console.warn('[Core TV] ' + motivo + ' Nova tentativa em 10 segundos.');
            setTimeout(() => baixar(tentativa + 1), 10000);
        } else {
            console.error('[Core TV] ' + motivo + ' E não há versão guardada. Recarregue a página.');
        }
    }

    function baixar(tentativa) {
        GM_xmlhttpRequest({
            method: 'GET',
            url: URL_SCRIPT + '?nocache=' + Date.now(), // fura o cache do GitHub
            timeout: 30000,
            onload: function(response) {
                const novoCodigo = (response && response.responseText) || '';
                const status = response ? response.status : 0;
                // Só aceita HTTP 200 com cabeçalho de userscript (nunca uma página de erro)
                if (status !== 200 || novoCodigo.indexOf('// ==UserScript==') < 0) {
                    falhou('Resposta inesperada do GitHub (HTTP ' + status + ').', tentativa);
                    return;
                }
                if (executar(novoCodigo, 'GitHub (versão nova)')) {
                    // Só guarda a versão que rodou sem erro
                    GM_setValue('cached_script', novoCodigo);
                    GM_setValue('last_fetch_time', Date.now());
                    if (versaoCore) GM_setValue('core_versao', versaoCore);
                } else if (scriptEmCache && scriptEmCache !== novoCodigo) {
                    falhou('A versão nova falhou ao iniciar.', tentativa);
                }
            },
            onerror: () => falhou('Falha de rede ao baixar do GitHub.', tentativa),
            ontimeout: () => falhou('Tempo esgotado ao baixar do GitHub.', tentativa)
        });
    }

    // ----- Recarga automática -----
    // De hora em hora procura versão nova. Se houver, espera 1 minuto seguido sem fala nem bip,
    // confirma que o painel responde e recarrega. O código baixado fica pendente e roda na recarga.
    function painelOcupado() {
        const voz = unsafeWindow.speechSynthesis;
        const audio = unsafeWindow.document.getElementById('audio');
        return !!(voz && (voz.speaking || voz.pending)) || !!(audio && !audio.paused && !audio.ended);
    }

    let esperandoRecarga = false;
    function recarregarQuandoLivre(codigo) {
        esperandoRecarga = true;
        let segundosLivre = 0;
        const timer = setInterval(() => {
            segundosLivre = painelOcupado() ? 0 : segundosLivre + 1;
            if (segundosLivre < 60) return;
            clearInterval(timer);
            // Sem rede, recarregar deixaria a TV numa página de erro: desiste e tenta na próxima hora
            fetch(location.href, { cache: 'no-store' }).then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                if (painelOcupado()) { recarregarQuandoLivre(codigo); return; }
                GM_setValue('codigo_pendente', codigo);
                location.reload();
            }).catch(e => {
                esperandoRecarga = false;
                console.warn('[Core TV] Painel não respondeu, recarga adiada:', e);
            });
        }, 1000);
    }

    setInterval(() => {
        if (esperandoRecarga || !versaoRodando) return;
        GM_xmlhttpRequest({
            method: 'GET',
            url: URL_SCRIPT + '?nocache=' + Date.now(),
            timeout: 30000,
            onload: function(response) {
                const codigo = (response && response.responseText) || '';
                if (!response || response.status !== 200 || codigo.indexOf('// ==UserScript==') < 0) return;
                const nova = versaoDe(codigo);
                // Versão que já falhou ao iniciar não provoca nova recarga
                if (esperandoRecarga || !maisNova(nova, versaoRodando) || nova === GM_getValue('versao_com_falha', '')) return;
                console.log('[Core TV] Versão ' + nova + ' encontrada. Recarrega quando o painel estiver em silêncio.');
                recarregarQuandoLivre(codigo);
            }
        });
    }, TEMPO_CACHE_MINUTOS * 60 * 1000);

    const pendente = GM_getValue('codigo_pendente', '');
    if (pendente) GM_setValue('codigo_pendente', '');

    if (pendente) {
        if (executar(pendente, 'GitHub (recarga automática)')) {
            GM_setValue('cached_script', pendente);
            GM_setValue('last_fetch_time', agora);
            if (versaoCore) GM_setValue('core_versao', versaoCore);
        } else {
            GM_setValue('versao_com_falha', versaoDe(pendente));
            falhou('A versão nova falhou ao iniciar.', 1);
        }
    } else if (agora - ultimoFetch > TEMPO_CACHE_MINUTOS * 60 * 1000 || !scriptEmCache || coreAtualizado) {
        baixar(1);
    } else {
        executar(scriptEmCache, 'memória local');
    }
})();
