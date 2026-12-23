# Cassino Femo0

![Cassino Femo0](public/capa.png)

## Site na Vercel

Acesse https://cassinofemur.vercel.app/ e entre com a Twitch do canal femo0. Na primeira entrada, escolha o JSON do mês atual ou um placar vazio. O simulador fica disponível na página de entrada. Na conta autenticada, confira o indicador da transmissão e aguarde a confirmação do chat e dos presentes antes de iniciar a competição.

A Vercel recebe TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET em produção. O retorno cadastrado é https://cassinofemur.vercel.app/api/callback. Somente o servidor processa as credenciais e os tokens. A sessão dura até sete dias. Permissões solicitadas: user:read:chat, channel:read:subscriptions e bits:read. Não há envio de mensagens. O login do canal é verificado antes de liberar a sessão. O botão Sair encerra a sessão deste navegador.

**Escolha apenas um monitor por vez.** A versão online usa EventSub com o painel de femo0 aberto e armazenamento no perfil atual. Em Overlays da live, use Simular para ver um exemplo isolado do ranking real. Depois copie o link privado de cada fonte para o OBS. Os links são de leitura e valem por um ano. No modo Periódico, o Top 3 aparece ao carregar e segue o intervalo de 1 a 120 minutos e a duração de 4 a 45 segundos do painel. O serviço local mantém uma contagem independente. Se usar o servidor para operação contínua, abra o painel 127.0.0.1 e não inicie uma segunda contagem no site. Não misture os dois placares. Baixe um JSON após cada live. O status da transmissão é consultado a cada minuto. Para testar sem interferir, acesse https://cassinofemur.vercel.app/?demo.

Testes com dados fictícios: node --test test.cjs auth.test.cjs

## Página independente para Windows

Abra Cassino-Femur.html no Chrome ou Edge. O arquivo já inclui imagens, estilos, jogo e leitor de chat. Para gerar outra cópia a partir do repositório use `node build.cjs`. A publicação HTTPS requer as funções da pasta api e a configuração OAuth. O painel web é local para cada perfil de navegador. Não há sincronização por servidor neste modo.

Mantenha a página principal aberta durante a transmissão e confira o indicador de conexão. O painel mostra as seis últimas atividades do cassino recebidas desde a abertura. Uma tentativa sem vitória não entra no ranking. Participantes com pontos aparecem no balanço, com busca, adição manual, ajuste de total e registro de movimentações. A simulação é separada.

Use Baixar JSON no fim de cada live com a fila vazia. Restaurar JSON aceita os arquivos do mês atual. O placar substituído fica em Arquivos. O armazenamento depende do perfil, domínio e caminho do HTML. Trocar de pasta, limpar dados ou usar janela anônima pode perder o histórico. Exporte antes de atualizar. A página utiliza os dados disponíveis no chat público a partir da conexão, sem recuperar o histórico da Twitch. A integração LivePix com segredo e a sincronização com o OBS em outro navegador continuam exclusivas do servidor opcional.

## Servidor opcional para LivePix e OBS

Extraia o ZIP em uma pasta permanente com permissão de escrita. Instale Node.js 22 ou superior e execute Abrir.cmd. Confirme a conexão no [painel](http://127.0.0.1:4174/). InicioAutomatico.cmd alterna o início ao entrar no Windows. Encerrar.cmd encerra o servidor desta pasta. Também é possível executar `node server.cjs`.

| Cena | Endereço no mesmo PC | Resolução |
|---|---|---|
| Alerta transparente de 8,5 s | http://127.0.0.1:4174/?obs=alerta | 1920 × 1080 |
| Classificação geral com pódio e páginas de 12 a cada 10 s | http://127.0.0.1:4174/?obs=geral | 1920 × 1080 |
| Top 3 por 8 s ao carregar e a cada 5 min | http://127.0.0.1:4174/?obs=resumo | 1920 × 1080 |
| Top 10 lateral | http://127.0.0.1:4174/?obs=ranking | 460 × 900 |

Para alterar o intervalo do resumo, acrescente `&intervalo=120` em segundos, mínimo 60, e `&duracao=8` para o tempo de exibição. Para testar, use o [simulador](http://127.0.0.1:4174/?demo) e seus links. O placar de teste é independente.

## Entradas automáticas

- O servidor combina !cass e o jackpot do StreamElements por login em até cinco minutos. O status do autor no comando determina D10 ou D20 para sub. Não há novo sorteio de trinca.
- Uma inscrição nova, renovação anunciada ou presente identificado dá D20. Cada sub do pacote gera uma rolagem independente de D20 para quem presenteou. São ignorados eventos individuais vinculados ao pacote e presentes anônimos. Bits acima de 50 por evento dão um D20. A versão local usa avisos de chat, a versão da Vercel usa EventSub. Refaça o login para conceder bits:read.
- O pódio, a lista lateral, a classificação geral e o Top 3 usam badges oficiais observadas nas mensagens da Twitch. Sem badge conhecida, o painel tenta mostrar a foto do login ou a inicial. Em Balanço mensal, use Alterar nome para editar o nome exibido. O streamer e os moderadores também podem corrigir o Login Twitch. Apague o nome exibido para voltar ao login. Confira a pessoa antes de confirmar. A consulta verifica a existência da conta e não comprova que o apelido pertence a ela.
- LivePix opcional. Na Vercel, configure LIVEPIX_ID e LIVEPIX_SECRET na produção. No painel local, abra LivePix e informe Client ID e Client Secret da aplicação criada pelo canal em Configurações → API → Nova Aplicação no dashboard.livepix.gg. A conexão é imediata. Lembrar neste PC grava as credenciais em texto em Dados/local.env. Use credenciais da conta do canal com escopo messages:read. Não envie esse arquivo para terceiros. A consulta a /v2/messages lê páginas de 100 mensagens recentes a cada 5 segundos. Só aceita novas mensagens em BRL sem marcação de conteúdo, com nomes compatíveis e valores exatos de R$ 4, 6, 8, 10 ou 12, ou qualquer contribuição a partir de R$ 20 (um D20). Taxas cobertas pelo doador são descontadas do valor cobrado. Recuperar Pix consulta até 1.000 mensagens das últimas 24 horas sem lançar as anteriores automaticamente. O Pix soma pontos ao login correspondente ou a um nome de exibição único, ignorando maiúsculas. O nome informado não comprova a titularidade. Sem correspondência segura, o saldo fica separado como Pix · nome. Ao abrir o ranking, saldos Pix compatíveis são incorporados uma única vez.
- Valide os formatos de eventos reais antes de uma competição. Acesso anônimo, mudanças no texto do bot, interrupções e eventos não entregues no chat podem causar perda de rodadas. Não há recuperação de eventos offline nem envio de mensagens ao chat.

## Sorte e azar durante todo o mês

Todos podem enviar `!sorte 1,2` antes de jogar. O primeiro número é a sorte, o segundo é o azar. Escolha dois números diferentes de 1 a 10 para não inscritos ou de 1 a 20 para inscritos. A primeira escolha de cada tipo vale no mês. Correções ficam a cargo do streamer ou da moderação. Os efeitos só valem em trincas do !cass. Os números ficam registrados no momento em que a jogada entra na fila. Quem só escolheu números aparece no painel e ainda não disputa o último lugar.

Após somar o dado, sorte abre dois minutos para `!alvo @login` e transfere metade dos pontos do alvo Twitch. Para o relâmpago configure RELAMPAGO_ATE em Dados/local.env com data e hora ISO incluindo fuso, por exemplo 2026-12-30T22:00:00-03:00, e reinicie. Até o horário configurado a sorte permite trocar os placares em vez de transferir metade. Azar envia 25% ao outro participante com menos pontos, com desempate alfabético. Sem outro participante não há transferência. Saldos e quantias transferidas são arredondados para cima.

## Dados

Dados/ranking.json contém estado, fila, escolhas, identificadores de contribuições e 30 lançamentos recentes. ranking.txt é uma exportação legível. simulacao.json é separado. O servidor arquiva o mês anterior e mantém o estado anterior em Dados/Backup. Faça cópia externa de Dados antes de atualizar. Não exponha o servidor à internet. Execute `node --test test.cjs` para testar as regras.

## Transferência pelo chat

Somente femo0 com identificação de dono do canal pode escrever no chat:

- `!transferir @thenees @didiiii ultimo` repassa o valor bruto do último dado de !cass do mês registrado pelo sistema para Thenees. Aguarde o resultado. O mesmo dado não pode ser repassado duas vezes por ultimo.
- `!transferir @thenees @didiiii 7` transfere sete pontos do saldo atual. Cada nova mensagem numérica vale como uma operação independente. Não envie as duas formas para o mesmo repasse.

Os dois participantes devem constar no ranking. Use os nomes completos sem espaços nem acentos para apelidos importados da imagem. Confira os nomes antes de enviar. A página independente mostra o retorno em Chat ao vivo e grava os dois saldos em Movimentações. Não envia resposta pública. O monitoramento exige a aba principal aberta, conectada e ativa. A captura de vídeo deve exibir a tela de alerta para que o público veja a animação.

## Contagem contínua no PC da live

Execute Abrir.cmd e use http://127.0.0.1:4174/ como painel principal. A versão HTML avulsa mantém um placar independente. Feche-a para evitar sorteios paralelos. Use InicioAutomatico.cmd uma vez para iniciar monitor.cjs ao entrar no Windows. Repita para desativar. Encerrar.cmd encerra o monitor. Mantenha a pasta no mesmo lugar.

O processo monitor.cjs reinicia o servidor após uma falha. O servidor mantém sua própria conexão com a Twitch, sem depender de uma aba ou do OBS. Os arquivos Dados/cassino-AAAA-MM-DD.jsonl registram a conexão e as mensagens do cassino em data UTC. Não publique esses arquivos. O monitor local exige computador ligado, sessão iniciada, internet e entrega dos eventos pela Twitch. Não recupera automaticamente mensagens anteriores à conexão.


## Acompanhamento da administração

Use Acesso do administrador com a Twitch Thenees. O acesso usa apenas identificação, sem permissão de leitura do chat dessa conta. O administrador pode editar pontos em Balanço mensal. Moderadores entram com a própria Twitch por Acesso da moderação. A Twitch precisa confirmar o cargo no canal femo0. O streamer e os moderadores podem alterar logins no painel. Moderadores podem editar pontos e números no painel ou pelo chat com `!pontos @login 40` (define o total) e `!numeros @login 7 3` (sorte e azar). O canal também pode usar esses comandos. O painel atualizado de femo0 precisa estar aberto para receber edições remotas. Aguarde a confirmação antes de editar novamente. Mudanças concorrentes no saldo impedem a gravação. A conta local em 127.0.0.1 edita diretamente a própria base, sem sincronização com a Vercel. O painel principal de femo0 compartilha uma cópia temporária do ranking, conexão, atividade recente, movimentações mensais e até 30 rodadas, protegida no cache regional da Vercel. O painel sinaliza dados antigos após 45 segundos. A cópia expira após 30 dias sem atualização e pode ser descartada antes. A base continua no navegador do canal. A versão independente e o monitor de 127.0.0.1 não enviam dados a esse painel.

## Testar as fontes de navegador

Simular abre a animação no painel, com repetição e troca de fundo. Copiar teste gera um link público com dados fictícios para uma fonte separada. A indicação TESTE permanece nessa fonte. Escolha o dado antes de copiar. Use 1920 × 1080 para as cenas horizontais e 460 × 900 para a lateral.

Copiar link é o endereço de produção. No painel principal do canal ou no servidor local, Testar no OBS envia uma demonstração única para todas as fontes reais daquele tipo. Ela pode aparecer na transmissão. Confirme apenas na cena desejada. Recarregue as fontes antigas uma vez. A imagem volta ao normal ao terminar ou ao usar Encerrar teste no OBS. O dado real tem prioridade. Não há lançamento no histórico ou alteração de pontos.

## Controle de classificação ao vivo

### Instalação e diagnóstico

1. No perfil do canal, abra Overlays → Links do OBS. Copie o link privado de cada fonte. Para rankings que devem iniciar transparentes, selecione Sob comando. Use Sempre visível em cenas dedicadas. Os administradores e moderadores têm os controles de transmissão e as prévias, sem acesso aos links privados.
2. No OBS, use uma fonte de navegador por link, com a resolução indicada no cartão. Para o dado, use Dado e resultado em 1920 × 1080 na cena do jogo, acima da captura e com o olho ativado. Atualize o cache depois de instalar a versão. Evite que o OBS descarregue a fonte enquanto ela estiver oculta.
3. Confira o sinal individual em Ao vivo. Uma fonte antiga deve ser recarregada. Sem sinal pode indicar link incorreto, fonte inativa ou falha de conexão. Uma prévia não se identifica como fonte da live.
4. A fonte do dado consulta até 30 resultados dos últimos cinco minutos e mantém uma lista local das exibições concluídas. Limpar os dados do navegador da fonte pode causar reprises nesse período. Uma reprise não altera a classificação. A confirmação indica que o resultado foi desenhado na fonte, sem comprovar que a cena foi transmitida.
5. O painel principal do canal deve permanecer aberto e conectado. A recuperação depende de uma rodada já registrada. Não cobre eventos perdidos enquanto o painel não recebeu o chat.

Na Vercel, cada botão envia somente para a fonte correspondente. Use 460 × 900 no ranking lateral e 1920 × 1080 nas outras três fontes. Atualize a fonte no OBS uma vez após instalar esta versão. Mantenha o painel principal conectado e a fonte visível na cena. O link de prévia usa dados de exemplo.

Em Overlays → Controle ao vivo, canal, administrador e moderação podem selecionar 8, 15, 30 ou 60 segundos e clicar uma vez para exibir Top 3, Classificação geral ou Ranking lateral. Use Sob comando para exibir apenas quando solicitado. Retirar da tela encerra a exibição manual. O ciclo automático continua somente no modo Periódico. A fonte sinaliza o recebimento do comando, sem confirmar se o OBS está transmitindo a cena. Durante uma rodada a exibição manual fica oculta. Não há mudança nos pontos.
