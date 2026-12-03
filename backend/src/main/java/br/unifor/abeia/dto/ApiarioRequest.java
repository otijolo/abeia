package br.unifor.abeia.dto;

import br.unifor.abeia.model.Apiario;

/**
 * Dados que a API aceita ao gravar. Sem campo id: quem define é o servidor.
 * A contagem de colmeias fica de fora: quem calcula é o servidor.
 */
public record ApiarioRequest(
        String nome,
        String cidade,
        String uf,
        String descricao,
        String vegetacao,
        Boolean fonteAgua,
        String latitude,
        String longitude,
        String observacoes,
        String status
) {
    /** Campos não enviados ficam nulos, para a atualização manter o valor atual. */
    public Apiario paraModelo() {
        Apiario apiario = new Apiario();
        apiario.setNome(nome);
        apiario.setCidade(cidade);
        apiario.setUf(uf);
        apiario.setDescricao(descricao);
        apiario.setVegetacao(vegetacao);
        apiario.setFonteAgua(fonteAgua);
        apiario.setLatitude(latitude);
        apiario.setLongitude(longitude);
        apiario.setObservacoes(observacoes);
        apiario.setStatus(status);
        return apiario;
    }
}
