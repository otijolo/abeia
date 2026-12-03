import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gerarCsv, nomeDeArquivo } from '../src/data/exportacao.ts'

const csv = (...linhas) => gerarCsv(['Título'], [{ titulo: 'T', colunas: ['A', 'B'], linhas }])

test('o CSV usa BOM, ponto e vírgula e número com vírgula', () => {
  assert.equal(csv(['Colmeia São João', 12.5]), '﻿Título\r\n\r\nT\r\nA;B\r\nColmeia São João;12,5\r\n')
})

test('o CSV protege separador, aspas e quebra de linha', () => {
  assert.match(csv(['a;b', 'diz "oi"\nfim']), /"a;b";"diz ""oi""\nfim"/)
})

test('texto com cara de fórmula não é executado, mas número negativo continua número', () => {
  assert.match(csv(['=HYPERLINK(1)', -2]), /'=HYPERLINK\(1\);-2/)
  assert.match(csv(['@x', '+1']), /'@x;'\+1/)
})

test('tabela vazia avisa que não há registro', () => {
  assert.match(csv(), /A;B\r\nNenhum registro/)
})

test('o nome do arquivo não tem acento nem símbolo', () => {
  assert.equal(nomeDeArquivo('Relatório de Produção - Sítio/01'), 'relatorio-de-producao-sitio-01')
  assert.equal(nomeDeArquivo('***'), 'relatorio')
})
