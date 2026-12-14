# Exclusão de conta e moderação — candidata 1.8

Implementação para revisão no PR 74. Somente Staging local; produção continua na versão 1.7.

## Exclusão iniciada no aplicativo

Perfil → Configurações → Conta e dados → Excluir conta. A pessoa digita EXCLUIR e confirma sua identidade. O cancelamento também está disponível na confirmação de e-mail e na revisão de termos, sem exigir o novo aceite. E-mail/senha usa reautenticação Firebase; Google web usa confirmação do provedor. O aplicativo nativo mantém somente e-mail/senha. A API verifica auth_time de até cinco minutos, exige a confirmação exata e limita solicitações por conta.

A transação remove biblioteca pessoal, preferências, notas, progresso, perfis, vínculos sociais, reações, inscrições push, notificações e aceite legal. Conteúdo autoral em espaços compartilhados perde texto e visibilidade; dados de outras pessoas são preservados. Registros legados são limpos somente nos clubes dos quais a pessoa participou e que contenham seu identificador exato. Requisições antigas não podem republicar conteúdo nem recriar a identidade apagada.

Clubes pertencentes à pessoa são transferidos ao administrador ativo mais antigo. Sem outro administrador, o clube é encerrado e seus convites revogados. ACCOUNT_DELETION_CLUB_POLICY=close permite encerrar em todos os casos. Esse parâmetro é operacional e não determina prazo de retenção.

Após o commit, uma fila privada apaga a identidade Firebase, as mensagens autorais no Firestore e os objetos privados capturados na solicitação. Uma falha externa conserva a solicitação para nova tentativa pelo executor existente. O executor sinaliza falhas de exclusão no resultado do lote. Cada execução limita o trabalho a cem mensagens/objetos e grava o progresso, permitindo concluir contas grandes em várias passagens sem recomeçar do primeiro arquivo. Uploads previamente assinados são removidos novamente após o vencimento da autorização, com margem de quinze minutos, impedindo que um reenvio tardio deixe um arquivo órfão.

O aplicativo encerra a sessão e limpa somente o armazenamento local dessa identidade, incluindo EPUBs. A confirmação de aceitação não é descartada se a revogação da identidade ocorrer antes da própria resposta HTTP.

## O que permanece e decisões do proprietário

Não há prazo legal inventado nesta candidata. Permanecem UUIDs de referência em registros técnicos e trilhas append-only, sem nome/e-mail, além do hash do identificador Firebase que impede recriação por token antigo. Isso é pseudonimização e minimização, não uma promessa de anonimização irreversível. A fila conserva o UID original somente enquanto precisa concluir a operação externa ou a janela de upload.

Aceites legais e textos de denúncias feitos pela conta são removidos ou esvaziados; não foi criada uma retenção jurídica especial. O proprietário precisa definir categorias, fundamento e prazos aplicáveis antes da ativação em produção. Backups anteriores têm ciclo próprio e não são reescritos pela solicitação; restauração futura precisa reaplicar as exclusões. Arquivos que a própria pessoa exportou para Arquivos/Kindle não podem ser removidos remotamente pelo app.

## Moderação

Termos 1.1 exigem novo aceite de todas as contas antes do acesso protegido. Textos de convivência incluem proibição de conteúdo objetável e compromisso operacional de análise em até 24 horas. A equipe responsável deve acompanhar e atender essa fila; o código não substitui a operação humana.

Fotos da galeria e itens do carrossel podem ser denunciados como mídia. A mesma autorização da leitura valida a denúncia, sem conceder ao moderador de um clube acesso a outro clube ou ao acervo pessoal. Remover mídia revoga sua leitura imediatamente e agenda descarte do objeto. A denúncia reutiliza a conexão da transação, evitando esgotamento do pool.

Menus de publicações, comentários e mensagens permitem bloquear a pessoa. Conteúdo do autor desaparece localmente e as consultas do servidor respeitam o bloqueio. Seguir um perfil continua sem conceder entrada em clube privado. Perfis suspensos não podem publicar no clube, fórum, chat ou mídia; exclusão de conta e atendimento permanecem acessíveis.

Um filtro textual básico cobre posts, comentários, tópicos, respostas e chat. MODERATION_BLOCKED_TERMS permite configurar frases separadas por |. O padrão bloqueia ameaças explícitas; normaliza acentos, pontuação e caracteres invisíveis. Não é classificação automática de imagens nem cobertura completa de abuso. Denúncias continuam aceitando a descrição da evidência ofensiva.

## Preparação de uma publicação futura

As migrations 027–032 são aditivas. Depois de backup e aprovação, aplicá-las como migrator e reaplicar server/ops/runtime-grants.sql antes da API. O runtime recebe execução da função de exclusão e acesso à fila privada; continua sem DELETE em usuários ou auditoria. O executor chama a manutenção existente, sem nova credencial ou serviço. Conferir se a identidade da API tem firebaseauth.users.delete, exclusão dos objetos privados e acesso ao banco Firestore clube-chat; nenhuma permissão foi alterada em produção nesta tarefa.

Publicar API antes do site, pois a versão nova exige o endpoint de exclusão, denúncias de mídia e Termos 1.1. Ensaiar conta sintética, tentativas com token antigo, limpeza, clubes com/sem administrador e recuperação da fila antes de promover.
