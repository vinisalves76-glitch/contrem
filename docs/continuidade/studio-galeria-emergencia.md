# Correção da galeria — 29/11/2026

A publicação #45 chamava `photoFields` e `lessonPhotos` sem incluir as definições. Cursos abertos no Studio falhavam ao renderizar o módulo. A correção restaura as duas funções, a importação de `images`, os estilos da galeria e a renderização das fotos no player oficial. Usa o mesmo `cloud.uploadImage` já existente para capa/card e mantém a confirmação de revisão ao publicar.

Regressão automatizada: abre um curso publicado, anexa foto, salva legenda/posição, preserva capa/card/vídeo e republica com a confirmação de revisão. Testa também o player oficial nas três posições com vídeo e cartões. Testes usam DOM e backend simulado, sem alterar cursos ou matrículas reais. A migration da galeria já está aplicada em `vwvesygsudhbaqmayhsz` (nome no Supabase: relatoriopro); nenhuma alteração adicional no banco nesta correção.

Verificações locais: os dois testes de regressão, `npm run check` e build central passaram. Checks de CI e deploy devem ser consultados no PR e Vercel.
