# Studio — configurações na navegação lateral

Branch `feature/studio-configuracoes-na-lateral`, derivada da `main` atual.

O editor mostra **Configurações do curso** acima dos módulos. Ao selecionar um módulo, apenas os campos e a prévia daquele módulo ficam na área principal; ao selecionar configurações, aparecem título, público, imagens, classificação, carga horária e regras de avaliação. A troca de área captura os campos preenchidos antes de renderizar o destino. Adicionar módulo abre o novo módulo para edição.

Mudança restrita ao editor do Studio. Sem alteração de banco, publicação, matrícula ou cursos existentes. `npm run check` passou (71 scripts). Publicação em produção depende de validação da preview e PR.
