# IJS Legal & Financial Hub

Plataforma de trabalho do Diretor de JF e da equipa do Departamento Jurídico-Financeiro da ISCAC Junior Solutions: tarefas por projeto, agenda (com feriados e atividades de network), equipa, fundos (Grantline) e Fluxo de Caixa.

## Como funciona

| Peça | Onde | Para quê |
|---|---|---|
| Código da aplicação | Este repositório (GitHub) | Versões e histórico de cada alteração |
| Servidor | Google Apps Script (conta da IJS) | Login Google só para @ijs.com.pt, leitura e gravação dos dados |
| Dados | Google Sheet na Drive da IJS | Uma linha por registo, com histórico completo de alterações |

O repositório só tem código: nenhum dado da IJS fica no GitHub.

Abrir o `index.html` diretamente (ou pelo GitHub Pages) funciona em **modo demonstração**: os dados ficam só nesse browser. Para a equipa partilhar dados, use o endereço do Apps Script.

## Ligar à Drive (uma vez, cerca de 5 minutos)

1. Com a conta da IJS, abrir https://script.google.com e criar um **Novo projeto**. Dar o nome *IJS Hub*.
2. Apagar o conteúdo de `Code.gs` e colar o ficheiro [`apps-script/Code.gs`](apps-script/Code.gs).
3. Em **Definições do projeto** (roda dentada), ativar *Mostrar o ficheiro de manifesto "appsscript.json"* e colar o conteúdo de [`apps-script/appsscript.json`](apps-script/appsscript.json).
4. No topo, escolher a função **instalar** e carregar em **Executar**. Autorizar com a conta da IJS. É criada na Drive a folha *IJS Hub · Dados*.
5. **Implementar → Nova implementação → Aplicação Web**:
   - Executar como: **Eu**
   - Quem tem acesso: **Qualquer pessoa em ijs.com.pt**
6. Copiar o endereço `https://script.google.com/a/macros/ijs.com.pt/s/.../exec`. É esse o endereço da plataforma para a equipa.

Quando o código no GitHub muda, basta recarregar a página: o Apps Script vai sempre buscar a versão mais recente.

## Regras de dados

- Cada gravação e cada eliminação ficam na folha `historico`, com a versão anterior completa. A função `repor(colecao, id)` volta à versão anterior.
- Os dados importados, calculados e introduzidos à mão continuam separados como nas aplicações de origem.
- A folha *IJS Hub · Dados* não deve ser editada à mão.

Documentação técnica: [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).
