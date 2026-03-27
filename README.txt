Roleta Quiz Pro — Colégio Teutônia

Arquivos:
- index.html
- styles.css
- data.js
- storage.js
- ui.js
- wheel.js
- admin.js
- game.js
- app.js

Principais ajustes:
- correção do fluxo de conta criada -> perfil selecionado automaticamente
- correção do bug que salvava partidas como Convidado quando o jogador era cadastrado
- separação real da lógica em arquivos
- painel admin isolado e escondido para usuários comuns
- roleta maior, com melhor animação e abertura automática da pergunta
- teclado: espaço, A/B/C/D e Enter
- combo, penalidade leve e timer visual melhorado
- estatísticas e painel de perguntas mais completos
- compatibilidade melhor para mobile/iOS, com áudio destravado após interação do usuário

Admin:
- usuário: admin
- no primeiro acesso, defina a senha nesse navegador
- depois disso, a senha fica salva em hash no localStorage

Observação:
- O jogo continua em modo local (DEMO), pronto para futura troca por API.
