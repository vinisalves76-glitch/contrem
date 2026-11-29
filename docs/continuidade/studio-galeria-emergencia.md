# Incidente: Studio não abria treinamentos após a galeria de fotos

**Data:** 29/11/2026 (America/Sao_Paulo).  
**Estado:** correção publicada em produção.  
**Área afetada:** CONTREM Academia → Studio → Abrir treinamento.

## Sintoma e impacto confirmado

Ao clicar em **Abrir treinamento**, a tela exibia `photoFields is not defined` e não conseguia renderizar o editor do módulo. O problema foi reportado em cursos já publicados. A listagem de cursos continuava visível, mas abrir o curso para editar ficava impedido.

A investigação também encontrou ausência da renderização da galeria no player oficial e dos estilos correspondentes. Não houve evidência de exclusão de cursos ou fotos por esse erro. Não foi realizada uma auditoria completa dos dados dos alunos; os testes da correção não alteraram cursos, matrículas ou progresso reais.

## Causa

A integração da galeria publicou chamadas a `photoFields(m)` e `lessonPhotos(m, posição)` sem incluir as definições dessas funções no `app.js`. A montagem parcial do arquivo durante a integração deixou referências que só falhavam ao executar a abertura de um módulo.

O envio de imagens já existia para capa e card através de `cloud.uploadImage`. O incidente foi causado pela integração incompleta da interface e do player da galeria, não pela necessidade de criar outro mecanismo de upload.

A verificação de sintaxe e o build passaram porque uma chamada a uma função inexistente pode ser JavaScript sintaticamente válido. Os checks anteriores não exercitavam esse caminho de abertura do Studio.

## Histórico e evidências

| Etapa | Referência |
|---|---|
| Publicação que introduziu a falha | [PR #45](https://github.com/vinisalves76-glitch/contrem/pull/45), commit `c7323d25b40d5f2bd8d70d5fef99ff937fc60d97` |
| Migration de publicação das fotos | `academy_studio_lesson_photos`, registrada no Supabase como `20261129124344` |
| Correção completa | [PR #46](https://github.com/vinisalves76-glitch/contrem/pull/46), commit `6ff6b74331f6c15b552ac35430444264c84a233b` |
| Deploy corrigido | `dpl_3nnyddNQb1LTbvNpfcbXadm8heMd`, estado `READY`, alias `contrem.vercel.app` |
| CI da correção | `Verificar CONTREM` #670 e `QA produção — Academia Developer conectada` #126: sucesso |

O banco da CONTREM é o projeto Supabase `vwvesygsudhbaqmayhsz`, identificado no painel como **relatoriopro**, conforme confirmação do proprietário. O nome não foi alterado neste incidente. Na correção #46 não houve nova alteração de banco.

## Correção aplicada

- Recuperadas no histórico as funções completas de edição e renderização da galeria, incluindo `photoFields` e `lessonPhotos`.
- Restaurados a importação de `images`, os estilos e a exibição das fotos no player oficial do aluno.
- Corrigidos caracteres `}` extras na prévia do conteúdo.
- Mantidos o upload existente de capa/card e a correção da confirmação de revisão ao salvar/publicar.
- Adicionado `apps/academia/tests/studio-photos.test.cjs` ao comando de testes da Academia.

## Validação executada e limites

Os testes DOM com backend simulado cobriram:

1. Abrir um curso publicado e acessar o módulo.
2. Anexar foto usando o adaptador existente.
3. Salvar legenda e posição, preservando capa, card e vídeo.
4. Confirmar revisão e republicar o projeto.
5. Exibir fotos antes do texto, depois do texto e depois dos cartões no player oficial, junto de vídeo e cartões.

Os dois testes de regressão, `npm run check`, `npm run build`, `npm run test:central` e os dois workflows obrigatórios do GitHub passaram.

Após o deploy, os três arquivos servidos por HTTPS no domínio oficial foram comparados byte a byte com o build local validado: `academia/criador-ia/app.js`, `academia/criador-ia/style.css` e `academia/scorm-player/runtime.js`. Todos retornaram HTTP 200 e conteúdo correspondente.

Essa validação confirma o código distribuído e o fluxo com backend simulado. Não equivale a uma sessão autenticada de aluno real nem a uma publicação de teste sobre um curso real.

## Procedimento para recorrência

1. Registrar mensagem exata, tela e ação que dispara o erro; identificar o commit e deploy ativos.
2. Reproduzir a abertura de um projeto existente a partir da `main` atual.
3. Para `ReferenceError`, conferir definição, escopo e carregamento da função chamada no arquivo efetivamente servido.
4. Comparar o diff completo de editor, importador, player e estilos. Evitar montar arquivos por seleção parcial de funções sem validar o resultado executável.
5. Reutilizar o upload já existente; só alterar o banco quando o snapshot publicado ou a validação exigirem.
6. Executar a regressão `studio-photos.test.cjs` e os checks obrigatórios. Incluir novos cenários se o defeito não estiver coberto.
7. Integrar via PR, conferir o SHA do deploy e os arquivos no domínio oficial. `READY` sozinho não confirma o fluxo funcional.
8. Em caso de nova regressão grave, avaliar retorno à última versão estável pelo fluxo de release. Não reverter migrations ou modificar dados automaticamente sem conferir compatibilidade.

## Arquivos para investigação

- Editor: `apps/academia/src/criador-ia/app.js`.
- Upload existente: `apps/academia/src/criador-ia/connected.js`.
- Estilos: `apps/academia/src/criador-ia/style.css`.
- Player oficial: `apps/academia/src/scorm-player/runtime.js`.
- Regressão: `apps/academia/tests/studio-photos.test.cjs`.
- Publicação das fotos: `apps/academia/supabase/migrations/20261129123000_academy_studio_lesson_photos.sql`.
