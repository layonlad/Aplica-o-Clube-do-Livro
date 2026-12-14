# Staging móvel e distribuição

## Auditoria iOS — candidata 1.8 em Staging local

A branch `codex/conformidade-ios` parte de `a23adc0` e está no PR 74. O PR 73 de login continua independente. Nenhuma operação em produção foi feita nesta auditoria; produção permanece em 1.7.

```sh
ALLOW_NATIVE_STAGING_ORIGINS=true npm run staging
# Em outro terminal:
npm run mobile:local
npm run qa:ios:seed
CLUBE_QA_SIMULATOR=<UUID-do-simulador-isolado> npm run qa:ios
npm run qa:ios:cleanup
```

Use um simulador exclusivo. O roteiro cria identidades fictícias no Auth Emulator, EPUB com capa e texto próprios, uma publicação, um clube e mensagens. Credenciais ficam em `.local-data/qa-ios.json`, com acesso privado, nunca em argumento de comando ou esquema compartilhado no Git. O executor gera um esquema local ignorado e o remove ao terminar. A limpeza usa somente essas identidades e confere Auth, banco, mensagens e objetos privados. O retorno do Browser remoto exige a conferência manual documentada no relatório; o caso é explicitamente ignorado pelo XCTest padrão, sem contar como aprovação automatizada.

O build local aceita somente localhost/127.0.0.1 e projeto demo de Staging. O build HTTPS mantém suas restrições. Ambos geram `dist-mobile/index.html` e licenças; o pacote nativo não contém service workers de navegador. Para instalar manualmente, compile `ios/App/App.xcodeproj`, esquema App, Debug, destino do simulador escolhido; use `xcrun simctl install <UUID> <App.app>` e `xcrun simctl launch <UUID> br.com.clubedolivro.preview`.

Firebase nativo usa persistência local sem resolver de popup e apresenta recuperação após o tempo limite de inicialização. Documentos legais abrem em painel, links externos usam Browser, exportações usam Cache e a folha nativa de compartilhamento. Preferências de navegador/push web ficam ocultas. A abertura tem logo e cores adaptativas. O SceneDelegate cria uma única janela; o storyboard não instancia uma segunda ponte.

Exclusão e moderação foram implementadas e ensaiadas com banco descartável. Veja [comportamento, limites e preparação de publicação](EXCLUSAO_E_MODERACAO.md). As migrations novas e os grants ainda não foram aplicados em produção. A referência de evidências e os resultados nativos estão em [relatório de conclusão](RELATORIO_CONCLUSAO_IOS.md).

Debug e Release sem assinatura compilam com Xcode 27.2/iOS 27.2. Release aqui é uma verificação de compilação, usando os assets do ensaio local; não é um archive pronto para a loja. Manifesto, localização e permissões foram conferidos no binário. O app declara nome, e-mail, fotos/vídeos, conteúdo do usuário, ID e interação para funcionamento. Conferir o inventário final e os SDKs antes de preencher App Privacy.

Bundle ID definitivo, assinatura/equipe Apple, App Privacy, classificação etária, conta de revisão, operação de atendimento em 24 horas e decisões de retenção continuam com o proprietário. Aparelhos físicos, VoiceOver completo e recebimento no Kindle real exigem validação própria. Push nativo e compras digitais não foram implementados nesta candidata.

A web usa React, Vite, React Router e Firebase Auth. Capacitor reutiliza o build e embute os arquivos no binário. Os projetos incluem o ícone atual, tela de abertura, áreas seguras, botão Voltar no Android, compartilhamento nativo de links e recepção de links HTTPS permitidos. O identificador `br.com.clubedolivro.preview` destina-se a ensaios internos. A escolha do nome comercial e dos identificadores finais cabe ao proprietário.

## Rodar o build de ensaio

1. O Staging deste projeto é exclusivamente local. Use a sequência `staging` e `mobile:local` acima: Auth Emulator, Firestore Emulator, PostgreSQL e arquivos privados locais, sem dados de produção. As origens nativas são liberadas somente com `ALLOW_NATIVE_STAGING_ORIGINS=true`; a API continua exigindo autenticação. A alternativa HTTPS abaixo serve apenas para preparar um binário de distribuição futuro, após definição do proprietário; não exige criar outro ambiente agora.
2. Use Node 24 e rode `npm ci`. Crie `.env.mobile.local` ignorado pelo Git. O build exige HTTPS, domínio Firebase do próprio projeto e recusa os projetos e endereços conhecidos de produção. Os valores abaixo são exemplos reservados.

   ```dotenv
   VITE_FIREBASE_PROJECT_ID=seu-projeto-staging
   VITE_FIREBASE_AUTH_DOMAIN=seu-projeto-staging.firebaseapp.com
   VITE_FIREBASE_API_KEY=
   VITE_API_URL=https://api.staging.example.invalid
   VITE_NATIVE_LINK_ORIGIN=https://staging.example.invalid
   ```

3. Rode `npm run mobile:sync`. O Capacitor copia `dist-mobile` para os dois alvos. Para iOS, abra `npx cap open ios` com Xcode completo e resolva os pacotes Swift. Para Android, abra `npx cap open android` com Android Studio 2025.2.1 ou posterior, JDK 21 e SDK 36. Valide primeiro simuladores e emuladores. Depois teste em aparelhos físicos com rede móvel e Wi-Fi.
4. Para links verificados, configure Associated Domains e publique `apple-app-site-association` de staging com o Team ID e bundle ID. No Android associe o host no intent filter do app e publique `assetlinks.json` com o Application ID e a impressão SHA-256 da assinatura correspondente. A ponte aceita rotas internas enviadas pelo domínio HTTPS configurado. Convites e conteúdo privado ainda passam pela autenticação e autorização no servidor.
5. Para TestFlight, defina equipe, Bundle ID definitivo, versão e assinatura. Compile com Xcode e SDK aceitos e gere o archive no Xcode. Para Play Console, configure o Application ID definitivo, incremente `versionCode`, configure assinatura e Play App Signing, gere `./gradlew bundleRelease` e envie o AAB a uma faixa de testes. Os valores de teste ficam no repositório. Chaves e credenciais ficam fora dele.

Em 18/11/2026, o Google Play exige target API 36 para novos apps e atualizações de celular. O projeto Android define target 36 e mínimo 24. A Apple exige Xcode 26 ou posterior com SDK iOS/iPadOS 26 ou posterior para uploads, e o projeto iOS usa mínimo iOS 15. [Requisitos do Google Play](https://support.google.com/googleplay/android-developer/answer/11926878) · [Requisitos da Apple](https://developer.apple.com/news/upcoming-requirements/?id=04282026a) · [Ambiente Capacitor](https://capacitorjs.com/docs/getting-started/environment-setup)

## Checklist de revisão

| Item | Situação | Caminho de validação |
| --- | --- | --- |
| Projetos Android e iOS, ícone, splash, versões iniciais, áreas seguras | Implementado | Build web conectado e `cap sync` rodaram. Testar binários e safe areas com teclado na WebView de ambos. |
| React, EPUB, contas e caches privados | Web e simulador iOS | Ensaios locais e evidências no relatório. Repetir em iPhone, iPad e Android físicos, incluindo seleção de texto, arquivo EPUB pelo app Arquivos e teclado. |
| Identidade comercial, assinatura, TestFlight e AAB | Bloqueado | Xcode 27.2 e runtime iOS 27.2 disponíveis. Certificados, Apple Developer, ferramentas Android e Play Console precisam de conferência antes da distribuição. |
| Compartilhamento e navegação nativa | Implementado | Testar compartilhamento do link com receptor sem permissão e botão Voltar no Android. Instalar associações de domínio e testar abertura fria e quente. Backup salvo em Arquivos e persistência após terminar/reabrir o app conferidos no simulador. Receptores externos, links associados e Android físico permanecem pendentes. |
| Login nativo | E-mail/senha testado no simulador | Sessão persistente, recuperação, documentos no cadastro e exclusão. Google e Apple nativos não estão implementados e não são exibidos; integração e configuração de provedores são uma etapa própria. O Google web permanece separado. |
| Push nativo | Pendente | O push do navegador usa Service Worker e VAPID. Preparar APNs e FCM nativo com permissões no momento oportuno, credenciais de staging e testes de recebimento. |
| Uso offline | Pendente | EPUB local já usa IndexedDB. Rotas privadas dependem da sessão e da API. Sem persistência offline de feeds privados ou cache público de conteúdo. |
| Exclusão de conta e dados | Implementado em Staging | Reautenticação, confirmação exata, remoção de dados, fila externa, proteção contra tokens antigos e transferência/encerramento de clubes. Revisar retenção e URL de solicitação da loja antes da produção. |
| Moderação e termos | Ampliado em Staging | Termos 1.1 com novo aceite, filtro básico, denúncia de mídia, bloqueio em menus e suspensão para novas publicações. A operação humana precisa acompanhar o prazo de atendimento. |
| Privacidade, Data safety, App Privacy e idade | Pendente | Inventariar conta, perfis, posts, fotos, clubes, anotações e EPUB privado, progresso e preferências, endpoints de push e diagnósticos. Confirmar coleta, finalidade, compartilhamento, retenção e exclusão. Publicar política de privacidade em URL estável, revisar manifests de privacidade dos SDKs e preencher formulários e classificação indicativa. |
| Prova de utilidade nativa e acesso para revisão | Pendente | Demonstrar leitor, importação, compartilhamento pelo sistema e experiência com teclado. Preparar conta de revisão, clube sintético com convite, instruções de acesso e screenshots de aparelhos. |
| Compras digitais | Não aplicável a este build | Planos e cobrança não estão implementados. Avaliar StoreKit e Google Play Billing quando houver oferta comercial. |

Fontes para revisão. [App Review Guidelines, itens 1.2, 2.1, 4.2, 4.8 e 5.1.1](https://developer.apple.com/app-store/review/guidelines/) · [Conteúdo de usuários no Google Play](https://support.google.com/googleplay/android-developer/answer/9876937) · [Exclusão de conta no Google Play](https://support.google.com/googleplay/android-developer/answer/13327111)
