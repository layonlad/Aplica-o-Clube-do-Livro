# Login — candidata 1.9, PR 73

15/12/2026. Somente Staging local: http://localhost:5174/#/account. Produção permanece 1.8 / 13fd732. Não houve merge deste PR nem deploy.

A primeira tela reúne Google e e-mail. O formulário de e-mail abre sob demanda, já com foco, e mantém cadastro, confirmação de endereço e recuperação de senha. O Google usa o fluxo web configurado; o botão fica oculto no build nativo ou quando desabilitado. Apple e Google nativos aguardam implementação/configuração específica e não têm botões simulados.

A etiqueta do último método grava somente `email` ou `google` após a autenticação bem-sucedida, sem copiar dados da conta. Cancelar o pop-up ou recuperar a senha não altera a escolha anterior. A persistência e os guardas da sessão permanecem no Firebase/AuthProvider existentes.

A integração com a produção 1.8 preservou a confirmação após exclusão, a recuperação sem revelar existência da conta, o cancelamento do cadastro e os documentos em painel nativo. O rodapé mantém Termos, Privacidade e Formulário LGPD. O menu lateral complementa as abas; Escape fecha o painel e devolve o foco ao botão que o abriu.

## Validação

- Frontend: 167 testes; API: 61 locais e um teste de vídeo dependente de ffmpeg ignorado; Auth Emulator: dois testes. Scripts, TypeScript, builds e mapa conferidos. O CI executa também o teste de vídeo com ffmpeg.
- Navegador com serviços locais: login por e-mail, recarregamento com sessão preservada, saída e último método, Google no provedor emulado, cancelamento do pop-up, recuperação de e-mail inexistente com resposta genérica, menu e rotas. Duas contas fictícias removidas do Auth e do banco local.
- Layout em 390 × 844, 320 × 350 e 1280 × 850, com rolagem e sem overflow horizontal. Tema escuro do sistema e navegação por teclado conferidos. O foco do e-mail abre junto com o formulário. Os testes de tema mantêm o comportamento claro/escuro do sistema; teclado virtual físico não foi validado nesta etapa.
- Google real continua usando a configuração existente: o ensaio local usa Auth Emulator e não representa uma nova autorização OAuth de produção. Apple permanece indisponível.

Para executar novamente, use `npm ci` e `npm run staging`; não inicie outro emulador na mesma porta. Nesta sessão havia um Firestore local aberto, por isso o lançador privado em `.local-data/restart-staging.ts` reutiliza esse processo e inicia somente Auth, API e PostgreSQL do perfil Staging. Nenhum dado ou serviço em nuvem é usado. O registro da candidata fica em `.local-data/staging/release.json` após reiniciar com o commit limpo.
