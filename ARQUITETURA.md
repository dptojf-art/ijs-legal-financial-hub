# Arquitetura · IJS Legal & Financial Hub

Estado: versão 0.1 (dezembro 2026). Etapas 1 a 3 do plano.

Aplicação independente, só para o Diretor de JF e a equipa do DEP. JF. Não usa nem se liga a outras aplicações da IJS.

## Etapa 1 · Inventário

| Aplicação | Tamanho | Dados antes | Funcionalidades exclusivas |
|---|---|---|---|
| DEP. JF Central (hub) | 72 KB | base partilhada do claude.ai | Tarefas por projeto (kanban, conversa, materiais, passos), agenda com feriados PT e Coimbra, equipa e carga, ligação à Drive |
| Grantline | 567 KB | base partilhada ou browser; anexos no browser | Fundos, entidades, nichos, candidaturas e prazos, calendário, pacotes |
| Painel Financeiro (parte Fluxo de Caixa) | 767 KB | browser + cópia na conta | Grelha do Fluxo de Caixa, comentários, propostas da equipa, edição com aprovação, histórico e "Repor", extratos Millennium, conciliação, rubricas |

Duplicações: calendário (hub e Grantline), análise financeira (Painel), importação e pacotes (cada app), temas e cores (cada app), autenticação (dois sistemas).

## Etapa 2 · Arquitetura

- Um só login: conta Google @ijs.com.pt, validado no servidor (`exigir_()` em cada chamada).
- Um só armazenamento: folha `dados` com `colecao | id | parte | json | atualizado | por`. Registos grandes são divididos em partes de 45 000 caracteres.
- Histórico obrigatório: `historico` guarda a versão anterior completa antes de qualquer gravação ou eliminação.
- Camada de dados única no cliente: imita a API `collection().doc().set()/delete()/onSnapshot()` que as três aplicações já usam. Assim a lógica de negócio, cálculos e validações das aplicações de origem ficam intactos.
- Atualização: cada vista lê ao abrir e de 20 em 20 segundos (só com o separador visível); gravações aparecem logo no ecrã e seguem para a Drive em fundo; se falharem, aparece aviso e o ecrã volta ao valor da Drive.

## Etapa 3 · Mapa de dados

| Coleção | Origem | Conteúdo |
|---|---|---|
| `tarefas` | hub | tarefa, projeto, responsável, prazo, estado, conversa, materiais, entregas, passos |
| `reunioes` | hub | reuniões e atividades de network |
| `membros`, `pastas`, `otimizacoes` | hub | equipa, pastas da Drive, catálogo de aplicações |
| `fundos`, `entidades`, `nichos` (+ subcoleções) | Grantline | como na Grantline (modo base partilhada) |
| `pf` | Painel Financeiro | estado do Fluxo de Caixa (em partes) |

## Próximos passos (Etapa 4)

1. Fluxo de Caixa: passar do estado inteiro (`pf`) para um documento por movimento, comentário e proposta, para eliminar o risco de duas pessoas gravarem ao mesmo tempo.
2. Anexos (faturas e materiais) para uma pasta da Drive via Apps Script, em vez do browser.
3. Perfis (Diretor/VPI/Direção, Manager, Equipa) numa folha `pessoas`, verificados no servidor.
