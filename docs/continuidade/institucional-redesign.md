# CONTREM — Redesign do site institucional (29/11/2026)

## Objetivo e limites
Redesenhar apenas a página pública `/` do domínio CONTREM para uma experiência editorial industrial, responsiva, com movimento sutil e preparação de mídia. **Não publicar em produção antes da aprovação do proprietário.** Preservar todas as funções em `/academia/`, `/contremtec/` e `/contremtec/guia/`.

## Origem e isolamento
- Fonte canônica: `vinisalves76-glitch/contrem`.
- Base inicial: `main` SHA `39604ed98be771eda48d5ebcd17fd7e420c3d749`, consultada em 29/11.
- Branch isolada: `feature/institucional-direcao-arte-20261129`.
- PR de revisão: **#51**, em modo **draft**, base `main`. Não fazer merge até aprovação.
- Vercel projeto: `prj_W6DhrOxmIe0QreKEV0WPSFLqHhco` / `contrem`. Deploys realizados em **preview**, sem promote nem alteração de alias de produção.
- A configuração atual `vercel.json` permite builds automáticos somente em `develop`; a branch de feature precisa implantação de preview explicitamente solicitada (gitSource) para obter URL.

## Arquivos alterados
1. `apps/institucional/src/index.html` — nova estrutura das seções e textos, com serviços expansíveis e links de acesso ao ecossistema.
2. `apps/institucional/src/styles.css` — design system industrial, responsividade 320 px+, tipografia, animações leves, `prefers-reduced-motion`.
3. `apps/institucional/src/app.js` — menu acessível, scroll reveal/progresso, mídia opcional e proposta local.
4. `apps/institucional/docs/REDESIGN_2026-11-29.md` — direção de arte e especificações de fotos/vídeo.
5. `tests/central.test.mjs` — contrato da home, rotas e arquivos publicados.
6. Este arquivo de continuidade.

Sem edição de arquivos da Academia, ContremTec, guia, SQL, APIs, Supabase ou autenticação.

## Testes e evidências
- Build de preview Vercel no commit `e9e5e742fddba410e1d663945fcb5d34ceca8c3c`: **READY**, deployment `dpl_8BRS9jwMY3PcuGnonf4Ak5spo9JQ`.
- Build de preview Vercel no commit `6526489d40c4eeec2e0fafe9a4651ca8ee6f4f07`: **READY**, deployment `dpl_2aXZHzrWdkt8oNTCQYg5zNxSJunp`. `/build-info.json` no primeiro deploy confirmou branch e commit corretos; `/`, `/styles.css`, `/app.js` e `/build-info.json` retornaram 200 por fetch autenticado da Vercel.
- GitHub Actions `Verificar CONTREM`, execução `46269593609`: **sucesso** (inclui scripts/check, npm test, builds individuais, build central e test:central).
- Em revisão final, ajustes adicionais de escala dos títulos no mobile, sem mudanças de comportamento de módulos. Conferir execução CI mais recente na PR #51.
- **Limite:** build READY e testes de contrato não substituem uma validação humana completa de responsividade, fotografia, menu e formulário no navegador. A aprovação visual pelo proprietário está pendente.

## Decisões de conteúdo
- A imagem `campo.webp` é ilustrativa, não é uma foto comprovada da equipe; não inventar fotos, números, clientes ou resultados.
- O vídeo do hero ainda não foi entregue, então o slot tem `<video>` configurado e a imagem existente como fallback permanente; fonte de vídeo vazia evita requisições quebradas.
- Contato continua como gerador local de texto, cópia e download, pois não há canal comercial oficial validado para o envio.
- Acesso às plataformas fica em links relativos preservados. Status de sistemas e fluxos não foi alterado.

## Próximo passo
1. Abrir o deployment de preview da branch e validar desktop/celular.
2. Substituir foto ilustrativa por conteúdo autorizado da CONTREM se disponível e aprovar captação de vídeo conforme guia.
3. Implementar correções visuais **na branch** e gerar outra preview, caso necessário.
4. Somente após comando explícito, revisar PR, executar QA final e planejar publicação da home sem regressões nos módulos.

## Revisão fotográfica 03
Três imagens ilustrativas geradas para a home foram recuperadas do HTML de teste e incorporadas como WebP locais: `hero-mineracao.webp`, `manutencao-motor.webp` e `treinamento-campo.webp`. A antiga `campo.webp` não é mais utilizada na home; a vitrine ilustrativa da Academia mantém seus cards de equipamentos e banner tipográfico, sem repetição. Nenhuma mudança nos apps ou na produção. A divulgação do ContremTec continua removida do site institucional.
