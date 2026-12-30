# Folha de Horas

Rastreador de tempo pessoal: cronometra o trabalho em tempo real, mostra quanto você trabalhou e exporta as horas de qualquer período em PDF ou XLSX.

A interface segue o design system **Índice Cívico** (tokens `smt-*`, Montserrat, grade de 4 colunas).

## O que faz

- **Hoje**: cronômetro (iniciar e parar) com os totais do dia, da semana e do mês atualizados enquanto ele roda. Também dá para lançar horas à mão, editar e excluir. Avisa quando dois horários se cruzam e aceita virada de meia-noite.
- **Relatórios**: total de horas, dias trabalhados e média por dia de um **mês**, **3 meses** (trimestre), **6 meses** (semestre), **ano** ou de **outro período** com datas à sua escolha. Exporta em **PDF** e **XLSX** (lançamentos, resumo por dia e resumo por mês, com fórmulas de soma).
- **Ajustes**: nome e função opcionais para o cabeçalho dos arquivos, e cópia de segurança (baixar e restaurar um `.json`).

Trimestre, semestre e ano seguem o calendário: o 4º trimestre vai de outubro a dezembro, o 2º semestre de julho a dezembro.

## Onde ficam os dados

No `localStorage` do navegador, na chave `folha-de-horas:v1`. Não há servidor nem conta. Limpar os dados de navegação apaga as horas, então use a cópia de segurança em **Ajustes**. O mesmo arquivo serve para levar os dados a outro computador ou navegador.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # testes de cálculo de horas, períodos e relatório
npm run build    # gera a pasta dist/
npm run preview  # serve a dist/ localmente
```

Precisa do Node 20 ou mais novo.

## Estrutura

```
src/
  styles/tokens.css     tokens smt-* (cores, espaço, raio, grade)
  styles/app.css        componentes do Índice Cívico usados na aplicação
  components/ui.tsx     botão, campos, chip, cabeçalho de seção, ícones
  components/           cronômetro e formulário de lançamento
  pages/                Hoje, Relatórios, Ajustes
  lib/store.ts          estado e gravação no localStorage
  lib/time.ts           contas de horas, datas e períodos
  lib/report.ts         monta o relatório de um período
  lib/exportPdf.ts      PDF (jsPDF + jspdf-autotable)
  lib/exportXlsx.ts     XLSX (ExcelJS)
public/fonts/           Montserrat em TTF, embutida no PDF
```

As bibliotecas de PDF e XLSX são carregadas só na hora de exportar.

## Publicar

O projeto já vem pronto para o **GitHub Pages**: a cada push na branch `main`, o workflow `.github/workflows/deploy.yml` roda os testes, gera o build e publica.

No repositório, em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions** (só na primeira vez). O site fica em `https://<usuario>.github.io/<repositorio>/`.

O build usa caminhos relativos (`base: './'`), então a pasta `dist/` também funciona em Vercel, Netlify ou qualquer hospedagem estática, sem configuração.
