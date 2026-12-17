# 📜 Histórico de alterações

> Voltar para o [README](../README.md). O histórico completo, commit a commit, está no [log do GitHub](https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada-Triagem/commits/main).

## Versão atual: 2.4.2

---

### 2.4.2 (17/12/2026): chamada que se repetia sozinha

- Com "Chamar Mais de Uma Vez" ligado e o painel em modo socket, o próprio painel do Feegow voltava a falar a última chamada a cada consulta de reserva (~30 s), até alguém chamar outro paciente.
- Agora, depois que a chamada é falada (2 vezes com "Bipar apenas duas vezes", senão 1), o script limpa o estado de "chamando" do painel. Rechamar de propósito continua funcionando.
- Nenhuma configuração do Feegow foi alterada.

### Core 1.1.0 (03/12/2026): recarga automática

- De hora em hora o Core procura versão nova (número de `@version` maior). Se houver, espera 1 minuto sem fala nem bip, confirma que o painel responde e recarrega.
- Versão que falha ao iniciar não provoca recargas repetidas; a cópia de reserva assume.
- Para voltar atrás, publique o código antigo com um número de versão **maior**.

### 2.4.1 e Core 1.0.0 (03/12/2026): Core injetor

- Novo `core.user.js`, no modelo do Feegow Enhanced Suite: baixa o script do GitHub, com cache de 60 minutos e cópia de reserva.
- O script não roda duas vezes se o Core e o avulso estiverem instalados juntos.

### 2.4.0 (03/12/2026): nomes novos dos locais da Matriz

- Consultórios, psiquiatria, HOC Derma, lente de contato e salas de exames 02 e 03 são falados e mostrados com número e andar, por exemplo "no consultório 7, no primeiro andar" e "Consultório 07 - 1º andar".
- Sala de exames 01: chamada que começa com "Dra." (o painel fala "Doutora") vai para a Central de Diagnósticos, igual a "Dr.".
- Outras unidades e centros cirúrgicos continuam como estavam.

### 2.3.1 (03/12/2026, não publicada separadamente): novo nome da sala de exames

- O local mudou de nome no Feegow: de "Sala de exame 01 - MATRIZ" para "SALA 01 - EXAMES - TERREO - MATRIZ". O script reconhece os dois, na fala e no texto da TV.
- Vale só para a sala 01 da Matriz.

### 2.3.0 (12/11/2026): configurações de voz

- Botão **⚙️ Voz** ao lado de **Tela Cheia**, com escolha de voz, velocidade, tom e volume, **▶ Testar** e **↺ Padrão**.
- Voz padrão: **Google feminina pt-BR**, com escolha automática da melhor voz pt quando ela não existe.
- Configuração salva só no navegador. Painel também pelo console: `FEEGOW_TV_VOZ.abrir()`.

### 2.2.6 (12/11/2026): rota nova do painel

- Novo `@match` genérico (`panelV3/*`) para cobrir a rota nova do painel de TV, identificada por um código único.

### 2.2.5 (08/10/2025 a 17/12/2025): versão estável

- O setor "Sala de Triagem" passou a se chamar **Sala de Pré-Consulta**, na fala e na tela.
- Criado o arquivo `.meta.js` e ligados `@updateURL`/`@downloadURL`: a partir daqui o Tampermonkey atualiza o script sozinho.
- README reescrito com seções de funcionalidades, comandos de teste e depuração.

> [!NOTE]
> Em 20/09/2025 saiu uma 2.2.7 que reconhecia as salas de exame 01, 02 e 03. Em 08/10/2025 o script voltou a reconhecer só a sala de exame 01 e a numeração voltou para 2.2.5. Por isso a 2.2.6 de 2026 vem depois de uma 2.2.7 antiga.

### 2.2.1 a 2.2.6 (30/06 a 02/07/2025): Central de Diagnósticos e tela cheia

- "Exames 01" passou a se chamar **Central de Diagnósticos**.
- Separação entre a triagem (na época, "Sala de Triagem") e a **Central de Diagnósticos**.
- Botão **Tela Cheia** no canto superior esquerdo.

### 2.0.0 a 2.2.0 (13 a 21/03/2025): logs e lista da TV

- Logs condicionais (`debugMode`), janela de logs na tela e comandos de teste (`/testedr`, `/testexames`, `/testetriagem`).
- Troca do setor também na lista das últimas chamadas (`#ultimasGeral`), guardando as 5 últimas.
- Várias correções nas falas e nas substituições de texto.

### 1.9.0 (12/03/2025): triagem e exames

- Primeira versão que diferencia chamadas de triagem e de exames.

### 1.7.x (01 a 04/02/2025)

- Nomes com acento, hífen e apóstrofo passam a ser reconhecidos.
- O texto mostrado na tela passa a ser alterado junto com a fala.

### 1.6 e 1.7 (10 a 16/11/2024): início

- Ponto de partida: o mesmo script do [Ajuste na Fala de Chamada](https://github.com/Nicker2/Feegow-Ajuste-na-Fala-de-Chamada) ("Dr." vira "Enfermagem" na sala de exame 01).
