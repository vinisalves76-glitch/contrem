# Hierarquia visual dos cursos — 29/11/2026

## Objetivo

Melhorar a leitura dos treinamentos com alinhamento consistente sem alterar o conteúdo salvo de cada curso.

## Implementação

- Base: `main` em `5438c7514e5dfd4895e9350e5b59507fd898329d`.
- Branch original: `feat/academia-alinhamento-tipografico-20261129`; integrada pela PR #49 em `18cc9509bad383460181a62e0fcb5f62c96837d6`.
- No player compartilhado, títulos de abertura e módulo, objetivos curtos, títulos de seção e perguntas ficam centralizados.
- Texto principal continua alinhado à esquerda, limitado a uma largura confortável para leitura.
- Cards centralizam a chamada inicial e mantêm à esquerda a explicação revelada.
- A classe visual é adicionada pelo renderizador comum para cursos legados e novos, com ou sem apresentação `cards-v1`. Portanto, o efeito alcança cursos já publicados quando o player atualizado os renderiza, sem editar snapshots publicados, migrar dados ou alterar progresso.
- O Studio usa a mesma hierarquia na visão prévia do aluno.

## Arquivos

- `apps/academia/src/scorm-player/runtime.js`
- `apps/academia/src/criador-ia/style.css`
- `docs/ESTADO_ATUAL.md`

## Validação e publicação

- `git diff --check`: aprovado.
- `npm run build`: aprovado; build central gerou `dist/` com institucional, Academia, ContremTec e guia.
- CI da PR #49: aprovado, incluindo contratos da Academia e build central.
- Publicação de produção: pronta em `contrem.vercel.app`, deployment `dpl_6mPxScyBkB8evoH8bUuBk2HrHmMS` (29/11/2026). Player e CSS publicados foram consultados no domínio.


