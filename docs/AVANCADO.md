# 🛠️ Detalhes técnicos e manutenção

> Voltar para o [README](../README.md). Aqui fica o que interessa a quem mantém o script: as regras de fala, os pontos da tela que o script altera, a escolha automática da voz, o modo de depuração e como publicar uma versão.

## Sumário

- [Arquivos do repositório](#arquivos-do-repositório)
- [Endereços cobertos](#endereços-cobertos)
- [Regras de fala](#regras-de-fala)
- [Texto na tela](#texto-na-tela)
- [Escolha automática da voz](#escolha-automática-da-voz)
- [Modo de depuração](#modo-de-depuração)
- [Privacidade](#privacidade)
- [Publicar uma versão](#publicar-uma-versão)

---

## Arquivos do repositório

| Arquivo | Papel |
| :--- | :--- |
| `Feegow Triagem - Interceptar e Modificar Fala.user.js` | O userscript completo. |
| `Feegow Triagem - Interceptar e Modificar Fala.meta.js` | Só o cabeçalho, com o `@version`. O Tampermonkey lê este arquivo (`@updateURL`) para saber se há versão nova e baixa o `.user.js` (`@downloadURL`). |
| `assets/` | Banner e ilustração do README. |
| `docs/` | Esta documentação e o histórico. |

---

## Endereços cobertos

O cabeçalho tem três `@match` em `https://core.feegow.com/tvcall/panelV3/`: dois para painéis específicos da clínica e um genérico (`panelV3/*`), acrescentado na 2.2.6 para cobrir a rota nova do painel, identificada por um código único. Na prática, o genérico cobre todos os painéis `panelV3`.

---

## Regras de fala

O script substitui `window.speechSynthesis.speak` por uma versão própria, que ajusta `utterance.text` e chama a função original no fim. As regras, na ordem em que são aplicadas:

| # | Condição | Resultado |
| :---: | :--- | :--- |
| 1 | O texto casa com `(dr.␣␣)?está chamando paciente NOME para atendimento na sala 01 - exames - terreo - matriz` (ou o nome antigo, `sala de exame 01 - matriz`; sem diferenciar maiúsculas; o nome aceita letras acentuadas, espaço, apóstrofo e hífen) | Setor = **Central de Diagnósticos** se o texto começa com `dr.`, `dra.` ou `doutora` seguido de **dois espaços**; senão, **Sala de Pré-Consulta**. O texto vira `Enfermagem está chamando NOME para SETOR.`, o par nome/setor entra na lista das últimas chamadas e o texto da tela é atualizado. |
| 1b | Não casou com a regra 1 e o local é conhecido por `localAmigavel()` | O local vira texto com número e andar, por exemplo `no consultório 7, no primeiro andar`. |
| 2 | Contém `atendimento na consultório` | Vira `atendimento no consultório`. |
| 3 | Contém `dr.␣␣` (dois espaços) | Vira `dr.␣` (um espaço). |
| 4 | Contém ` - matriz` | Vira `.`. |
| 5 | Contém `está chamando paciente` | Vira `está chamando`. |
| 6 | Sempre | Aplica a voz, a velocidade, o tom e o volume configurados e fala. |

> [!NOTE]
> Os **dois espaços** depois de `dr.` são como o Feegow manda a frase hoje. Se o Feegow passar a mandar um espaço só, a regra 1 continua reconhecendo a chamada, mas toda chamada da sala de exame 01 passa a ir para a Sala de Pré-Consulta.

A lista das últimas chamadas guarda no máximo **5** pacientes (nome em maiúsculas + setor), só na memória da aba. Ela some quando a página recarrega.

---

## Texto na tela

| Ponto da tela | Seletor | O que muda |
| :--- | :--- | :--- |
| Destaque da chamada atual | `p.fonteMedia.colorBlue` | Se é a sala de exames 01 da Matriz, recebe o setor da chamada mais recente. |
| Lista das últimas chamadas | `#ultimasGeral td` (1º e último `<p>` de cada célula) | Se o setor da célula é a sala de exames 01 da Matriz e o nome está na lista das últimas chamadas, recebe o setor guardado. |
| Demais locais da Matriz | os dois acima | `normalizarLocaisNaTela()` troca o parágrafo se o texto inteiro for um local conhecido, mesmo em chamadas de antes da recarga. |

Um `MutationObserver` em `#ultimasGeral` reaplica a troca sempre que o Feegow redesenha a lista. Durante a troca, o observador se desliga e religa, para não reagir à própria mudança.

---

## Escolha automática da voz

Sem voz escolhida no painel, o script pontua as vozes do navegador e usa a de maior pontuação:

| Critério | Pontos |
| :--- | :---: |
| Idioma `pt-BR` | +1000 |
| Outro idioma `pt` | +500 |
| Nome contém "Google" | +300 |
| Nome com cara de voz feminina | +120 |
| Nome com cara de voz masculina | −250 |

Se não houver nenhuma voz `pt`, entram todas as vozes na disputa. Com voz escolhida, o script procura pelo identificador e pelo nome salvos; se não encontrar, volta para a automática. Qualquer erro na configuração é ignorado: a fala sai mesmo assim.

A configuração fica no `localStorage` do navegador, na chave `feegow_tvcall_voz_cfg_v1`, com `vozURI`, `vozNome`, `rate`, `pitch` e `volume`.

API no console do navegador:

```javascript
FEEGOW_TV_VOZ.abrir()        // abre/fecha o painel de voz
FEEGOW_TV_VOZ.obterConfig()  // configuração salva
FEEGOW_TV_VOZ.vozAtual()     // voz que será usada agora
```

---

## Modo de depuração

No começo do código:

```javascript
const debugMode = 0; // 1 para habilitar os logs, 0 para desabilitar
```

Com `debugMode = 1`, o script:

- escreve cada etapa no console do navegador;
- mostra uma **janela de logs** preta e translúcida no lado direito da tela, com horário, propriedades da fala (velocidade, tom, volume), texto original e texto final, se encontrou os elementos da tela e as mudanças de tela cheia;
- mostra uma **caixa de comando** no canto inferior direito para simular chamadas sem esperar pacientes reais.

| Comando | Simula | Exemplo |
| :--- | :--- | :--- |
| `/testedr NOME` | Chamada de consultório (testa as correções de gramática). | `/testedr João Silva` |
| `/testexames NOME` | Chamada para a **Central de Diagnósticos**, com troca do texto da tela. | `/testexames Maria Souza` |
| `/testetriagem NOME` | Chamada para a **Sala de Pré-Consulta**, com troca do texto da tela. | `/testetriagem Pedro Santos` |

> [!WARNING]
> Volte para `debugMode = 0` antes de publicar: a janela de logs e a caixa de comando aparecem na TV dos pacientes.

---

## Privacidade

- Nada sai do navegador: o script não faz requisições de rede.
- Os nomes das últimas chamadas ficam só na memória da aba, no máximo 5, e somem ao recarregar.
- A configuração de voz não tem dado de paciente.

---

## Publicar uma versão

1. Altere o `.user.js` e confira a sintaxe: `node --check "Feegow Triagem - Interceptar e Modificar Fala.user.js"`.
2. Teste no painel com `debugMode = 1` e os comandos de teste; depois volte para `0`.
3. Aumente o `@version` **no `.user.js` e no `.meta.js`** (os dois iguais).
4. Registre a mudança em [HISTORICO.md](HISTORICO.md) e atualize o selo de versão do README.
5. `git commit` e `git push` na `main`. Os painéis recebem a versão nova na próxima verificação de atualização do Tampermonkey (ou em **Verificar atualizações** no painel da extensão).
