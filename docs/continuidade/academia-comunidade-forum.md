# CONTREM Academia — Comunidade e Fórum

A branch `feature/academia-comunidade-forum` parte da `main` `381202f`. A prévia reusa o layout, os estilos e a navegação da Academia em `/academia/preview-social/index.html` no projeto Vercel `contrem`.

- **Comunidade** no menu do aluno permite publicar texto e foto, curtir e comentar.
- **Fórum geral** no menu do aluno permite conversar sobre qualquer assunto. A categoria **Assuntos gerais** aceita os tópicos que ficam fora das categorias técnicas.
- **Fórum do curso** fica na sala de aula e mostra a conversa daquele treinamento. Use **Voltar para o curso** para retornar à aula. Motor Diesel Básico e Hidráulica Básica são os cursos de exemplo.
- Nos fóruns, o aluno pode buscar, criar tópicos, responder e marcar os próprios tópicos como resolvidos. O vínculo usa o ID do curso. Tópicos salvos antes do vínculo aparecem no Fórum geral.
- **Moderação** identifica a origem de cada tópico e permite excluir publicações, comentários, tópicos e respostas. A confirmação informa o alcance da exclusão.
- **Trocar perfil** volta à entrada de teste. Os perfis usam os mesmos dados fictícios no navegador. A sessão real e o banco ficam fora do ambiente de demonstração.

Os arquivos em `apps/academia/preview-social/` montam a prévia usando o HTML atual da Academia. O build central copia esse ambiente com `VERCEL_ENV=preview`. A navegação do aluno em `apps/academia/src/assets/student-navigation.js` reconhece as seções extras declaradas pelo módulo. A entrada demonstrativa não carrega a configuração do Supabase nem o service worker.

Na revisão dos fóruns, passaram `npm run check`, `npm test` e `npm run test:central` nos builds Preview e Production. O teste no Chromium em 390, 820 e 1440 px cobriu a navegação pelos cursos, a busca, a publicação em cada fórum, o retorno à aula, a resposta, a resolução, a persistência após recarregar e a moderação. Para abrir localmente, execute `VERCEL_ENV=preview npm run build` e sirva `dist/`.

Uma publicação para contas reais requer persistência compartilhada, autorização de aluno e ADM no servidor e armazenamento restrito de fotos.

## Primeira prévia

Vercel `dpl_HYECCk94mf9A1y32mfZWVTSnctzF`, estado `READY`, commit de código `c7fe3b93ece7fe6044a241a6a3ef93825623339d`. A página e o script de interface retornaram HTTP 200. [Abrir pela Vercel](https://contrem-428sldfwt-vinicius-alves-projects-fdea38e8.vercel.app/academia/preview-social/index.html).

## Prévia com fóruns por curso

Vercel `dpl_pZnsBsLTD31Di5UiVCesSnnLHAmj`, estado `READY`, commit `f5b268d`. A entrada de teste e o script de interface retornaram HTTP 200 no endereço da branch. [Abrir a prévia atualizada](https://contrem-git-feature-aca-79c63c-vinicius-alves-projects-fdea38e8.vercel.app/academia/preview-social/index.html).
