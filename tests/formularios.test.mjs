import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dataNoIntervalo, dataParaCalendario, formatarData, hojeNoCalendario } from '../src/data/datas.ts'
import { ESTADOS_BRASIL, municipiosDaUf } from '../src/data/estados.ts'

test('o calendário abre registros em formato brasileiro e ISO', () => {
  assert.equal(dataParaCalendario('29/02/2024'), '2024-02-29')
  assert.equal(dataParaCalendario('2/4/2026'), '2026-04-02')
  assert.equal(dataParaCalendario('2026-11-02'), '2026-11-02')
  assert.equal(formatarData('2026-11-02'), '02/11/2026')
})

test('o calendário rejeita datas inválidas sem transformar o dia ou o mês', () => {
  for (const data of ['', '29/02/2025', '31/04/2026', '2026-13-01', '2026-01-00', '0000-01-01']) {
    assert.equal(dataParaCalendario(data), '', data)
  }
})

test('Hoje usa a data local', () => {
  assert.equal(hojeNoCalendario(new Date(2026, 10, 2, 23, 59)), '2026-11-02')
})

test('o relatório considera os dois limites e aceita período aberto', () => {
  assert.equal(dataNoIntervalo('01/10/2026', '2026-10-01', '2026-10-31'), true)
  assert.equal(dataNoIntervalo('2026-10-31', '2026-10-01', '2026-10-31'), true)
  assert.equal(dataNoIntervalo('01/11/2026', '2026-10-01', '2026-10-31'), false)
  assert.equal(dataNoIntervalo('30/09/2026', '2026-10-01', ''), false)
  assert.equal(dataNoIntervalo('30/09/2026', '', '2026-10-01'), true)
  assert.equal(dataNoIntervalo('sem data', '2026-10-01', ''), false)
  assert.equal(dataNoIntervalo('sem data', '', ''), true)
})

test('o catálogo cobre as 27 UFs e mantém municípios no estado correto', () => {
  assert.equal(ESTADOS_BRASIL.length, 27)
  assert.equal(new Set(ESTADOS_BRASIL.map(({ sigla }) => sigla)).size, 27)
  const listas = ESTADOS_BRASIL.map(({ sigla }) => municipiosDaUf(sigla))
  assert.equal(listas.flat().length, 5571)
  assert.ok(listas.every((nomes) => nomes.length && new Set(nomes).size === nomes.length))
  assert.ok(municipiosDaUf('CE').includes('Fortaleza'))
  assert.ok(municipiosDaUf('SP').includes('São Paulo'))
  assert.ok(!municipiosDaUf('SP').includes('Fortaleza'))
  assert.deepEqual(municipiosDaUf(''), [])
})
