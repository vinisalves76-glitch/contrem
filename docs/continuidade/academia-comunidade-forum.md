# CONTREM Academia — Comunidade e Fórum

A revisão `feature/academia-social-integrada` parte da `main` `92b40ce`. As áreas ficam na entrada normal `/academia/` e usam a sessão existente. A interface retoma o layout validado na branch `feature/academia-comunidade-forum`.

- **Comunidade** fica no menu do aluno para publicações com texto ou texto e foto, curtidas e comentários.
- **Fórum geral** fica no menu do aluno para tópicos de qualquer assunto. Tem busca por texto e categoria.
- **Fórum do curso** abre a partir da sala em **Meus cursos**, inclusive no player interativo. O diálogo preserva a aula aberta. A leitura e a escrita exigem a mesma matrícula que libera o curso publicado.
- **Moderação** fica no menu do ADM Master. Identifica a origem dos tópicos e permite excluir publicações, tópicos, comentários e respostas.

## Banco e autorização

A migração `apps/academia/supabase/migrations/20261130135836_academy_social_discussions.sql` introduz quatro tabelas no esquema `academy_private` e a entrada autenticada `public.academy_social`. As tabelas têm RLS e acesso direto revogado para os papéis do navegador. O código privado valida associação ativa, papel e matrícula no servidor a cada operação. Fotos são JPEGs compactados de até 256 KiB, carregados sob demanda e excluídos junto com a publicação.

Migração aplicada ao projeto Supabase da Academia com autorização do proprietário. O registro remoto é `20261130141314 academy_social_discussions`. A consulta de metadados confirmou as quatro tabelas privadas e a execução da função limitada a sessões autenticadas. As assinaturas verificadas das funções existentes da Academia e as políticas existentes permaneceram iguais. A consulta de leitura executou com os perfis ativos disponíveis. O banco começou com as tabelas sociais vazias.

A interface usa `apps/academia/src/assets/academy-social.js` e `academy-social.css`. A navegação registra as seções no controlador do aluno. Nenhum dado fictício da primeira prévia é importado.

## Validação

- Testes existentes da Academia, APIs e build central passaram.
- PostgreSQL isolado verificou as matrículas, os papéis, a revogação, a separação dos fóruns, a paginação, os reenvios, o acesso às fotos e a exclusão em cascata.
- Chromium em 390, 820 e 1440 px usou o login da interface com contas fictícias e o mesmo SQL em banco isolado. Foram testados publicação com foto compartilhada, curtida, comentário, tópico geral, fórum de curso normal e interativo, retorno à aula e moderação. A validação no banco ativo foi de leitura.

## Prévia conectada

[Abrir a prévia da Academia na Vercel](https://contrem-git-feature-aca-03f55f-vinicius-alves-projects-fdea38e8.vercel.app/academia/). Deployment `dpl_3sjzCJChQCuNqbdPLsgmXtW3RcQd` no commit `d2d31e4`, estado `READY`. A página com o login existente e o script social responderam HTTP 200.

## Alteração do botão Sair

A inclusão da Comunidade e do Fórum alongou o menu fixo e deixou o botão de saída abaixo da área visível em janelas baixas. O cabeçalho da conta agora exibe **Sair** no painel do aluno e do ADM. A lateral tem rolagem em janelas baixas. O botão usa o fluxo existente de encerramento de sessão e confirmações de edição pendente.

A correção está na mesma branch e no PR #53. O Chromium confirmou a visibilidade do botão e a troca de sessão entre aluno e ADM nas resoluções 1440×650, 820×620, 390×780 e 320×568.

A revisão `46a507d` está no deployment `dpl_o2Jm4VkXwjPaEdpXK82ALK9cK6Dx`. O HTML e o CSS atualizados responderam HTTP 200 pelo endereço da branch. Os dois workflows do PR passaram nesta revisão.

## Publicação autorizada — 01/12/2026

A versão reúne Comunidade, fóruns, moderação e o botão **Sair**. O build parte da `main` após as verificações do [PR #53](https://github.com/vinisalves76-glitch/contrem/pull/53). O [endereço oficial](https://contrem.vercel.app/academia/) usa a migração social já aplicada ao Supabase.

A comparação dos builds preservou os arquivos servidos pelo site institucional, pela CONTREMTEC, pelo guia e pelo player. A leitura no banco ativo foi confirmada para aluno e ADM Master. O ponto de retorno confirmado antes da publicação é o deployment Vercel `dpl_GmB4ARoTogcpYY6qwcfseFH18R9E`, revisão `84ae231`. A revisão e o deployment desta entrega são registrados no PR.
