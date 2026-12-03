<p align="center">
  <img src="assets/banner.svg" alt="Feegow: fala de chamada da Triagem" width="100%">
</p>

<h1 align="center">📢 Feegow: fala de chamada da Triagem</h1>

<p align="center">
  <b>O paciente ouve e lê para onde ir: Sala de Pré-Consulta ou Central de Diagnósticos.</b><br>
  Userscript para o painel de TV do Feegow que corrige a fala e o texto da tela nas chamadas da "sala de exame 01", com botão de tela cheia e escolha de voz.
</p>

<p align="center">
  <img alt="Userscript Tampermonkey" src="https://img.shields.io/badge/userscript-Tampermonkey-00485B?logo=tampermonkey&logoColor=white">
  <img alt="Chrome | Edge" src="https://img.shields.io/badge/navegador-Chrome%20%7C%20Edge-4285F4?logo=googlechrome&logoColor=white">
  <img alt="Plataforma Feegow" src="https://img.shields.io/badge/plataforma-Feegow%20painel%20de%20TV-2ea44f">
  <img alt="Versão 2.4.1" src="https://img.shields.io/badge/vers%C3%A3o-2.4.1-blue">
  <a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/github/license/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem?label=licen%C3%A7a"></a>
  <img alt="Último commit" src="https://img.shields.io/github/last-commit/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem?label=%C3%BAltima%20atualiza%C3%A7%C3%A3o">
</p>

<p align="center">
  <a href="https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/raw/refs/heads/main/Feegow%20Triagem%20-%20Interceptar%20e%20Modificar%20Fala.user.js"><b>⬇️ Instalar o script</b></a>
  &nbsp;·&nbsp;
  <a href="#-instalação">📦 Instalar</a>
  &nbsp;·&nbsp;
  <a href="#-configuração-de-voz">⚙️ Voz</a>
  &nbsp;·&nbsp;
  <a href="#-solução-de-problemas">🩹 Problemas</a>
</p>

> [!NOTE]
> Este repositório é a evolução do [Feegow: Ajuste na Fala de Chamada](https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada), que só trocava "Dr." por "Enfermagem". O painel de TV **não** faz parte do [Feegow Enhanced Suite](https://github.com/Nicker2/Feegow-Enhanced-Suite): para o painel, este é o script em uso.

---

## 📑 Sumário

- [✨ O que faz](#-o-que-faz)
- [📢 Antes e depois](#-antes-e-depois)
- [🧭 Como funciona](#-como-funciona)
- [📋 Requisitos](#-requisitos)
- [📦 Instalação](#-instalação)
- [🔊 Configuração de voz](#-configuração-de-voz)
- [🩹 Solução de problemas](#-solução-de-problemas)
- [❓ Perguntas frequentes](#-perguntas-frequentes)
- [🧰 Para quem mantém](#-para-quem-mantém)
- [📄 Licença e autor](#-licença-e-autor)

---

## ✨ O que faz

No painel do HOC (Hospital de Olhos), as chamadas da pré-consulta e dos exames chegam do Feegow como "SALA 01 - EXAMES - TERREO - MATRIZ" (antes, "Sala de exame 01 - MATRIZ"). O script descobre qual é qual pela frase e avisa o paciente do jeito certo.

| | Recurso | Em poucas palavras |
| :---: | :--- | :--- |
| 🎤 | **Fala por setor** | Na sala de exames 01, chamada que começa com "Dr." ou "Dra." vai para a **Central de Diagnósticos**; sem "Dr.", vai para a **Sala de Pré-Consulta**. Quem fala é a "Enfermagem". |
| 🖥️ | **Texto da TV junto** | O destaque da chamada atual e a lista das últimas chamadas trocam a sala de exames 01 pelo setor certo, igual ao que foi falado. |
| 🏢 | **Número e andar** | Os demais locais da Matriz são falados e mostrados com número e andar: "no consultório 7, no primeiro andar". |
| ✍️ | **Frases mais naturais** | Corrige "na consultório" para "no consultório", tira o " - matriz", o espaço duplo depois de "dr." e o "paciente" de "está chamando paciente". |
| ⛶ | **Botão Tela Cheia** | No canto superior esquerdo. Some quando a TV entra em tela cheia e volta quando sai. |
| 🔊 | **Escolha de voz** | Botão **⚙️ Voz**: voz Google feminina pt-BR por padrão, velocidade, tom e volume, com botão de teste. |
| 🔄 | **Atualiza sozinho** | O Tampermonkey busca versões novas neste repositório. |
| 🔒 | **Tudo local** | Não envia nada para fora do navegador. A configuração de voz fica só naquele computador. |

<p align="center">
  <img src="assets/painel-voz.svg" alt="Ilustração dos botões Tela Cheia e Voz e do painel Configurações de Voz" width="560"><br>
  <sub>Ilustração dos botões e do painel de voz (desenho, sem dados reais).</sub>
</p>

---

## 📢 Antes e depois

*(Nomes fictícios, só para exemplo.)*

| Chamada | 🔴 O Feegow falaria | 🟢 Com o script |
| :--- | :--- | :--- |
| Pré-consulta | "Está chamando paciente Maria para atendimento na sala de exame 01 - matriz" | "Enfermagem está chamando Maria para Sala de Pré-Consulta." |
| Exames | "Dr. está chamando paciente João para atendimento na sala de exame 01 - matriz" | "Enfermagem está chamando João para Central de Diagnósticos." |
| Consultório | "Dr. está chamando paciente Pedro para atendimento na consultório 05 - terreo - matriz" | "Dr. está chamando Pedro para atendimento no consultório 5, no térreo." |

---

## 🧭 Como funciona

```mermaid
flowchart TD
    A([📺 Painel vai falar uma chamada]) --> B[Script intercepta a fala<br/>speechSynthesis.speak]
    B --> C{É chamada para<br/>sala de exame 01?}
    C -->|sim, começa com Dr.| D[Setor: Central de Diagnósticos]
    C -->|sim, sem Dr.| E[Setor: Sala de Pré-Consulta]
    C -->|não| F[Só corrige a gramática]
    D --> G[Guarda nome + setor<br/>das 5 últimas chamadas]
    E --> G
    G --> H[🖥️ Troca o texto na TV]
    G --> I[Monta: Enfermagem está<br/>chamando NOME para SETOR.]
    I --> J[Aplica a voz escolhida]
    F --> J
    H -.->|a lista da TV muda| K[[👀 Observador da lista<br/>reaplica o setor certo]]
    J --> L([🔊 Navegador fala])
```

O script não grava nada no Feegow: ele só muda o que o navegador do painel fala e mostra. Os detalhes técnicos (seletores da tela, escolha automática da voz, modo de depuração) estão em [docs/AVANCADO.md](docs/AVANCADO.md).

---

## 📋 Requisitos

| | Item | Observação |
| :---: | :--- | :--- |
| 🌐 | **Google Chrome** ou **Microsoft Edge** | A voz Google pt-BR existe no Chrome. Em outros navegadores o script usa a melhor voz pt disponível. |
| 🐒 | **Extensão Tampermonkey** | [Chrome](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) · [Edge](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) · [Firefox](https://addons.mozilla.org/pt-BR/firefox/addon/tampermonkey/) |
| 📺 | **Painel de TV do Feegow** | Páginas `https://core.feegow.com/tvcall/panelV3/...`, abertas no computador ligado à TV. |
| 🔈 | **Som ligado** | Na TV ou na caixa de som do computador do painel. |

---

## 📦 Instalação

1. Instale o **Tampermonkey** no navegador do computador do painel (links em [Requisitos](#-requisitos)).
2. Clique em **[⬇️ Instalar o script](https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/raw/refs/heads/main/Feegow%20Triagem%20-%20Interceptar%20e%20Modificar%20Fala.user.js)**. O Tampermonkey abre a tela de instalação: clique em **Instalar**.
3. Abra o painel de TV do Feegow e recarregue a página (F5).
4. Os botões **Tela Cheia** e **⚙️ Voz** aparecem no canto superior esquerdo. Clique em **Tela Cheia** e pronto.

> [!NOTE]
> No Chrome recente, a extensão pode exigir o **Modo do desenvolvedor** ligado em `chrome://extensions` (ou a opção "Permitir scripts do usuário" nos detalhes da extensão) para executar userscripts.

> [!WARNING]
> Se o script antigo ([Ajuste na Fala de Chamada](https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada)) estiver instalado, **desative-o**: os dois mexem na mesma fala.

### Pelo Core (atualiza mais rápido)

Em vez do script, instale o **[Core](https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/raw/refs/heads/main/core.user.js)**, no mesmo modelo do Feegow Enhanced Suite. Ao abrir ou recarregar o painel, ele baixa a versão mais nova do GitHub (no máximo uma vez a cada 60 minutos) e guarda uma cópia para quando a internet falhar. Com o Core instalado, **desative o script avulso**. Com o painel aberto, ele procura versão nova de hora em hora e recarrega a página sozinho depois de 1 minuto sem fala nem bip. A recarga tira o painel da tela cheia do botão: prefira **F11** no computador da TV.

Instalado pelo link acima, o script se atualiza sozinho. Se você colou o código à mão num script novo, a atualização automática não vale: reinstale pelo link.

---

## 🔊 Configuração de voz

Clique em **⚙️ Voz** (ao lado de **Tela Cheia**):

| Opção | O que faz |
| :--- | :--- |
| **Voz** | Padrão: **Automático (Google feminina pt-BR)**. Se essa voz não existir no computador, o script escolhe a melhor voz feminina pt-BR/pt disponível e, em último caso, a voz padrão do navegador. A fala nunca deixa de sair por falta de voz. |
| **Velocidade / Tom / Volume** | Controles deslizantes (velocidade de 0,5x a 2x, tom de 0 a 2, volume de 0 a 100%). |
| **▶ Testar** | Fala uma frase de exemplo com a voz escolhida, sem esperar uma chamada real. |
| **↺ Padrão** | Volta tudo para o automático. |

No topo do painel aparece a voz ativa: verde = Google, amarelo = voz local, cinza = voz padrão do navegador.

A escolha fica salva **só naquele navegador**, sem envio para servidor nenhum. Também dá para abrir o painel pelo console do navegador (F12) com `FEEGOW_TV_VOZ.abrir()`.

---

## 🩹 Solução de problemas

| Sintoma | O que fazer |
| :--- | :--- |
| 🔘 Os botões Tela Cheia e Voz não aparecem | Confira se o script está **ativo** no Tampermonkey, se o endereço é `core.feegow.com/tvcall/panelV3/...` e se o Modo do desenvolvedor está ligado (veja [Instalação](#-instalação)). Em tela cheia, o botão Tela Cheia some de propósito. |
| 🗣️ Fala "sala de exame 01 - matriz" do jeito antigo | O Feegow pode ter mudado a frase da chamada. Ligue o modo de depuração ([docs/AVANCADO.md](docs/AVANCADO.md#modo-de-depuração)) para ver o texto original recebido. |
| 🖥️ A voz está certa, mas a TV mostra "Sala de exame 01 - MATRIZ" | O texto da TV só é trocado para chamadas que passaram pelo script **depois** que a página abriu. Chamadas de antes de recarregar a página continuam com o texto original. |
| 🔇 Não sai som | Confira o volume do computador e da TV, e o **Volume** no painel ⚙️ Voz. O navegador pode bloquear som até alguém clicar na página: clique uma vez em **Tela Cheia**. |
| 🤖 A voz ficou masculina ou robótica | A voz Google pt-BR não está disponível nesse computador. Escolha outra em **⚙️ Voz** e use **▶ Testar**. |
| 🔁 Escolhi uma voz e ela voltou para outra | A voz escolhida não foi encontrada (por exemplo, outro navegador ou voz removida do Windows). O script usa a automática nesse caso. Escolha de novo. |

---

## ❓ Perguntas frequentes

<details>
<summary><b>O script altera alguma coisa no Feegow?</b></summary>

Não. Ele só muda o que o navegador do painel fala e mostra. Nada é gravado no sistema, e o que aparece nos outros computadores continua igual.
</details>

<details>
<summary><b>Como o script sabe se é pré-consulta ou exames?</b></summary>

Pela frase que o Feegow manda falar: chamada para a sala de exame 01 que começa com "Dr." é de exames (Central de Diagnósticos); sem "Dr.", é de pré-consulta.
</details>

<details>
<summary><b>As chamadas dos consultórios também mudam?</b></summary>

Só na gramática: "na consultório" vira "no consultório" e some o " - matriz". O setor e o médico continuam os do Feegow.
</details>

<details>
<summary><b>Serve para outra clínica?</b></summary>

Só com ajuste no código: os nomes de setor ("Sala de Pré-Consulta", "Central de Diagnósticos") e a frase reconhecida ("sala de exame 01 - matriz") são os do HOC.
</details>

---

## 🧰 Para quem mantém

| Documento | Conteúdo |
| :--- | :--- |
| 📘 [docs/AVANCADO.md](docs/AVANCADO.md) | Regras de fala em detalhe, seletores da tela, escolha automática da voz, modo de depuração com comandos de teste, endereços cobertos e como publicar uma versão. |
| 📜 [docs/HISTORICO.md](docs/HISTORICO.md) | Histórico de versões. |

> [!IMPORTANT]
> Ao publicar, aumente o `@version` **no `.user.js` e no `.meta.js`** (os dois precisam ser iguais). Sem isso, o Tampermonkey não percebe a versão nova.

---

## 📄 Licença e autor

Distribuído sob a **Licença MIT**. Veja [LICENSE](LICENSE).

Criado por **Nicolas Bonza Cavalari Borges**.
