import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tendenciaDaProducao } from '../src/data/producao.ts'

const hoje = new Date(2026, 11, 3)
const registro = (data, quantidade, unidade = 'kg') => ({ data, quantidade, unidade })

test('a tendência some sem produção ou quando os períodos empatam', () => {
  assert.equal(tendenciaDaProducao([], hoje), null)
  assert.equal(tendenciaDaProducao([registro('2026-12-03', 1000, 'g'), registro('2026-11-03', 1)], hoje), null)
  assert.equal(tendenciaDaProducao([registro('2026-12-04', 5), registro('2026-10-04', 5), registro('2026-11-04', 5, 'l')], hoje), null)
})

test('a tendência compara os últimos 30 dias com os 30 anteriores', () => {
  const anterior = registro('05/10/2026', 3)
  assert.equal(tendenciaDaProducao([anterior, registro('2026-11-04', 4)], hoje), 'subiu')
  assert.equal(tendenciaDaProducao([anterior, registro('2026-11-04', 2)], hoje), 'caiu')
  assert.equal(tendenciaDaProducao([anterior], hoje), 'caiu')
})
