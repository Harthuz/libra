# Changelog

## v2.3.0 — 2026-12-22
- Visual novo, no estilo e-reader: fundo branco como papel (preto puro no modo escuro), títulos em serifa, capas retas com lombada e selos de **Lendo** e **Lido** na biblioteca.
- Tela inicial com **Continuar lendo** em destaque e os botões **Ler agora** e **Marcar leitura**. Os outros livros em leitura aparecem num carrossel de capas.
- Nova aba **Calendário**: mês a mês, cada dia é colorido pelo tempo lido, com resumo do mês e os livros lidos nele. Toque num dia para ver os registros, excluir um deles ou adicionar outro.
- **Registrar leitura sem o timer**: escolha o livro e o dia e, se quiser, informe os minutos. Um dia marcado sem tempo conta para a sequência e para os dias lidos, mas não soma minutos.
- Os registros sem tempo aparecem como “lido” na ficha e saem no CSV como `· lido`. O formato do backup continua compatível.

## v2.2.0 — 2026-12-19

**Antes de atualizar** — A assinatura mudou. Exporte o backup completo em ZIP, confira o arquivo e guarde-o fora do app antes de desinstalar. Instale a versão nova e importe o ZIP em Ajustes.

- Sincronização manual do celular para PostgreSQL pela VPN em **Ajustes → Sincronizar**. Porta sugerida `8788`.
- Indicador de alterações pendentes e horário do último envio confirmado.
- Bloqueio de envios vazios e confirmação antes de substituir uma cópia desconhecida ou reduzir o acervo.
- O envio inclui os registros e as postagens do backup JSON. Para guardar fotos, vídeos e áudios, exporte o ZIP.

## v2.1.0 — 2026-12-11
- Sessões de leitura com **cronômetro** e **timer** (pausar, continuar, salvar, descartar). A tela fica acesa durante a sessão e a sessão continua mesmo se você fechar o app.
- Barra flutuante com o tempo da sessão em andamento.
- **Leitura da semana** na tela inicial: minutos por dia, sequência atual, maior sequência, dias lidos, tempo e sessões na semana.
- Tempo total, quantidade de sessões e sessões manuais na ficha de cada livro.
- CSV exportado com as colunas “Tempo de leitura (min)” e “Sessões”.
- Correção: voltar depois de “Terminei” ou “Comecei a ler” não precisa mais de dois toques.

## v2.0.0 — 2026-12-10
- Interface mobile com abas, telas empilhadas e tema claro e escuro.
- Tela inicial com o livro atual e os dias de leitura.
- Postagens com texto, foto, vídeo e áudio.
- Backup JSON, ZIP (com mídias) e CSV, no mesmo formato do Muv.
- Migração automática dos dados da versão 1.x.
