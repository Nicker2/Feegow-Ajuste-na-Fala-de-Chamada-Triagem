// ==UserScript==
// @name         Interceptar e Modificar Fala e Texto na Tela (Atualizado com Nomes e Diferenciação de Setores) - Otimizado
// @namespace    https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem
// @version      2.4.2
// @description  Modifica a fala e o texto na tela, diferenciando chamadas de pré-consulta (Sala de Pré-Consulta) e exames (Central de Diagnósticos), com botão de tela cheia no canto superior esquerdo.
// @match        https://core.feegow.com/tvcall/panelV3/vvAM/*
// @match        https://core.feegow.com/tvcall/panelV3/pzMY/7
// @match        https://core.feegow.com/tvcall/panelV3/*
// @downloadURL  https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/raw/refs/heads/main/Feegow%20Triagem%20-%20Interceptar%20e%20Modificar%20Fala.user.js
// @updateURL    https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/raw/refs/heads/main/Feegow%20Triagem%20-%20Interceptar%20e%20Modificar%20Fala.meta.js
// @icon         https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://app.feegow.com/&size=16
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Evita rodar duas vezes se o Core e o script avulso estiverem instalados juntos
    if (window.__feegowTvFalaAtivo) return;
    window.__feegowTvFalaAtivo = true;

    const debugMode = 0; // 1 para habilitar os logs, 0 para desabilitar
    let ultimosPacientes = []; // Declare e inicialize ultimosPacientes

    // Nomes da sala de exames 01 da Matriz no cadastro de Locais do Feegow:
    //   antigo: "Sala de exame 01 - MATRIZ"
    //   novo:   "SALA 01 - EXAMES - TERREO - MATRIZ"
    const SALA_EXAME_01 = String.raw`(?:sala\s+de\s+exames?\s+01|sala\s+01\s*-\s*exames?(?:\s*-\s*t[eé]rreo)?)\s*-\s*matriz`;
    const regexSalaExame01 = new RegExp(SALA_EXAME_01, 'i');

    // Traduz os demais locais da Matriz para um texto mais natural: { fala, tela }.
    // Devolve null para a sala de exames 01 (tratada à parte), outras unidades e nomes desconhecidos.
    function localAmigavel(bruto) {
        const t = String(bruto || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
            .replace(/\s*-\s*/g, ' - ').replace(/\s+/g, ' ').trim();
        const dois = n => String(Number(n)).padStart(2, '0');
        const ORDINAIS = { 1: 'primeiro', 2: 'segundo', 3: 'terceiro', 4: 'quarto', 5: 'quinto' };
        const andar = texto => {
            const n = parseInt(texto, 10); // NaN = térreo
            return n ? { fala: `no ${ORDINAIS[n] || n + 'º'} andar`, tela: `${n}º andar` } : { fala: 'no térreo', tela: 'Térreo' };
        };
        const ANDAR = '(TERREO|\\d+O? ANDAR)';
        let m;

        if ((m = t.match(new RegExp(`^CONSULTORIO (\\d+) - ${ANDAR} - MATRIZ$`)))) {
            const a = andar(m[2]);
            return { fala: `no consultório ${Number(m[1])}, ${a.fala}`, tela: `Consultório ${dois(m[1])} - ${a.tela}` };
        }
        if ((m = t.match(new RegExp(`^CONSULTORIO - PSIQUIATR(?:A|IA) - ${ANDAR}(?: - MATRIZ)?$`)))) {
            const a = andar(m[1]);
            return { fala: `no consultório de psiquiatria, ${a.fala}`, tela: `Psiquiatria - ${a.tela}` };
        }
        if ((m = t.match(new RegExp(`^HOC DERMA - MATRIZ ${ANDAR} - (?:CONSULTORIO (\\d+)(?: - .*)?|SALA DE (PROCEDIMENTO|TECNOLOGIA|SPA))$`)))) {
            const a = andar(m[1]);
            if (m[2]) return { fala: `na HOC Derma, consultório ${Number(m[2])}, ${a.fala}`, tela: `HOC Derma - Consultório ${dois(m[2])} - ${a.tela}` };
            const sala = { PROCEDIMENTO: 'Procedimento', TECNOLOGIA: 'Tecnologia', SPA: 'SPA' }[m[3]];
            return { fala: `na HOC Derma, sala de ${sala.toLowerCase()}, ${a.fala}`, tela: `HOC Derma - ${sala} - ${a.tela}` };
        }
        if ((m = t.match(new RegExp(`^SALA DE LENTE DE CONTATO - ${ANDAR} - MATRIZ$`)))) {
            const a = andar(m[1]);
            return { fala: `na sala de lente de contato, ${a.fala}`, tela: `Lente de Contato - ${a.tela}` };
        }
        if ((m = t.match(new RegExp(`^SALA (\\d+) - EXAMES? - ${ANDAR} - MATRIZ$`))) && Number(m[1]) !== 1) {
            const a = andar(m[2]);
            return { fala: `na sala de exames ${Number(m[1])}, ${a.fala}`, tela: `Sala de Exames ${dois(m[1])} - ${a.tela}` };
        }
        return null;
    }

    // Só troca parágrafos cujo texto inteiro é um local conhecido (nunca nomes de pacientes)
    function normalizarLocaisNaTela() {
        document.querySelectorAll('p.fonteMedia.colorBlue, #ultimasGeral td p').forEach(p => {
            if (p.children.length) return;
            const local = localAmigavel(p.textContent);
            if (local && p.textContent !== local.tela) p.textContent = local.tela;
        });
    }

    const log = (message, speak = false) => {
        if (debugMode) {
            console.log(message);

            // Cria o elemento do log se ele ainda não existir
            if (!document.getElementById('log-container')) {
                const logContainer = document.createElement('div');
                logContainer.id = 'log-container';
                logContainer.style.position = 'fixed';
                logContainer.style.top = '0';
                logContainer.style.bottom = '50px';
                logContainer.style.right = '0';
                logContainer.style.width = '400px';
                logContainer.style.overflowY = 'auto';
                logContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
                logContainer.style.color = 'white';
                logContainer.style.padding = '10px';
                logContainer.style.fontFamily = 'sans-serif';
                logContainer.style.fontSize = '16px';
                logContainer.style.textAlign = 'left';
                document.body.appendChild(logContainer);

                // Injeta o CSS dinamicamente
                const style = document.createElement('style');
                style.textContent = `
                    .log-message {
                        opacity: 0;
                        transition: opacity 0.5s ease-in-out;
                        margin-bottom: 5px;
                    }

                    .log-message.fade-in {
                        opacity: 1;
                    }
                `;
                document.head.appendChild(style);
            }

            const logContainer = document.getElementById('log-container');

            const logMessage = document.createElement('div');
            logMessage.classList.add('log-message');

            // Adiciona a hora da mensagem
            const now = new Date();
            const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
            logMessage.textContent = `${time} - ${message}`;

            // Insere a nova mensagem no final do contêiner
            logContainer.appendChild(logMessage);

            setTimeout(() => {
                logMessage.classList.add('fade-in');
            }, 10);

            // Rola para a parte inferior
            logContainer.scrollTop = logContainer.scrollHeight;

            if (speak) {
                const utterance = new SpeechSynthesisUtterance(message);
                speechSynthesis.speak(utterance);
            }

            if (!document.getElementById('input-command')) {
                // Cria a caixa de texto e o botão
                const input = document.createElement('input');
                input.id = 'input-command';
                input.type = 'text';
                input.placeholder = 'Digite um comando: /testedr NOME';
                input.style.position = 'fixed';
                input.style.bottom = '10px';
                input.style.right = '100px';
                input.style.width = '300px';
                input.style.height = '35px';
                document.body.appendChild(input);

                const button = document.createElement('button');
                button.textContent = 'Executar';
                button.style.position = 'fixed';
                button.style.bottom = '10px';
                button.style.right = '10px';
                button.style.height = '35px';
                button.style.width = '85px';
                document.body.appendChild(button);

                const executeCommand = () => {
                    const text = input.value;
                    const parts = text.split(' ');
                    let command = parts[0];
                    command = command.toLowerCase();
                    const name = parts.slice(1).join(' ');

                    switch (command) {
                        case '/testedr':
                            atualizarListaPacientes(name, "Consultório 05 - MATRIZ");
                            log(`dr.  está chamando paciente ${name} para atendimento na consultório 05 - matriz`, true);
                            break;
                        case '/testexames': {
                            atualizarListaPacientes(name, "Central de Diagnósticos");
                            const elementoFonteMedia = document.querySelector('p.fonteMedia.colorBlue');
                            if (elementoFonteMedia) {
                                log(`[Info] Elemento p.fonteMedia.colorBlue encontrado com texto: "${elementoFonteMedia.textContent.trim()}". Alterando para "Central de Diagnósticos".`);
                                setTimeout(() => {
                                    const elementoFonteMediaAtualizado = document.querySelector('p.fonteMedia.colorBlue');
                                    if (elementoFonteMediaAtualizado) {
                                        const elementosH1 = document.querySelectorAll('h1.fonteMedia.colorDarkBlue, h1.fonteGrande.colorDarkBlue');
                                        if (elementosH1.length > 0) {
                                            const elementoH1 = elementosH1[0];
                                            const nomeAtual = elementoH1.textContent.trim();
                                            if (nomeAtual === name) {
                                                log(`[Info] Elemento h1 encontrado já contém o nome "${name}". Nenhuma alteração necessária.`);
                                            } else {
                                                log(`[Info] Elemento h1 encontrado contém: "${nomeAtual}". Alterando para "${name}".`);
                                                elementoH1.textContent = name;
                                                log(`[Modificação] Elemento h1 alterado com sucesso.`);
                                                if (elementoH1.classList.contains('fonteGrande')) {
                                                    elementoH1.classList.remove('fonteGrande');
                                                    elementoH1.classList.add('fonteMedia');
                                                    log(`[Modificação] Classe do elemento h1 alterada de fonteGrande para fonteMedia.`);
                                                }
                                            }
                                        } else {
                                            log(`[Erro] Nenhum elemento h1 encontrado com as classes especificadas.`);
                                        }
                                        log(`[Modificação] Alterando elemento p.fonteMedia.colorBlue para: Central de Diagnósticos`);
                                        elementoFonteMediaAtualizado.textContent = "Central de Diagnósticos";
                                        log(`[Modificação] Elemento p.fonteMedia.colorBlue alterado com sucesso.`);
                                    } else {
                                        log(`[Erro] Elemento p.fonteMedia.colorBlue não encontrado após atraso.`);
                                    }
                                }, 100);
                            } else {
                                log(`[Erro] Elemento p.fonteMedia.colorBlue não encontrado.`);
                            }
                            const primeiroTdExames = document.querySelector('#ultimasGeral td');
                            log(`[Info] Procurando primeiro <td> em #ultimasGeral: ${primeiroTdExames ? 'Encontrado' : 'Não encontrado'}`);

                            if (primeiroTdExames) {
                                const primeiroParagrafo = primeiroTdExames.querySelector('p:first-of-type');
                                const ultimoParagrafo = primeiroTdExames.querySelector('p:last-of-type');

                                log(`[Info] Primeiro parágrafo encontrado: ${primeiroParagrafo ? 'Sim' : 'Não'}`);
                                log(`[Info] Último parágrafo encontrado: ${ultimoParagrafo ? 'Sim' : 'Não'}`);

                                if (primeiroParagrafo) {
                                    log(`[Modificação] Alterando primeiro parágrafo para: ${name}`);
                                    primeiroParagrafo.textContent = name;
                                    log(`[Modificação] Primeiro parágrafo alterado com sucesso.`);
                                } else {
                                    log(`[Erro] Primeiro parágrafo não encontrado no primeiro <td> em #ultimasGeral.`);
                                }

                                if (ultimoParagrafo) {
                                    log(`[Modificação] Alterando último parágrafo para: Central de Diagnósticos`);
                                    ultimoParagrafo.textContent = "Central de Diagnósticos";
                                    log(`[Modificação] Último parágrafo alterado com sucesso.`);
                                } else {
                                    log(`[Erro] Último parágrafo não encontrado no primeiro <td> em #ultimasGeral.`);
                                }
                                window.speechSynthesis.speak(new SpeechSynthesisUtterance(`dr.  está chamando paciente ${name} para atendimento na Central de Diagnósticos`));
                            } else {
                                log(`[Erro] Primeiro <td> não encontrado em #ultimasGeral.`);
                                window.speechSynthesis.speak(new SpeechSynthesisUtterance(`dr.  está chamando paciente ${name} para atendimento na Central de Diagnósticos`));
                            }
                            break;
                        }
                        case '/testetriagem': {
                            atualizarListaPacientes(name, "Sala de Pré-Consulta");
                            const elementoFonteMedia = document.querySelector('p.fonteMedia.colorBlue');
                            if (elementoFonteMedia) {
                                log(`[Info] Elemento p.fonteMedia.colorBlue encontrado com texto: "${elementoFonteMedia.textContent.trim()}". Alterando para "Sala de Pré-Consulta".`);
                                setTimeout(() => {
                                    const elementoFonteMediaAtualizado = document.querySelector('p.fonteMedia.colorBlue');
                                    if (elementoFonteMediaAtualizado) {
                                        const elementosH1 = document.querySelectorAll('h1.fonteMedia.colorDarkBlue, h1.fonteGrande.colorDarkBlue');
                                        if (elementosH1.length > 0) {
                                            const elementoH1 = elementosH1[0];
                                            const nomeAtual = elementoH1.textContent.trim();
                                            if (nomeAtual === name) {
                                                log(`[Info] Elemento h1 encontrado já contém o nome "${name}". Nenhuma alteração necessária.`);
                                            } else {
                                                log(`[Info] Elemento h1 encontrado contém: "${nomeAtual}". Alterando para "${name}".`);
                                                elementoH1.textContent = name;
                                                log(`[Modificação] Elemento h1 alterado com sucesso.`);
                                                if (elementoH1.classList.contains('fonteGrande')) {
                                                    elementoH1.classList.remove('fonteGrande');
                                                    elementoH1.classList.add('fonteMedia');
                                                    log(`[Modificação] Classe do elemento h1 alterada de fonteGrande para fonteMedia.`);
                                                }
                                            }
                                        } else {
                                            log(`[Erro] Nenhum elemento h1 encontrado com as classes especificadas.`);
                                        }
                                        log(`[Modificação] Alterando elemento p.fonteMedia.colorBlue para: Sala de Pré-Consulta`);
                                        elementoFonteMediaAtualizado.textContent = "Sala de Pré-Consulta";
                                        log(`[Modificação] Elemento p.fonteMedia.colorBlue alterado com sucesso.`);
                                    } else {
                                        log(`[Erro] Elemento p.fonteMedia.colorBlue não encontrado após atraso.`);
                                    }
                                }, 100);
                            } else {
                                log(`[Erro] Elemento p.fonteMedia.colorBlue não encontrado.`);
                            }
                            const primeiroTdTriagem = document.querySelector('#ultimasGeral td');
                            log(`[Info] Procurando primeiro <td> em #ultimasGeral: ${primeiroTdTriagem ? 'Encontrado' : 'Não encontrado'}`);

                            if (primeiroTdTriagem) {
                                const primeiroParagrafo = primeiroTdTriagem.querySelector('p:first-of-type');
                                const ultimoParagrafo = primeiroTdTriagem.querySelector('p:last-of-type');

                                log(`[Info] Primeiro parágrafo encontrado: ${primeiroParagrafo ? 'Sim' : 'Não'}`);
                                log(`[Info] Último parágrafo encontrado: ${ultimoParagrafo ? 'Sim' : 'Não'}`);

                                if (primeiroParagrafo) {
                                    log(`[Modificação] Alterando primeiro parágrafo para: ${name}`);
                                    primeiroParagrafo.textContent = name;
                                    log(`[Modificação] Primeiro parágrafo alterado com sucesso.`);
                                } else {
                                    log(`[Erro] Primeiro parágrafo não encontrado no primeiro <td> em #ultimasGeral.`);
                                }

                                if (ultimoParagrafo) {
                                    log(`[Modificação] Alterando último parágrafo para: Sala de Pré-Consulta`);
                                    ultimoParagrafo.textContent = "Sala de Pré-Consulta";
                                    log(`[Modificação] Último parágrafo alterado com sucesso.`);
                                } else {
                                    log(`[Erro] Último parágrafo não encontrado no primeiro <td> em #ultimasGeral.`);
                                }
                                window.speechSynthesis.speak(new SpeechSynthesisUtterance(`está chamando paciente ${name} para atendimento na Sala de Pré-Consulta`));
                            } else {
                                log(`[Erro] Primeiro <td> não encontrado em #ultimasGeral.`);
                                window.speechSynthesis.speak(new SpeechSynthesisUtterance(`está chamando paciente ${name} para atendimento na Sala de Pré-Consulta`));
                            }
                            break;
                        }
                        default:
                            log('Comando inválido.', true);
                    }
                    log(`Lista de pacientes: ${JSON.stringify(ultimosPacientes)}`);
                    input.value = '';
                };

                button.addEventListener('click', executeCommand);

                input.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') {
                        executeCommand();
                        input.value = '';
                    }
                });

                // Array de comandos
                const commands = [
                    'Digite um comando: /testedr NOME',
                    'Digite um comando: /testexames NOME',
                    'Digite um comando: /testetriagem NOME'
                ];

                let commandIndex = 0;

                // Alterna os comandos a cada 2 segundos
                setInterval(() => {
                    input.placeholder = commands[commandIndex];
                    commandIndex = (commandIndex + 1) % commands.length;
                }, 2000);
            }
        }
    };

    // Função para ativar o modo de tela cheia
    function ativarTelaCheia() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => {
                log("[Tela Cheia] Modo de tela cheia ativado com sucesso.");
                atualizarBotaoTelaCheia();
            }).catch(err => {
                log(`[Erro] Falha ao ativar tela cheia: ${err}`);
            });
        } else {
            log("[Tela Cheia] Já está em modo de tela cheia.");
        }
    }

    // Função para atualizar a visibilidade do botão de tela cheia
    function atualizarBotaoTelaCheia() {
        const botaoTelaCheia = document.getElementById('fullscreen-button');
        if (document.fullscreenElement && botaoTelaCheia) {
            botaoTelaCheia.remove();
            log("[Tela Cheia] Botão de tela cheia removido, pois a página está em tela cheia.");
        } else if (!document.fullscreenElement && !botaoTelaCheia) {
            criarBotaoTelaCheia();
        }
    }

    // Função para criar o botão de tela cheia no canto superior esquerdo
    function criarBotaoTelaCheia() {
        if (!document.body) {
            log("[Erro] document.body não está disponível para criar o botão de tela cheia.");
            return;
        }
        const botao = document.createElement('button');
        botao.id = 'fullscreen-button';
        botao.textContent = 'Tela Cheia';
        botao.style.position = 'fixed';
        botao.style.top = '10px';
        botao.style.left = '10px';
        botao.style.padding = '10px';
        botao.style.backgroundColor = '#007bff';
        botao.style.color = 'white';
        botao.style.border = 'none';
        botao.style.borderRadius = '5px';
        botao.style.cursor = 'pointer';
        botao.style.zIndex = '9999';
        botao.addEventListener('click', ativarTelaCheia);
        document.body.appendChild(botao);
        log("[Tela Cheia] Botão de tela cheia criado no canto superior esquerdo.");
    }

    // Monitorar mudanças no estado de tela cheia
    document.addEventListener('fullscreenchange', atualizarBotaoTelaCheia);

    // Criar o botão inicialmente, se não estiver em tela cheia
    if (document.body && !document.fullscreenElement) {
        criarBotaoTelaCheia();
    }

    log("[Tampermonkey] Iniciando script de interceptação e modificação de fala (versão otimizada com logs detalhados condicionais).");

    // =====================================================================
    // ⚙️ CONFIGURAÇÕES DE VOZ — 100% LOCAL (localStorage). Sem VPS, sem rede.
    // =====================================================================
    const LS_CFG_VOZ = 'feegow_tvcall_voz_cfg_v1';
    const CFG_VOZ_PADRAO = { vozURI: '', vozNome: '', rate: 1, pitch: 1, volume: 1 };

    function carregarCfgVoz() {
        try {
            const bruto = localStorage.getItem(LS_CFG_VOZ);
            if (!bruto) return Object.assign({}, CFG_VOZ_PADRAO);
            return Object.assign({}, CFG_VOZ_PADRAO, JSON.parse(bruto) || {});
        } catch (e) {
            return Object.assign({}, CFG_VOZ_PADRAO);
        }
    }

    let cfgVoz = carregarCfgVoz();

    function salvarCfgVoz() {
        try { localStorage.setItem(LS_CFG_VOZ, JSON.stringify(cfgVoz)); } catch (e) { }
    }

    const RX_VOZ_FEMININA = /(female|femin|mulher|luciana|maria|francisca|fernanda|helena|joana|vit[oó]ria|j[úu]lia|let[íi]cia|camila|patr[íi]cia|google)/i;
    const RX_VOZ_MASCULINA = /(male|mascul|homem|daniel|felipe|ricardo|ant[ôo]nio|jo[ãa]o|thiago|marcos|bruno|carlos)/i;

    function listarVozes() {
        try { return window.speechSynthesis.getVoices() || []; } catch (e) { return []; }
    }

    function listarVozesPt() {
        const todas = listarVozes();
        const pt = todas.filter(v => /^pt([-_]|$)/i.test(v.lang || ''));
        return pt.length ? pt : todas.slice();
    }

    function pontuarVoz(v) {
        const nome = String(v.name || '').toLowerCase();
        const lang = String(v.lang || '').toLowerCase().replace('_', '-');
        let p = 0;
        if (lang.indexOf('pt-br') === 0) p += 1000;
        else if (lang.indexOf('pt') === 0) p += 500;
        if (nome.indexOf('google') >= 0) p += 300;
        if (RX_VOZ_MASCULINA.test(nome)) p -= 250;
        if (RX_VOZ_FEMININA.test(nome)) p += 120;
        return p;
    }

    // Vozes femininas pt-BR, preferindo a do Google (melhor qualidade no Chrome).
    function vozAutomatica() {
        const candidatas = listarVozesPt().map(v => ({ voz: v, pontos: pontuarVoz(v) }));
        if (!candidatas.length) return null;
        candidatas.sort((a, b) => b.pontos - a.pontos);
        return candidatas[0].voz;
    }

    function vozSelecionada() {
        const todas = listarVozes();
        if (cfgVoz.vozURI || cfgVoz.vozNome) {
            const achada = todas.filter(v =>
                (cfgVoz.vozURI && v.voiceURI === cfgVoz.vozURI) ||
                (cfgVoz.vozNome && v.name === cfgVoz.vozNome)
            )[0];
            if (achada) return achada;
        }
        return vozAutomatica();
    }

    function aplicarVozNaUtterance(utterance) {
        try {
            const voz = vozSelecionada();
            if (voz) {
                utterance.voice = voz;
                utterance.lang = voz.lang || 'pt-BR';
            }
            if (typeof cfgVoz.rate === 'number' && isFinite(cfgVoz.rate)) utterance.rate = cfgVoz.rate;
            if (typeof cfgVoz.pitch === 'number' && isFinite(cfgVoz.pitch)) utterance.pitch = cfgVoz.pitch;
            if (typeof cfgVoz.volume === 'number' && isFinite(cfgVoz.volume)) utterance.volume = cfgVoz.volume;
        } catch (e) { /* configuração nunca pode quebrar a fala */ }
    }

    function criarBotaoConfigVoz() {
        if (!document.body || document.getElementById('cfg-voz-btn')) return;
        const referencia = document.getElementById('fullscreen-button');
        let esquerda = 10;
        try {
            if (referencia) esquerda = Math.round(referencia.getBoundingClientRect().right + 8);
        } catch (e) { esquerda = 120; }
        const botao = document.createElement('button');
        botao.id = 'cfg-voz-btn';
        botao.textContent = '⚙️ Voz';
        botao.style.position = 'fixed';
        botao.style.top = '10px';
        botao.style.left = esquerda + 'px';
        botao.style.padding = '10px';
        botao.style.backgroundColor = '#17a2b8';
        botao.style.color = 'white';
        botao.style.border = 'none';
        botao.style.borderRadius = '5px';
        botao.style.cursor = 'pointer';
        botao.style.zIndex = '9999';
        botao.style.fontFamily = 'Segoe UI, Arial, sans-serif';
        botao.addEventListener('click', alternarPainelConfigVoz);
        document.body.appendChild(botao);
    }

    function alternarPainelConfigVoz() {
        const existente = document.getElementById('cfg-voz-painel');
        if (existente) { existente.remove(); return; }
        criarPainelConfigVoz();
    }

    function atualizarStatusVoz() {
        const alvo = document.getElementById('cfg-voz-status');
        if (!alvo) return;
        const voz = vozSelecionada();
        if (voz) {
            const origem = (cfgVoz.vozURI || cfgVoz.vozNome) ? 'escolhida' : 'automática';
            alvo.textContent = 'Voz ativa (' + origem + '): ' + voz.name + ' — ' + voz.lang;
            alvo.style.color = /google/i.test(voz.name) ? '#4ade80' : '#fbbf24';
        } else {
            alvo.textContent = 'Voz ativa: padrão do navegador (nenhuma voz pt carregada ainda)';
            alvo.style.color = '#94a3b8';
        }
    }

    function preencherSelectVozes(select) {
        const atual = select.value;
        select.innerHTML = '';
        const optAuto = document.createElement('option');
        optAuto.value = '';
        optAuto.textContent = 'Automático (Google feminina pt-BR)';
        select.appendChild(optAuto);
        listarVozes().forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.voiceURI || v.name;
            opt.textContent = v.name + ' (' + v.lang + ')';
            select.appendChild(opt);
        });
        const valorAtual = atual || cfgVoz.vozURI || cfgVoz.vozNome || '';
        select.value = valorAtual;
        if (select.value !== valorAtual) select.value = '';
    }

    function criarPainelConfigVoz() {
        if (!document.body || document.getElementById('cfg-voz-painel')) return;

        const painel = document.createElement('div');
        painel.id = 'cfg-voz-painel';
        painel.style.position = 'fixed';
        painel.style.top = '56px';
        painel.style.left = '10px';
        painel.style.width = '340px';
        painel.style.backgroundColor = 'rgba(17, 24, 39, 0.97)';
        painel.style.color = '#f8fafc';
        painel.style.border = '1px solid #334155';
        painel.style.borderRadius = '10px';
        painel.style.padding = '14px';
        painel.style.zIndex = '99999';
        painel.style.fontFamily = 'Segoe UI, Arial, sans-serif';
        painel.style.fontSize = '13px';
        painel.style.boxShadow = '0 10px 30px rgba(0,0,0,0.55)';

        const titulo = document.createElement('div');
        titulo.textContent = '⚙️ Configurações de Voz';
        titulo.style.fontWeight = 'bold';
        titulo.style.fontSize = '15px';
        titulo.style.marginBottom = '8px';
        painel.appendChild(titulo);

        const status = document.createElement('div');
        status.id = 'cfg-voz-status';
        status.style.fontSize = '11px';
        status.style.marginBottom = '10px';
        status.style.lineHeight = '1.4';
        painel.appendChild(status);

        const rotuloVoz = document.createElement('div');
        rotuloVoz.textContent = 'Voz';
        rotuloVoz.style.marginBottom = '4px';
        rotuloVoz.style.color = '#cbd5e1';
        painel.appendChild(rotuloVoz);

        const select = document.createElement('select');
        select.id = 'cfg-voz-select';
        select.style.width = '100%';
        select.style.padding = '6px';
        select.style.marginBottom = '10px';
        select.style.backgroundColor = '#0f172a';
        select.style.color = '#f8fafc';
        select.style.border = '1px solid #334155';
        select.style.borderRadius = '6px';
        preencherSelectVozes(select);
        select.addEventListener('change', () => {
            const valor = select.value;
            if (!valor) {
                cfgVoz.vozURI = '';
                cfgVoz.vozNome = '';
            } else {
                const voz = listarVozes().filter(v => (v.voiceURI || v.name) === valor)[0];
                cfgVoz.vozURI = voz ? voz.voiceURI : '';
                cfgVoz.vozNome = voz ? voz.name : '';
            }
            salvarCfgVoz();
            atualizarStatusVoz();
        });
        painel.appendChild(select);

        const criarSlider = (rotulo, chave, min, max, passo) => {
            const linha = document.createElement('div');
            linha.style.marginBottom = '8px';

            const topo = document.createElement('div');
            topo.style.display = 'flex';
            topo.style.justifyContent = 'space-between';
            topo.style.marginBottom = '2px';

            const nome = document.createElement('span');
            nome.textContent = rotulo;
            nome.style.color = '#cbd5e1';

            const valor = document.createElement('span');
            valor.textContent = Number(cfgVoz[chave]).toFixed(2);

            topo.appendChild(nome);
            topo.appendChild(valor);
            linha.appendChild(topo);

            const range = document.createElement('input');
            range.type = 'range';
            range.min = String(min);
            range.max = String(max);
            range.step = String(passo);
            range.value = String(cfgVoz[chave]);
            range.style.width = '100%';
            range.addEventListener('input', () => {
                const novo = parseFloat(range.value);
                cfgVoz[chave] = novo;
                valor.textContent = novo.toFixed(2);
                salvarCfgVoz();
            });
            linha.appendChild(range);

            painel.appendChild(linha);
            return { range, valor };
        };

        criarSlider('Velocidade', 'rate', 0.5, 2, 0.05);
        criarSlider('Tom', 'pitch', 0, 2, 0.05);
        criarSlider('Volume', 'volume', 0, 1, 0.05);

        const botoes = document.createElement('div');
        botoes.style.display = 'flex';
        botoes.style.gap = '6px';
        botoes.style.marginTop = '10px';

        const botaoTestar = document.createElement('button');
        botaoTestar.textContent = '▶ Testar';
        botaoTestar.style.flex = '1';
        botaoTestar.style.padding = '8px';
        botaoTestar.style.backgroundColor = '#2563eb';
        botaoTestar.style.color = 'white';
        botaoTestar.style.border = 'none';
        botaoTestar.style.borderRadius = '6px';
        botaoTestar.style.cursor = 'pointer';
        botaoTestar.addEventListener('click', () => {
            try {
                window.speechSynthesis.cancel();
                const amostra = new SpeechSynthesisUtterance('Teste de voz. Maria Silva, dirija-se à Sala de Pré-Consulta.');
                window.speechSynthesis.speak(amostra);
            } catch (e) { }
        });
        botoes.appendChild(botaoTestar);

        const botaoRestaurar = document.createElement('button');
        botaoRestaurar.textContent = '↺ Padrão';
        botaoRestaurar.style.flex = '1';
        botaoRestaurar.style.padding = '8px';
        botaoRestaurar.style.backgroundColor = '#475569';
        botaoRestaurar.style.color = 'white';
        botaoRestaurar.style.border = 'none';
        botaoRestaurar.style.borderRadius = '6px';
        botaoRestaurar.style.cursor = 'pointer';
        botaoRestaurar.addEventListener('click', () => {
            cfgVoz = Object.assign({}, CFG_VOZ_PADRAO);
            salvarCfgVoz();
            try {
                painel.querySelectorAll('input[type="range"]').forEach((r, i) => {
                    const chaves = ['rate', 'pitch', 'volume'];
                    const chave = chaves[i];
                    if (!chave) return;
                    r.value = String(cfgVoz[chave]);
                    const valor = r.parentNode.querySelector('div span:last-child');
                    if (valor) valor.textContent = Number(cfgVoz[chave]).toFixed(2);
                });
            } catch (e) { }
            preencherSelectVozes(select);
            atualizarStatusVoz();
        });
        botoes.appendChild(botaoRestaurar);

        const botaoFechar = document.createElement('button');
        botaoFechar.textContent = '✕';
        botaoFechar.style.width = '42px';
        botaoFechar.style.padding = '8px';
        botaoFechar.style.backgroundColor = '#334155';
        botaoFechar.style.color = 'white';
        botaoFechar.style.border = 'none';
        botaoFechar.style.borderRadius = '6px';
        botaoFechar.style.cursor = 'pointer';
        botaoFechar.addEventListener('click', () => painel.remove());
        botoes.appendChild(botaoFechar);

        painel.appendChild(botoes);
        document.body.appendChild(painel);
        atualizarStatusVoz();
    }

    // Aquece a lista de vozes (o Chrome carrega de forma assíncrona)
    try { window.speechSynthesis.getVoices(); } catch (e) { }
    try {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
            const select = document.getElementById('cfg-voz-select');
            if (select) preencherSelectVozes(select);
            atualizarStatusVoz();
        });
    } catch (e) { }

    if (document.body) {
        criarBotaoConfigVoz();
    } else {
        document.addEventListener('DOMContentLoaded', criarBotaoConfigVoz);
    }

    window.FEEGOW_TV_VOZ = {
        abrir: alternarPainelConfigVoz,
        obterConfig: () => Object.assign({}, cfgVoz),
        vozAtual: () => {
            const v = vozSelecionada();
            return v ? { nome: v.name, lang: v.lang, uri: v.voiceURI } : null;
        }
    };

    const originalSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);

    function atualizarListaPacientes(nomePaciente, setor) {
        log(`[Atualização] Adicionando/atualizando paciente: ${nomePaciente} -> ${setor}`);
        if (nomePaciente) {
            const nomePacienteTrimmed = nomePaciente.trim().toUpperCase();
            ultimosPacientes = ultimosPacientes.filter(p => {
                if (p.nome) {
                    const pNomeTrimmed = p.nome.trim().toUpperCase();
                    log(`[Info] p.nome (dentro do array 'ultimosPacientes') encontrado: ${p.nome}. Comparando com a variável 'nomePaciente' (vindo da utterance via função atualizarListaPacientes): ${nomePaciente}.`);
                    return pNomeTrimmed !== nomePacienteTrimmed;
                } else {
                    log(`[Aviso] p.nome (dentro do array 'ultimosPacientes') é undefined. Ignorando este paciente na filtragem.`);
                    return true;
                }
            });
            ultimosPacientes.unshift({ nome: nomePacienteTrimmed, setor });
            if (ultimosPacientes.length > 5) ultimosPacientes.pop();
            log(`[Atualização] Lista de últimos pacientes atualizada: ${JSON.stringify(ultimosPacientes)}`);
        } else {
            log(`[Erro] nomePaciente (vinda da função atualizarListaPacientes) é undefined. Atualização da lista de pacientes ignorada.`);
        }
    }

    function alterarTextoNaTela() {
        if (ultimosPacientes.length > 0) {
            const ultimoPaciente = ultimosPacientes[0];
            const setor = ultimoPaciente.setor;

            const elementoFonteMedia = document.querySelector('p.fonteMedia.colorBlue');
            if (elementoFonteMedia && regexSalaExame01.test(elementoFonteMedia.textContent)) {
                const novoSetor = setor === "Central de Diagnósticos" ? "Central de Diagnósticos" : setor === "Sala de Pré-Consulta" ? "Sala de Pré-Consulta" : "Sala de Exames 01";
                log(`[Info] Elemento p.fonteMedia.colorBlue encontrado com texto: "${elementoFonteMedia.textContent.trim()}". Alterando para "${novoSetor}".`);
                elementoFonteMedia.textContent = novoSetor;
                log(`[Modificação] Texto na tela alterado para '${novoSetor}' (fonteMedia colorBlue).`);
            } else {
                log(`[Erro] Elemento p.fonteMedia.colorBlue não encontrado ou não contém "Sala de exame 01 - MATRIZ". Texto atual: "${elementoFonteMedia ? elementoFonteMedia.textContent.trim() : 'N/A'}".`);
            }
        } else {
            log(`[Erro] Lista de últimos pacientes vazia, não é possível alterar texto na tela.`);
        }
    }

    function modificarUltimasGeral() {
        log("[Observer] Verificando e alterando nomes em #ultimasGeral.");
        if (!ultimosPacientes || ultimosPacientes.length === 0) {
            log("[Observer] Lista de pacientes vazia.");
            return;
        }

        log(`[Observer] Lista de últimos pacientes: ${JSON.stringify(ultimosPacientes)}`);

        const tds = document.querySelectorAll('#ultimasGeral td');
        if (tds.length === 0) {
            log(`[Erro] Nenhum elemento <td> encontrado em #ultimasGeral.`);
            return;
        }

        tds.forEach((td, index) => {
            const nomeElement = td.querySelector('p:first-of-type');
            const setorElement = td.querySelector('p:last-of-type');

            if (nomeElement && setorElement && regexSalaExame01.test(setorElement.textContent)) {
                const nomePaciente = nomeElement.textContent.trim();
                log(`[Observer] TD ${index + 1}: Nome encontrado: ${nomePaciente}, Setor encontrado: ${setorElement.textContent.trim()}`);

                ultimosPacientes.forEach(paciente => {
                    if (paciente.nome === nomePaciente.toUpperCase()) {
                        const novoSetor = paciente.setor === "Central de Diagnósticos" ? "Central de Diagnósticos" : paciente.setor === "Sala de Pré-Consulta" ? "Sala de Pré-Consulta" : "Sala de Exames 01";
                        log(`[Observer] Correspondência encontrada para paciente: ${paciente.nome}, setor: ${paciente.setor}`);
                        setorElement.textContent = novoSetor;
                        log(`[Observer] Atualizando TD ${index + 1}: ${nomePaciente} -> ${novoSetor}`);
                    }
                });
            } else {
                log(`[Erro] TD ${index + 1}: Nome ou setor não encontrado ou não contém "Sala de exame 01 - MATRIZ" (nomeElement: ${nomeElement ? 'Sim' : 'Não'}, setorElement: ${setorElement ? 'Sim' : 'Não'}, texto: ${setorElement ? setorElement.textContent.trim() : 'N/A'}).`);
            }
        });
    }

    function observarMudancasUltimasGeral() {
        const alvo = document.querySelector('#ultimasGeral');
        if (!alvo) {
            log("[Observer] Elemento #ultimasGeral não encontrado.");
            return;
        }

        const observer = new MutationObserver(mutations => {
            log("[Observer] Mudança detectada em #ultimasGeral.");
            observer.disconnect();
            mutations.forEach(mutation => {
                if (mutation.type === 'childList') {
                    modificarUltimasGeral();
                    alterarTextoNaTela();
                }
            });
            normalizarLocaisNaTela();
            observer.observe(alvo, { childList: true, subtree: true });
        });

        observer.observe(alvo, { childList: true, subtree: true });
        log("[Observer] Monitorando mudanças em #ultimasGeral.");
        log("[Atualização] Lista de últimos pacientes:");
        ultimosPacientes.forEach((p, index) => {
            log(`${index + 1}. ${p.nome} -> ${p.setor}`);
        });
    }

    observarMudancasUltimasGeral();
    normalizarLocaisNaTela();

    // =====================================================================
    // 2.4.2: o painel do Feegow repetia a última chamada sozinho.
    // No modo socket, o painel guarda "chamandoEm" quando chega uma chamada e só limpa na
    // próxima. Com "Chamar Mais de Uma Vez" ligado, toda consulta de reserva (a cada 30 s)
    // falava de novo a mesma senha (fala, fala, pula...) até alguém chamar outro paciente.
    // Aqui, depois que a chamada é falada (2 vezes com "Bipar apenas duas vezes", senão 1),
    // o "chamandoEm" é limpo. Rechamar de propósito continua funcionando, porque o socket
    // marca o "chamandoEm" de novo. Nada muda na configuração do Feegow.
    // =====================================================================
    function corrigirRepeticaoPainel() {
        const painel = window.app;
        if (!painel || typeof painel.setAtendimentos !== 'function') return false;
        if (painel.__fixRepeticao) return true;
        const original = painel.setAtendimentos;
        painel.setAtendimentos = function(atendimento) {
            const resultado = original.apply(this, arguments);
            try {
                const call = atendimento && atendimento.chamar && atendimento.chamar[0];
                if (call && this.chamandoEm) {
                    const vezes = (this.bips && atendimento.senha != null) ? (this.bips[atendimento.senha] || 0) : 0;
                    const limite = this.biparDuasVezes == "1" ? 2 : 1;
                    if (this.biparDuasVezes != "1" || vezes >= limite) {
                        this.chamandoEm = "";
                        log(`[Repetição] Chamada já falada ${vezes || 1}x: "chamandoEm" limpo, o painel não repete mais sozinho.`);
                    }
                }
            } catch (e) { /* a correção nunca pode quebrar o painel */ }
            return resultado;
        };
        painel.__fixRepeticao = true;
        log('[Repetição] Correção da chamada repetida ativa.');
        return true;
    }

    if (!corrigirRepeticaoPainel()) {
        let tentativasPainel = 0;
        const esperaPainel = setInterval(() => {
            if (corrigirRepeticaoPainel() || ++tentativasPainel >= 120) clearInterval(esperaPainel);
        }, 500);
    }

    window.speechSynthesis.speak = function(utterance) {
        log("[Interceptação] Função 'speak' foi chamada.");
        log(`[Interceptação] Texto original recebido: ${utterance.text}`);

        log("[Interceptação] Propriedades da utterance:");
        log(` - Texto: ${utterance.text}`);
        log(` - Idioma: ${utterance.lang}`);
        log(` - Velocidade (rate): ${utterance.rate}`);
        log(` - Tom (pitch): ${utterance.pitch}`);
        log(` - Volume: ${utterance.volume}`);

        const textoOriginal = utterance.text.toLowerCase();
        log(`[Interceptação] Texto convertido para minúsculas: ${textoOriginal}`);

        // O painel troca "Dra." por "Doutora" antes de falar
        const comecaComDr = /^(?:dr\.|dra\.|doutora)\s{2}/i.test(utterance.text);
        if (comecaComDr) {
            log(`[Interceptação] A chamada começa com "dr." seguido de dois espaços.`);
        } else {
            log(`[Interceptação] A chamada NÃO começa com "dr." seguido de dois espaços.`);
        }

        const regexNomePaciente = new RegExp(String.raw`(?:dr\.\s{2})?está chamando paciente ([a-zA-ZÀ-ÿ\s'-]+) para atendimento na ${SALA_EXAME_01}`, 'i');
        const match = utterance.text.match(regexNomePaciente);

        if (match) {
            const nomePaciente = match[1].trim();
            const setor = comecaComDr ? "Central de Diagnósticos" : "Sala de Pré-Consulta";

            log(`[Interceptação] Nome extraído: ${nomePaciente}`);
            log(`[Interceptação] Setor determinado: ${setor}`);

            atualizarListaPacientes(nomePaciente, setor);

            utterance.text = `Enfermagem está chamando ${nomePaciente} para ${setor}.`;
            log(`[Modificação] Texto final para fala: ${utterance.text}`);

            alterarTextoNaTela();
            modificarUltimasGeral();
        } else {
            const partes = utterance.text.match(/^([\s\S]*para atendimento )n[ao] ([\s\S]+?)\s*\.?\s*$/i);
            const local = partes && localAmigavel(partes[2]);
            if (local) {
                utterance.text = `${partes[1]}${local.fala}.`;
                log(`[Modificação] Local traduzido na fala: ${utterance.text}`);
                normalizarLocaisNaTela();
            }
        }

        if (utterance.text.includes("atendimento na consultório")) {
            utterance.text = utterance.text.replace("atendimento na consultório", "atendimento no consultório");
            log(`[Modificação] Texto após substituição de 'na consultório' por 'no consultório': ${utterance.text}`);
        }

        if (utterance.text.includes("dr.  ")) {
            utterance.text = utterance.text.replace("dr.  ", "dr. ");
            log(`[Modificação] Texto após substituição de 'dr.  ': ${utterance.text}`);
        }

        if (utterance.text.includes(" - matriz")) {
            utterance.text = utterance.text.replace(" - matriz", ".");
            log(`[Modificação] Texto após substituição de ' - matriz': ${utterance.text}`);
        }

        if (utterance.text.includes("está chamando paciente")) {
            utterance.text = utterance.text.replace("está chamando paciente", "está chamando");
            log(`[Modificação] Texto após substituição de 'está chamando paciente' por 'está chamando': ${utterance.text}`);
        }

        try {
            log("[Tampermonkey] Preparando para chamar a função original 'speechSynthesis.speak'.");
            log(`[Tampermonkey] Texto final para fala: ${utterance.text}`);
            aplicarVozNaUtterance(utterance);
            log(`[Voz] Usando: ${utterance.voice ? utterance.voice.name : 'padrão'} | rate=${utterance.rate} pitch=${utterance.pitch} volume=${utterance.volume}`);
            originalSpeak(utterance);
            log("[Tampermonkey] Função 'speak' foi executada com sucesso.");
        } catch (error) {
            log(`[Erro] Falha ao executar a função original 'speak': ${error}`);
        }

        log("[Interceptação] Fim da execução da função 'speak'.");
    };

    log("[Tampermonkey] Interceptação e modificação da função 'speak' configurada com sucesso (versão otimizada com logs detalhados condicionais).");
})();
