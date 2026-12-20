![Cassino Fêmur](public/capa.png)

# Cassino Fêmur

Painel experimental para a comunidade do Fêmur. Simule uma trinca no chat, acompanhe o dado no rodapé da transmissão e veja o ranking mensal mudar quando o resultado aparece.

## Demonstração

No Windows com Node.js 22 ou superior, execute **Abrir.cmd**. Em outros sistemas, rode `node server.cjs` e abra [o painel](http://127.0.0.1:4174/). Sem dependências externas.

1. Digite o nome do participante e marque Sub para D20 ou desmarque para D10.
2. Clique em **Testar trinca** para garantir a vitória. **Jogar !cass** simula a chance de 10% e o intervalo de cinco minutos por nome, conforme a captura do Worker.
3. Clique em um valor LivePix para simular uma contribuição de R$ 4, 6, 8, 10, 12 ou 20. O valor define a quantidade de faces. Cada lançamento soma de 1 até o número de faces.
4. Dispare várias rodadas para ver a fila. O resultado aparece após 3,5 segundos e fica visível por mais cinco.

O painel exibe um exemplo do alerta quando ocioso. O OBS fica transparente até a próxima rodada. O ranking começa com dados ilustrativos. A simulação local salva os pontos em simulacao.json e arquiva o mês anterior na virada do mês em São Paulo. O histórico exibe as últimas 30 rodadas.

## OBS no mesmo computador

Adicione duas fontes do tipo Navegador e mantenha o servidor aberto.

| Fonte | URL | Tamanho |
| --- | --- | --- |
| Alerta | http://127.0.0.1:4174/?obs=alerta | 1920 × 1080 |
| Top 10 | http://127.0.0.1:4174/?obs=ranking | 460 × 900 |

## Vercel

Importe este repositório como projeto estático, preset Other, sem comando de build, com saída em **public**. A demo usa o armazenamento local de cada navegador. Abas do mesmo perfil e origem compartilham os dados. O OBS e o navegador do administrador têm armazenamentos separados nessa versão online.

## Antes da transmissão real

Este protótipo só simula eventos. Ainda faltam login administrativo, banco compartilhado, autenticação dos eventos, prevenção de duplicidades e conexão ao Worker, Twitch e LivePix. Não publique o servidor local na internet.

As regras de Bits e subs presenteados precisam de uma tabela de conversão. Estão planejados os eventos para inscritos na última semana do mês, com sorte para tomar 50% de outro participante e azar para transferir 25% ao último colocado. No relâmpago, a sorte permite trocar placares. Ainda é preciso definir arredondamento, empates e prazo de escolha do alvo.

Execute `node --test test.cjs` para testar as regras do simulador.
