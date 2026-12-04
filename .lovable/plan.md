# Exportação dos pacientes para Excel

## Resultado
Adicionar **Exportar Excel** ao painel, mantendo o botão de CSV existente. A planilha incluirá os pacientes da visualização atual: com filtros, somente os selecionados; sem filtros, todos os casos disponíveis para a pessoa conectada, inclusive além dos primeiros 1.000.

## Organização da planilha

### Aba “Pacientes” — uma linha por paciente
- Código do caso, nome do paciente e nome do tutor.
- Espécie, raça, sexo e idade em meses.
- Categorias de suspeita e suspeitas principais em colunas separadas.
- Regiões neurológicas selecionadas e texto original de neurolocalização em colunas separadas.
- Texto original de suspeitas.
- Status do diagnóstico: Aberto, Fechado ou Sem seguimento; coluna “Diagnóstico fechado?” baseada no status salvo.
- Categorias de diagnóstico e diagnóstico em texto livre.
- Desfecho e datas de atendimento e desfecho.
- Resumo dos exames, incluindo tipo, status, data e resultado, sem duplicar a linha do paciente.

Múltiplas categorias ficarão na mesma célula, separadas por ponto e vírgula. Campos não preenchidos ficarão vazios.

### Aba “Exames” — uma linha por exame
Código do caso, paciente, tutor, tipo de exame, status, data e resultado completo. Incluir somente exames dos pacientes exportados, preservando o vínculo pelo código do caso.

## Apresentação e funcionamento
- Arquivo `.xlsx` com títulos em português, cabeçalho destacado, filtros nas colunas e primeira linha congelada.
- Larguras adequadas e quebra de linha para textos longos.
- Mostrar preparação do arquivo, impedir cliques repetidos e avisar se ocorrer falha; não entregar uma planilha incompleta silenciosamente.
- Não alterar cadastros, reconhecimento automático, importação ou permissões de acesso.

## Detalhes técnicos
- Reutilizar os pacientes e filtros do painel, que já busca dados em blocos paginados, e a biblioteca de Excel já instalada.
- Buscar as suspeitas principais e os exames necessários com paginação e ordenação estável, respeitando as permissões da sessão.
- Separar a montagem do arquivo em uma função testável. Gravar textos como texto, nunca como fórmulas.
- Gerar o arquivo no navegador; disponibilizar o download após a preparação e liberar a URL temporária com atraso, para não interromper o salvamento.

## Verificação
- Testar um paciente com várias categorias e vários exames: uma linha na aba Pacientes e todos os exames na segunda aba.
- Testar status Fechado, Aberto e Sem seguimento, dados vazios e textos com acentos.
- Conferir exportação com filtros e conjuntos acima de 1.000 registros, sem truncamento.
- Entrar no aplicativo, baixar pelo botão e reabrir o arquivo para conferir abas, colunas, valores e quantidade de linhas.