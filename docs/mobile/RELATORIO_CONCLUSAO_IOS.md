# Conclusão técnica da candidata iOS 1.8

14/12/2026 · PR 74 · branch `codex/conformidade-ios` · base `a23adc0`.

Somente Staging local: http://localhost:5174. Produção permanece 1.7; não houve merge, deploy, mudança de IAM nem migration em serviços reais. O PR 73 de login permanece independente.

## Implementação e achados corrigidos

- Exclusão iniciada em Conta e dados, também acessível ao cancelar cadastro não confirmado ou rejeitar novos termos. Confirmação EXCLUIR, reautenticação recente, proteção contra token antigo e limpeza dos dados pessoais, biblioteca, progresso, preferências e conteúdo autoral. Fila remove identidade Firebase, objetos privados e mensagens Firestore, com nova tentativa em falhas e remoção adicional após vencer uploads assinados.
- Clubes: transferência ao administrador ativo mais antigo; sem administrador, encerramento. Parâmetro permite preferir encerramento. Dados de outros membros são preservados.
- Moderação: denúncia de mídia autorizada pelo mesmo acesso da leitura, bloqueio nos menus de posts/comentários/chat, filtro textual configurável e suspensão de publicação. Corrigido desvio na consulta de posts de clube que permitia ignorar bloqueios. Denúncias reutilizam a conexão da transação, evitando esgotamento do pool. Termos 1.1 exigem novo aceite para todas as contas.
- Login nativo sem resolver de popup, recuperação de inicialização, documentos legais em painel, navegação externa no Browser, exportação via Cache/Share, preferências de push web ocultas e splash adaptativo. SceneDelegate cria uma única janela e os storyboards deixam de instanciar outra ponte, evitando duas WebViews concorrentes.
- Leitor: voltar ao início mantém o livro em Lendo, respeitando o status explícito. Os controles passam a sobrepor a página sem alterar sua altura; isso evita repaginação ao revelar o menu. A altura respeita a área visual da WebView, sem um mínimo de 100dvh que cortava controles no iPhone. Perfil: coluna `minmax(0,1fr)` impede estouro horizontal com texto de acessibilidade ampliado.
- Recuperação de senha mantém a resposta genérica também quando o provedor devolve `auth/user-not-found`, sem revelar a existência da conta.
- Roteiro XCTest com credenciais sintéticas locais, esquema privado temporário e limpeza verificável. Nenhum token ou senha entra no Git ou no mapa.

## Verificações automatizadas

| Verificação | Resultado |
| --- | --- |
| Frontend | 156 testes passaram |
| API unitária | 61 passaram; 1 teste de vídeo condicionado ao ambiente ignorado localmente |
| PostgreSQL + Firestore Emulator | 114 passaram, sem ignorados; migrations 001–032 no banco descartável |
| Auth Emulator | 2 passaram |
| Scripts de versão e build móvel | 2 + 3 testes passaram |
| TypeScript e builds web/API | Passaram em `npm run check` |
| Dependências de produção | Zero vulnerabilidades em `npm audit --omit=dev --audit-level=high` |
| Debug simulador / Release iphoneos sem assinatura | Compilaram com Xcode 27.2 |

O ensaio do banco cobre reautenticação, cancelamento de cadastro, transferência/encerramento, preservação de dados alheios, falha externa e nova tentativa, reenvio tardio de upload, execução pelo runtime restrito e retomada de uma conta grande em lotes. O runtime continua sem DELETE direto em usuários ou auditoria. Não foi restaurado nem copiado banco de produção. O teste local de transcodificação de vídeo depende de ffmpeg, ausente neste Mac; o CI instala esse executável e deve confirmar esse teste antes do merge.

## Ensaios nativos e evidências

Simulador isolado “Clube QA Codex”, iPhone 17 / iOS 27.2, somente API e emuladores locais. Os arquivos e textos utilizados foram gerados pelo próprio roteiro; não são dados de leitores reais.

Fonte normal, acessibilidade extra grande e acessibilidade máxima foram conferidas, incluindo modo escuro e rotação. A altura do nome aumentou de 30 para 169 pontos sem sair da largura da tela. As imagens de referência estão em [evidências](evidencias-ios/).

Os roteiros automatizados cobrem aparência/rotação, seleção e envio de foto, sessão/leitura/exportação, denúncia/bloqueio/exclusão e documentos/recuperação de senha. A rodada conjunta aprovou quatro roteiros e ignorou explicitamente o Browser remoto. O roteiro de moderação/exclusão chegou à confirmação de conta removida, mas o teclado interceptou o toque de login seguinte: a árvore de interface mostrou a barra do teclado sobre o botão Entrar. O roteiro foi corrigido para dispensar o teclado antes de tentar o login e passou na repetição completa separada (77,4 segundos). Resultado: cinco roteiros aprovados, um caso de Browser ignorado e validado manualmente. A limpeza final das duas contas sintéticas confirmou ausência da identidade, dos dados pessoais, dos objetos e das mensagens. Falhas de seletores ocorridas durante a construção da automação não contam como testes aprovados.

O retorno de Send to Kindle pelo Browser foi conferido manualmente: a página oficial abre e o botão de fechar devolve a mesma seleção do livro. No simulador iOS 27.2, o XCTest encontra o botão remoto do Safari, mas seu toque não dispara o retorno. Esse caso fica explicitamente ignorado na execução padrão, sem retirar a asserção do roteiro; `CLUBE_QA_BROWSER_AUTOMATION=1` permite repetir a tentativa isolada. O ensaio manual não substitui o teste em aparelho físico.

Também foi conferida manualmente a exportação do EPUB pela folha nativa para Arquivos, a importação desse arquivo pelo seletor do app, a gravação na biblioteca e a abertura do texto do primeiro capítulo. O teste usa exclusivamente um EPUB sintético próprio. Evidências: [EPUB importado](evidencias-ios/epub-importado-nativo.png), [quinze páginas](evidencias-ios/epub-quinze-paginas.png), [retomada](evidencias-ios/epub-retomada.png) e [rolagem em texto](evidencias-ios/texto-rolagem.png).

## Limites e decisões que permanecem

Referências UUID e trilhas técnicas minimizadas permanecem pseudonimizadas, além do hash que bloqueia tokens antigos. Não se promete anonimização irreversível. A fila conserva UID até concluir a limpeza e a janela de uploads. Backups anteriores seguem seu ciclo e restaurações precisam reaplicar exclusões. Arquivos já exportados pela pessoa não podem ser apagados remotamente. Não foi inventado prazo de retenção jurídica: categorias, fundamento e prazos continuam aguardando decisão do proprietário.

Validação física ainda necessária: iPhone/iPad, Android, câmera e microfone, teclado real, VoiceOver completo, links associados em abertura fria/quente e recebimento no Kindle. O roteiro automatizado prepara o EPUB pela API local; a importação pelo seletor de Arquivos foi adicionalmente conferida de forma manual no simulador. Não houve envio de arquivo à Amazon. Google/Apple nativos, push APNs/FCM e compras não foram implementados nem apresentados como concluídos.

Antes de distribuição: nome/bundle definitivo, equipe e assinatura, App Privacy, classificação etária, conta de revisão, URLs de suporte e operação humana de moderação em até 24 horas. A candidata não é um archive assinado nem uma garantia de aprovação na loja.

## Promoção futura

Somente após aprovação do proprietário: backup, migrations 027–032, grants restritos, conferência da identidade da API para exclusão no Auth/Firestore/storage, API e executor antes do frontend, testes descartáveis e atualização do mapa com a versão real. Consulte [exclusão e moderação](EXCLUSAO_E_MODERACAO.md). Nenhuma dessas operações foi executada em produção nesta tarefa.
