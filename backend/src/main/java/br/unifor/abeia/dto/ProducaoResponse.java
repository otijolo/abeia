package br.unifor.abeia.dto;

import br.unifor.abeia.model.Producao;

/** Dados que a API devolve para o aplicativo. */
public record ProducaoResponse(
        String id,
        String colmeiaId,
        String data,
        Double quantidade,
        String unidade,
        String observacoes
) {
    public static ProducaoResponse de(Producao producao) {
        return new ProducaoResponse(
                producao.getId(),
                producao.getColmeiaId(),
                producao.getData(),
                producao.getQuantidade(),
                producao.getUnidade(),
                producao.getObservacoes()
        );
    }
}
