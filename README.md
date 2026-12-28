# Sr. Navalha

Uma agenda para barbearias com vários profissionais. O cliente escolhe o barbeiro, o serviço e o horário. Quem administra a casa acompanha as reservas, a ocupação e o faturamento.

[![Sr. Navalha no celular. Busca de barbearias, escolha de data e horário e painel de indicadores.](docs/telas.png)](docs/telas.png)

*Protótipo em React. As telas usam dados de demonstração.*

## Duas reservas às 16h30

Se dois clientes escolhem o mesmo horário com barbeiros diferentes, os dois podem ser atendidos. Se escolhem o mesmo barbeiro, só uma reserva deve passar. E se o primeiro corte dura 45 minutos, o segundo cliente também não pode agendar às 16h45.

Para resolver isso, a [grade de horários](lib/model.js) cruza a duração dos serviços com o expediente e as reservas do profissional. A [API](lib/api.js) confere a disponibilidade novamente ao gravar. No [adaptador PostgreSQL](lib/supabase-api.js), uma trava de transação serializa as escritas. A trava é compartilhada entre barbearias, o que limita a quantidade de gravações simultâneas.

## Testar a regra de agendamento

Com **Node.js 24**, rode este comando na raiz do projeto.

```sh
node scripts/validate-team.mjs
```

O [teste de integração](scripts/validate-team.mjs) cria um banco SQLite em memória, aplica as migrações locais e chama a API. Duas tentativas simultâneas de reservar o mesmo barbeiro devem produzir uma confirmação (`200`) e um conflito (`409`). Depois, o teste reserva o mesmo horário com outro profissional.

O teste também cobre permissões de equipe, troca de fotos e avaliações. Ele roda sem instalar dependências ou conectar uma conta externa. A validação usa SQLite e não exercita a trava do PostgreSQL.

## Explorar o código

- [Reserva pelo celular](app/booking.jsx) reúne profissional, data, horário, corte e serviços adicionais.
- [Painel da barbearia](app/admin.jsx) e [indicadores](lib/metrics.js) separam o que já foi faturado da previsão de receita. A taxa de ocupação considera o número de profissionais disponíveis.
- [Equipe](app/team.jsx) permite cadastrar profissionais e gerenciar o acesso. A API impede desativar um barbeiro com atendimentos pendentes.

## Executar a interface

O projeto usa React, JavaScript e TypeScript com vinext e Cloudflare Workers. A API usa PostgreSQL no Supabase. Para testar com a interface, use uma base de desenvolvimento vazia e isolada.

1. Aplique a [migração do PostgreSQL](supabase/migrations/202611050001_navalha.sql) no banco de desenvolvimento.
2. Crie um arquivo local `.dev.vars` na raiz com a variável `SUPABASE_DB_URL` apontando para esse banco. Mantenha esse arquivo fora do Git.
3. Instale as dependências e inicie o servidor.

```sh
npm run install:ci
npm run dev
```

Abra o endereço que o servidor informar, normalmente [localhost:5173](http://localhost:5173). A [rota da API](app/api/%5Baction%5D/route.js) precisa da conexão com o banco para carregar as barbearias.

**Ambiente de demonstração.** O projeto cria contas compartilhadas de exemplo, inclusive para o painel das barbearias fictícias. Use apenas dados de teste nesse ambiente. Antes de atender clientes reais, separe a demonstração e remova o acesso compartilhado.

A [documentação do modelo vinext](docs/ambiente.md) descreve as ferramentas de desenvolvimento e publicação usadas como base do projeto.
