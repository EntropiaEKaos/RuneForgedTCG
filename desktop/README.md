# FORGED Desktop · Windows Alpha 1.0.0

Cliente oficial para Windows 10/11 (64 bits). Abre o FORGED em janela própria, com tela cheia (F11), menus de navegação e sessão persistente. Conecta por HTTPS ao mesmo servidor do navegador; não cria banco próprio, não modifica regras nem permite partidas offline. Após a instalação, as atualizações de conteúdo do jogo chegam pelo servidor automaticamente. Novas versões do executável devem ser baixadas pelo site oficial.

## Jogadores

Baixe o instalador publicado em [Releases](https://github.com/EntropiaEKaos/RuneForgedTCG/releases/tag/desktop-v1.0.0) ou na [página inicial](https://www.forgedconvergence.online/). Execute o assistente de instalação e abra FORGED pelo menu Iniciar. A versão alpha ainda não possui assinatura Authenticode; o Windows pode exibir aviso de editor desconhecido. Confira o SHA-256 publicado junto ao executável antes de executar. Não desative proteções do sistema. Use apenas os canais oficiais para download.

O cliente usa o mesmo servidor e os mesmos mecanismos de identidade do site, mas o perfil local do Chromium é separado do navegador: sessões existentes não são importadas automaticamente. Use os recursos de acesso disponíveis na página de perfil, inclusive recuperação quando habilitada. Provedores externos dependem da configuração do servidor e de suas políticas de navegador incorporado. Não há credenciais embutidas.

## Desenvolvedores

```powershell
cd desktop
npm ci
npm test
npm start
npm run package:win
```

O instalador NSIS é por usuário, oferece escolha de pasta e atalhos e não apaga os dados locais ao desinstalar. Electron é isolado: sem Node ou pontes IPC na página, sandbox e context isolation ativos, TLS validado, permissões sensíveis negadas, navegação restrita à origem oficial e origens explícitas de autenticação. Outros links HTTPS só abrem no navegador do sistema após confirmação.

O workflow Windows gera e instala o executável silenciosamente em uma máquina de CI, abre o cliente instalado, verifica as rotas inicial, Commander e 1v1 e o isolamento do renderer, desinstala e publica os binários e hashes se os testes passarem.
