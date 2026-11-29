# Studio — confirmação de revisão ao salvar

Na tela de revisão, a ação de salvar ou publicar chama a captura do formulário. Após a separação das configurações gerais e dos módulos, essa captura desmarcava a confirmação quando nenhum dos dois formulários estava aberto. O editor agora só captura e invalida a revisão se estiver realmente em uma dessas telas.

Correção isolada a partir da `main`. A confirmação marcada permanece ao salvar e publicar na tela de revisão. A edição das configurações ou do módulo continua exigindo nova revisão. Sem alteração de banco.
