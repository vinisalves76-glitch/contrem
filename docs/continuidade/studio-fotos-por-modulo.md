# Studio — fotos por módulo

Branch `feature/studio-fotos-por-modulo` derivada da `main` de produção.

O editor permite anexar até 8 fotos por módulo, escrever legenda, escolher posição relativa ao texto/cartões e remover fotos. Reutiliza o upload de imagens da Academia. Importação JSON admite `images` e a foto legada `image` continua legível. O player exibe a galeria com legenda e carregamento sob demanda.

A migration `20261129123000_academy_studio_lesson_photos.sql` prepara a validação e a inclusão da galeria no snapshot publicado. **Não aplicada no banco compartilhado neste ciclo de preview**; portanto, a visualização editorial pode ser revisada agora, mas a publicação oficial da galeria aguarda a etapa de integração autorizada. Nenhuma mudança em matrícula, certificado ou permissões.
